// NEW FILE: Mobile/src/services/personCreationService.ts
// Requires migration 010 and the matching person controller/service.
// Both creation screens need updating next. One pending request per
// officer/backend; save BEFORE POST, retry the same immutable request.
// Tokens remain in memory; no background auto-sync. AsyncStorage person
// fields/results are NOT encrypted. Owner filtering is not encryption.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from './secureSessionStorage';

export interface PersonCreationFields {
  firstName: string; lastName: string;
  middleName?: string; dateOfBirth?: string; gender?: string;
  nationalIdNumber?: string; tin?: string; driverLicenseNumber?: string;
  primaryPhone?: string; addressLine?: string; city?: string;
  region?: string; country?: string;
}
export interface CreatedPerson {
  id: string; first_name?: string; last_name?: string;
  [key: string]: unknown;
}
export interface PersonCreationContext {
  apiBaseUrl: string; officerId: string;
  token: string; // MEMORY ONLY: never serialize this context.
}
export interface PendingPersonCreation {
  version: 1; apiBaseUrl: string; officerId: string; submissionId: string;
  fields: PersonCreationFields;
  phase: 'UNSENT' | 'ATTEMPTED' | 'CONFIRMED';
  attempts: number; createdAt: string; lastHttpStatus?: number;
  person?: CreatedPerson;
}
const optionalKeys = ['middleName', 'dateOfBirth', 'gender', 'nationalIdNumber',
  'tin', 'driverLicenseNumber', 'primaryPhone', 'addressLine', 'city', 'region', 'country'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let storageLock: Promise<void> = Promise.resolve();
function baseUrl() { return appConfig.apiBaseUrl.replace(/\/+$/, ''); }
function keyOf(c: PersonCreationContext) {
  return `person_creation_pending_v1:${encodeURIComponent(c.apiBaseUrl)}:${c.officerId}`;
}
function copy<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
function normalize(input: PersonCreationFields): PersonCreationFields {
  if (!input || typeof input.firstName !== 'string' || typeof input.lastName !== 'string') {
    throw new Error('First and last names are required.');
  }
  const fields: PersonCreationFields = { firstName: input.firstName.trim(), lastName: input.lastName.trim() };
  if (!fields.firstName || !fields.lastName) throw new Error('First and last names are required.');
  for (const key of optionalKeys) {
    const value = input[key];
    if (value !== undefined && typeof value !== 'string') throw new Error('Person fields must be text.');
    if (value?.trim()) fields[key] = value.trim();
  }
  if (fields.dateOfBirth) {
    const value = fields.dateOfBirth;
    const date = new Date(`${value}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new Error('Date of birth must be a valid YYYY-MM-DD date.');
    }
  }
  return fields;
}
async function serial<T>(work: () => Promise<T>): Promise<T> {
  const previous = storageLock;
  let release: () => void = () => {};
  storageLock = new Promise<void>(resolve => { release = resolve; });
  await previous;
  try { return await work(); } finally { release(); }
}

export async function capturePersonCreationContext(): Promise<PersonCreationContext> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as { id?: string } | undefined;
  if (!session?.token || !profile?.id || !uuid.test(profile.id)) throw new Error('Officer login required.');
  return { apiBaseUrl: baseUrl(), officerId: profile.id.toLowerCase(), token: session.token };
}
async function assertContext(context: PersonCreationContext) {
  const current = await capturePersonCreationContext();
  if (current.apiBaseUrl !== context.apiBaseUrl || current.officerId !== context.officerId || current.token !== context.token) {
    throw new Error('Officer session or backend changed. Reopen under the correct account; the saved request has not been reassigned.');
  }
}
async function readStored(context: PersonCreationContext): Promise<PendingPersonCreation | null> {
  const raw = await AsyncStorage.getItem(keyOf(context));
  if (!raw) return null;
  let value: PendingPersonCreation;
  try { value = JSON.parse(raw); }
  catch { throw new Error('Saved creation data could not be read. It has been retained for review.'); }
  if (!value || value.version !== 1 || value.apiBaseUrl !== context.apiBaseUrl || value.officerId !== context.officerId ||
      typeof value.submissionId !== 'string' || !uuid.test(value.submissionId) ||
      !['UNSENT', 'ATTEMPTED', 'CONFIRMED'].includes(value.phase) ||
      !Number.isInteger(value.attempts) || value.attempts < 0 || typeof value.createdAt !== 'string') {
    throw new Error('Saved creation data is invalid. It was not deleted or assigned to another officer.');
  }
  if (JSON.stringify(normalize(value.fields)) !== JSON.stringify(value.fields)) {
    throw new Error('Saved person fields are invalid or changed. Retain the request for review.');
  }
  if (value.phase === 'CONFIRMED' && (!value.person || typeof value.person.id !== 'string' || !uuid.test(value.person.id))) {
    throw new Error('Saved creation result is invalid. Retain it for review.');
  }
  return value;
}
async function saveStored(context: PersonCreationContext, value: PendingPersonCreation) {
  // Serialize ONLY the record, NEVER its token-bearing context.
  await AsyncStorage.setItem(keyOf(context), JSON.stringify(value));
}
export async function getPendingPersonCreation(context: PersonCreationContext): Promise<PendingPersonCreation | null> {
  return serial(async () => {
    await assertContext(context);
    const pending = await readStored(context);
    await assertContext(context);
    return pending ? copy(pending) : null;
  });
}
export async function preparePersonCreation(context: PersonCreationContext, input: PersonCreationFields): Promise<PendingPersonCreation> {
  return serial(async () => {
    await assertContext(context);
    const fields = normalize(input);
    const existing = await readStored(context);
    if (existing) {
      if (JSON.stringify(normalize(existing.fields)) !== JSON.stringify(fields)) {
        throw new Error('A saved creation request already exists. Resume it; do not replace a possibly accepted request.');
      }
      await assertContext(context);
      return copy(existing);
    }
    const pending: PendingPersonCreation = {
      version: 1, apiBaseUrl: context.apiBaseUrl, officerId: context.officerId,
      submissionId: Crypto.randomUUID(), fields, phase: 'UNSENT', attempts: 0,
      createdAt: new Date().toISOString()
    };
    await saveStored(context, pending); // Must succeed BEFORE network transmission.
    await assertContext(context);
    return copy(pending);
  });
}
export async function submitPersonCreation(
  context: PersonCreationContext, submissionId: string
): Promise<PendingPersonCreation> {
  return serial(async () => {
    await assertContext(context);
    const pending = await readStored(context);
    if (!pending || pending.submissionId !== submissionId) throw new Error('Saved creation request changed. Reopen it before sending.');
    if (pending.phase === 'CONFIRMED') {
      await assertContext(context);
      return copy(pending); // Use saved successful result; no new POST.
    }
    const hadUncertainAttempt = pending.phase === 'ATTEMPTED';
    const attempted: PendingPersonCreation = {
      ...pending, phase: 'ATTEMPTED', attempts: pending.attempts + 1
    };
    await saveStored(context, attempted); // Persist attempt before network.
    await assertContext(context);
    let response;
    try {
      // Standalone axios with the CAPTURED token: an interceptor must not
      // substitute another officer's current token after an account switch.
      response = await axios.post(`${context.apiBaseUrl}/persons`, {
        submissionId: pending.submissionId, ...pending.fields
      }, { timeout: 15000, headers: { Authorization: `Bearer ${context.token}` } });
    } catch (error: any) {
      const status = error?.response?.status;
      // With the matching controller/service, HTTP 400 is validation or a
      // rolled-back field error. Reset discard eligibility ONLY when there
      // was no earlier possibly committed attempt. Never clear on a timeout,
      // 401/403/409/500, or a 400 after an earlier uncertain attempt.
      if (status === 400 && !hadUncertainAttempt) {
        await saveStored(context, { ...attempted, phase: 'UNSENT', lastHttpStatus: 400 });
      }
      // Avoid propagating an axios object containing Authorization headers.
      const failure = new Error(error?.response?.data?.message ||
        'Creation was not confirmed. Resume the saved request; do not create a replacement blindly.');
      throw failure;
    }
    const person = response.data as CreatedPerson;
    if (![200, 201].includes(response.status) || !person || typeof person.id !== 'string' || !uuid.test(person.id) ||
        person.first_name !== pending.fields.firstName || person.last_name !== pending.fields.lastName) {
      throw new Error('Unexpected creation response. The original request remains saved for review/retry.');
    }
    const confirmed: PendingPersonCreation = {
      ...attempted, phase: 'CONFIRMED', lastHttpStatus: response.status, person: copy(person)
    };
    // Save the result even if the original officer navigated away meanwhile.
    // It remains in that officer/backend scope, not the new account's scope.
    await saveStored(context, confirmed);
    await assertContext(context); // Do not expose results under another session.
    return copy(confirmed);
  });
}
export async function discardUnsentPersonCreation(
  context: PersonCreationContext, submissionId: string
): Promise<void> {
  return serial(async () => {
    await assertContext(context);
    const pending = await readStored(context);
    if (!pending || pending.submissionId !== submissionId) throw new Error('Saved request changed. Reopen it.');
    if (pending.phase !== 'UNSENT') {
      throw new Error('This request may have created a person. It must not be discarded or replaced blindly.');
    }
    await assertContext(context);
    await AsyncStorage.removeItem(keyOf(context));
  });
}
export async function finishConfirmedPersonCreation(
  context: PersonCreationContext, submissionId: string
): Promise<void> {
  // Screens call this ONLY after using the confirmed person result. Do not
  // call it merely after a timeout, navigation cancellation, or a 409.
  return serial(async () => {
    await assertContext(context);
    const pending = await readStored(context);
    if (!pending || pending.submissionId !== submissionId || pending.phase !== 'CONFIRMED') {
      throw new Error('Only the matching confirmed creation can be completed.');
    }
    await assertContext(context);
    await AsyncStorage.removeItem(keyOf(context));
  });
}

