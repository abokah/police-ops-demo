// NEW FILE: Mobile/src/services/shiftCreationService.ts
// First dependency for the upcoming AdminShiftCreate screen; no navigation edits yet.
// Matching backend: POST /roster/shifts with migration 012 and duplicate-safe creation.
// A reviewed, immutable request is saved BEFORE POST. Retry ONLY that reference.
// One pending request per officer/API URL. Captured tokens stay in memory only.
// No background retries. AsyncStorage shift fields/results are NOT encrypted.
// ATTEMPTED requests cannot be discarded: a missing response may hide a commit.
// Region/timezone resolution and explicit repeated-hour choice belong to the screen.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from './secureSessionStorage';

export interface ShiftCreationContext {
  apiBaseUrl: string; officerId: string; token: string; // MEMORY ONLY
}
export interface ShiftRegion {
  region_id: string; region_version: number;
  country_code: string; country_name: string;
  region_code: string; region_name: string; timezone_name: string;
}
export interface ShiftCreationFields {
  title: string; operatingRegionId: string; regionVersion: number;
  startsAt: string; endsAt: string; creationReason: string;
  division: string | null; locationText: string | null; notes: string | null;
}
export interface ShiftClockReview {
  region: ShiftRegion; startLocal: string; endLocal: string;
}
export interface CreatedShiftSnapshot {
  id: string; title: string; operating_region_id: string; region_version: number;
  country_code: string; country_name: string; region_name: string; timezone_name: string;
  starts_at: string; ends_at: string; division: string | null;
  location_text: string | null; notes: string | null;
  status: 'SCHEDULED'; row_version: 1; created_by_officer_id: string;
}
export interface PendingShiftCreation {
  version: 1; apiBaseUrl: string; officerId: string; submissionId: string;
  fields: ShiftCreationFields; review: ShiftClockReview;
  phase: 'UNSENT' | 'ATTEMPTED' | 'CONFIRMED';
  attempts: number; createdAt: string; result?: CreatedShiftSnapshot;
}
export class ShiftCreationScopeError extends Error {}
export class ShiftCreationFailure extends Error {
  constructor(message: string, public httpStatus?: number) { super(message); }
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let lock: Promise<void> = Promise.resolve();
function copy<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
function text(value: unknown, min: number, max: number, label: string): string {
  if (typeof value !== 'string') throw new Error(`${label} must be text.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max) throw new Error(`${label} must contain ${min}-${max} characters.`);
  return clean;
}
function optional(value: unknown, max: number, label: string): string | null {
  if (value === null || value === undefined) return null;
  return text(value, 0, max, label) || null;
}
function validLocal(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(20\d{2}|2100)-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(`${value}:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
}
function explicitInstant(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^(20\d{2}|2100)-\d{2}-\d{2}T\d{2}:\d{2}:00[+-]\d{2}:\d{2}$/.test(value) ||
      !validLocal(value.slice(0, 16))) throw new Error(`${label} needs a reviewed regional clock and explicit offset.`);
  const hours = Number(value.slice(-5, -3));
  const minutes = Number(value.slice(-2));
  if (hours > 23 || minutes > 59 || !Number.isFinite(Date.parse(value))) throw new Error(`${label} offset is invalid.`);
  return value;
}
function normalize(input: ShiftCreationFields): ShiftCreationFields {
  if (!input || !uuid.test(input.operatingRegionId) || !Number.isInteger(input.regionVersion) ||
      input.regionVersion < 1 || input.regionVersion > 2147483647) throw new Error('Choose a reviewed configured operating region.');
  const startsAt = explicitInstant(input.startsAt, 'Start');
  const endsAt = explicitInstant(input.endsAt, 'End');
  if (Date.parse(endsAt) <= Date.parse(startsAt)) throw new Error('Shift end must be after start as an absolute instant.');
  return {
    title: text(input.title, 3, 200, 'Title'),
    operatingRegionId: input.operatingRegionId.toLowerCase(), regionVersion: input.regionVersion,
    startsAt, endsAt, creationReason: text(input.creationReason, 5, 2000, 'Creation reason'),
    division: optional(input.division, 200, 'Division'),
    locationText: optional(input.locationText, 500, 'Location'), notes: optional(input.notes, 5000, 'Instructions')
  };
}
function normalizedReview(input: ShiftClockReview, fields: ShiftCreationFields): ShiftClockReview {
  const r = input?.region;
  if (!r || typeof r.region_id !== 'string' || r.region_id.toLowerCase() !== fields.operatingRegionId ||
      r.region_version !== fields.regionVersion || !validLocal(input.startLocal) || !validLocal(input.endLocal) ||
      fields.startsAt.slice(0, 16) !== input.startLocal || fields.endsAt.slice(0, 16) !== input.endLocal ||
      !/^[A-Z]{2}$/.test(r.country_code)) throw new Error('The saved region/clock review does not match this request.');
  return {
    region: {
      region_id: fields.operatingRegionId, region_version: fields.regionVersion,
      country_code: r.country_code, country_name: text(r.country_name, 1, 200, 'Country'),
      region_code: text(r.region_code, 1, 100, 'Region code'),
      region_name: text(r.region_name, 1, 200, 'Region name'),
      timezone_name: text(r.timezone_name, 1, 200, 'Timezone')
    }, startLocal: input.startLocal, endLocal: input.endLocal
  };
}
function checkedResult(raw: any, p: PendingShiftCreation): CreatedShiftSnapshot {
  const f = p.fields; const r = p.review.region;
  if (!raw || typeof raw.id !== 'string' || !uuid.test(raw.id) || raw.title !== f.title ||
      typeof raw.operating_region_id !== 'string' || raw.operating_region_id.toLowerCase() !== f.operatingRegionId ||
      raw.region_version !== f.regionVersion || raw.timezone_name !== r.timezone_name ||
      raw.country_code !== r.country_code || raw.country_name !== r.country_name || raw.region_name !== r.region_name ||
      Date.parse(raw.starts_at) !== Date.parse(f.startsAt) || Date.parse(raw.ends_at) !== Date.parse(f.endsAt) ||
      raw.division !== f.division || raw.location_text !== f.locationText || raw.notes !== f.notes ||
      raw.status !== 'SCHEDULED' || raw.row_version !== 1 ||
      typeof raw.created_by_officer_id !== 'string' || raw.created_by_officer_id.toLowerCase() !== p.officerId) {
    throw new Error('Unexpected creation snapshot. Keep the original saved reference for review; do not create a replacement.');
  }
  // Store only explicitly selected result fields, never a request/client/token.
  return {
    id: raw.id.toLowerCase(), title: f.title, operating_region_id: f.operatingRegionId,
    region_version: f.regionVersion, country_code: r.country_code, country_name: r.country_name,
    region_name: r.region_name, timezone_name: r.timezone_name,
    starts_at: new Date(f.startsAt).toISOString(), ends_at: new Date(f.endsAt).toISOString(),
    division: f.division, location_text: f.locationText, notes: f.notes,
    status: 'SCHEDULED', row_version: 1, created_by_officer_id: p.officerId
  };
}
function key(c: ShiftCreationContext) {
  return `shift_creation_pending_v1:${encodeURIComponent(c.apiBaseUrl)}:${c.officerId}`;
}
async function serial<T>(work: () => Promise<T>): Promise<T> {
  const previous = lock;
  let release: () => void = () => {};
  lock = new Promise<void>(resolve => { release = resolve; });
  await previous;
  try { return await work(); } finally { release(); }
}
export async function captureShiftCreationContext(): Promise<ShiftCreationContext> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as { id?: string } | undefined;
  if (!session?.token || !profile?.id || !uuid.test(profile.id)) throw new ShiftCreationScopeError('Officer login required.');
  return {
    apiBaseUrl: appConfig.apiBaseUrl.replace(/\/+$/, ''),
    officerId: profile.id.toLowerCase(), token: session.token
  };
}
export async function assertShiftCreationContext(c: ShiftCreationContext): Promise<void> {
  const now = await captureShiftCreationContext();
  if (now.apiBaseUrl !== c.apiBaseUrl || now.officerId !== c.officerId || now.token !== c.token) {
    throw new ShiftCreationScopeError('Officer session/backend changed. Reopen under the correct account; the saved request has not been reassigned.');
  }
}
async function readStored(c: ShiftCreationContext): Promise<PendingShiftCreation | null> {
  const raw = await AsyncStorage.getItem(key(c));
  if (!raw) return null;
  let p: PendingShiftCreation;
  try { p = JSON.parse(raw); } catch { throw new Error('Saved shift request is unreadable. It has been retained for review.'); }
  if (!p || p.version !== 1 || p.apiBaseUrl !== c.apiBaseUrl || p.officerId !== c.officerId ||
      typeof p.submissionId !== 'string' || !uuid.test(p.submissionId) ||
      !['UNSENT', 'ATTEMPTED', 'CONFIRMED'].includes(p.phase) || !Number.isSafeInteger(p.attempts) ||
      p.attempts < 0 || (p.phase === 'UNSENT' && p.attempts !== 0) ||
      (p.phase !== 'UNSENT' && p.attempts < 1) ||
      typeof p.createdAt !== 'string' || !Number.isFinite(Date.parse(p.createdAt))) {
    throw new Error('Saved shift request is invalid. It was not deleted or reassigned.');
  }
  const fields = normalize(p.fields);
  const review = normalizedReview(p.review, fields);
  if (JSON.stringify(fields) !== JSON.stringify(p.fields) || JSON.stringify(review) !== JSON.stringify(p.review)) {
    throw new Error('Saved shift fields/review changed or are invalid. Retain this request for review.');
  }
  if (p.phase === 'CONFIRMED') checkedResult(p.result, p);
  else if (p.result !== undefined) throw new Error('Saved shift result/phase is inconsistent. Retain it for review.');
  return p;
}
async function save(c: ShiftCreationContext, p: PendingShiftCreation): Promise<void> {
  // Never serialize the token-bearing context.
  await AsyncStorage.setItem(key(c), JSON.stringify(p));
}
export async function getPendingShiftCreation(captured: ShiftCreationContext): Promise<PendingShiftCreation | null> {
  const c = { ...captured };
  return serial(async () => {
    await assertShiftCreationContext(c);
    const p = await readStored(c);
    await assertShiftCreationContext(c);
    return p ? copy(p) : null;
  });
}
export async function prepareShiftCreation(
  captured: ShiftCreationContext, input: ShiftCreationFields, clockReview: ShiftClockReview
): Promise<PendingShiftCreation> {
  const c = { ...captured }; const fields = normalize(input); const review = normalizedReview(clockReview, fields);
  return serial(async () => {
    await assertShiftCreationContext(c);
    const existing = await readStored(c);
    if (existing) {
      if (JSON.stringify(existing.fields) !== JSON.stringify(fields) || JSON.stringify(existing.review) !== JSON.stringify(review)) {
        throw new Error('A saved shift creation already exists. Resume it instead of replacing a possibly accepted request.');
      }
      await assertShiftCreationContext(c); return copy(existing);
    }
    const pending: PendingShiftCreation = {
      version: 1, apiBaseUrl: c.apiBaseUrl, officerId: c.officerId,
      submissionId: Crypto.randomUUID().toLowerCase(), fields, review,
      phase: 'UNSENT', attempts: 0, createdAt: new Date().toISOString()
    };
    await save(c, pending); // Must succeed BEFORE any creation POST.
    await assertShiftCreationContext(c); return copy(pending);
  });
}
export async function submitShiftCreation(captured: ShiftCreationContext, submissionId: string): Promise<PendingShiftCreation> {
  const c = { ...captured };
  return serial(async () => {
    await assertShiftCreationContext(c);
    const p = await readStored(c);
    if (!p || p.submissionId !== submissionId) throw new Error('Saved shift reference changed. Reopen it before sending.');
    if (p.phase === 'CONFIRMED') { await assertShiftCreationContext(c); return copy(p); }
    const attempted: PendingShiftCreation = { ...p, phase: 'ATTEMPTED', attempts: p.attempts + 1 };
    if (!Number.isSafeInteger(attempted.attempts)) throw new Error('Attempt counter needs administrator review.');
    await save(c, attempted); // Durable attempted state BEFORE network transmission.
    await assertShiftCreationContext(c);
    let response;
    try {
      response = await axios.post(`${c.apiBaseUrl}/roster/shifts`, {
        submissionId: p.submissionId, ...p.fields
      }, { timeout: 15000, headers: { Authorization: `Bearer ${c.token}` } });
    } catch (error: any) {
      const status = error?.response?.status;
      const message = typeof error?.response?.data?.message === 'string'
        ? error.response.data.message : 'Shift creation was not confirmed.';
      // No Axios error object escapes with request headers. No automatic retry,
      // field changes, reference replacement, or discard on ANY failed attempt.
      throw new ShiftCreationFailure(`${message} Keep the same saved fields/reference. Resume manually; if configuration changed, obtain administrator review.`,
        Number.isInteger(status) ? status : undefined);
    }
    if (response.status !== 200 && response.status !== 201) throw new Error('Creation response was not recognized. Keep the original saved request.');
    const result = checkedResult(response.data, attempted);
    const confirmed: PendingShiftCreation = { ...attempted, phase: 'CONFIRMED', result };
    await save(c, confirmed); // If this fails, durable ATTEMPTED request remains.
    await assertShiftCreationContext(c); // Do not expose the result to another session.
    return copy(confirmed);
  });
}
export async function discardUnsentShiftCreation(captured: ShiftCreationContext, submissionId: string): Promise<void> {
  const c = { ...captured };
  return serial(async () => {
    await assertShiftCreationContext(c); const p = await readStored(c);
    if (!p || p.submissionId !== submissionId || p.phase !== 'UNSENT' || p.attempts !== 0) {
      throw new Error('Only a matching never-attempted request can be discarded. Keep attempted requests for reconciliation.');
    }
    await assertShiftCreationContext(c); await AsyncStorage.removeItem(key(c));
  });
}
export async function finishConfirmedShiftCreation(captured: ShiftCreationContext, submissionId: string): Promise<void> {
  const c = { ...captured };
  return serial(async () => {
    await assertShiftCreationContext(c); const p = await readStored(c);
    if (!p || p.submissionId !== submissionId || p.phase !== 'CONFIRMED' || !p.result) {
      throw new Error('Only a matching confirmed creation can be acknowledged.');
    }
    // UI calls this only after explicit acknowledgement of the confirmed result.
    await assertShiftCreationContext(c); await AsyncStorage.removeItem(key(c));
  });
}
