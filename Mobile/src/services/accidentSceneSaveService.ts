// NEW FILE: Mobile/src/services/accidentSceneSaveService.ts
// Dependency for the upcoming accident editor. Existing read-only screen is unchanged.
// Online, explicitly confirmed saves only; NOT an offline queue or background worker.
// One pending request per API URL/officer/incident. Tokens stay in memory ONLY.
// SecureStore encrypts payload chunks; ASCII chunks avoid oversized native values.
// Publish PREPARING first, UNSENT only after full body read-back and SHA-256 check.
// Persist ATTEMPTED BEFORE POST. Never rebase the version, mutate the saved body,
// replace an uncertain reference, or retry automatically. Recovery uses SAME body.
// Current server access is checked before exposing a pending body or submitting it.
// ATTEMPTED cannot be discarded. Only the tested API's EXACT stale-version rejection
// is terminal: retain it as STALE_REJECTED until explicit review/discard with a
// verified NEWER parent. Generic 409, access loss and uncertain errors are NOT proof.
// CONFIRMED receipt is also protected/persisted, then explicitly acknowledged by UI.
// UI must hide data on blur/background/session change, provide a generation guard,
// and refresh CURRENT server state after receipt/replay, not treat receipt as current.
// Original report location, legacy occurrence time, status and actor IDs are NOT sent.
// GPS values are unverified claims. No GPS permission/capture, photos or AI here.
// These local checks are defensive, NOT server authorization or tamper-proof storage.
// API URL is not a DB fingerprint: never switch backend DB while a save is pending.
// Storage loss/uninstall/restore is not recoverable by inventing another reference.
// No native diagnostic, token, body or receipt logging. No AsyncStorage/Sync Center.
// Compile first; SecureStore size/failure/restart/account tests remain required.
// Current HTTP LAN transport is prototype-only, not safe for real police records.

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import { AppState } from 'react-native';
import { appConfig } from '../config/appConfig';
import { readSecureSession } from './secureSessionStorage';

export type AccidentLocation =
  | { source: 'NOT_RECORDED' }
  | { source: 'MANUAL'; text: string; latitude: number | null; longitude: number | null }
  | { source: 'DEVICE_GPS'; text: string | null; latitude: number; longitude: number;
      accuracyMeters: number | null; deviceReportedAt: string | null };
export interface AccidentSceneFields {
  roadName: string | null; weatherCode: string; roadConditionCode: string; lightingCode: string;
  vehicleCount: number | null; injuredCount: number | null; fatalityCount: number | null;
  circumstances: string | null; sceneNotes: string | null; location: AccidentLocation;
}
export interface AccidentSaveFields {
  expectedVersion: number; changeReason: string; scene: AccidentSceneFields;
}
export interface AccidentSaveBody extends AccidentSaveFields { submissionId: string; }
export interface AccidentSaveContext {
  apiBaseUrl: string; officerId: string; incidentId: string; token: string; // MEMORY ONLY
}
export interface AccidentReceipt {
  incidentId: string; savedIncidentVersion: number; scene: Record<string, any>;
}
export interface AccidentSaveResult { httpStatus: 200 | 201; replayed: boolean; receipt: AccidentReceipt; }
export interface PendingAccidentSave {
  phase: 'PREPARING' | 'UNSENT' | 'ATTEMPTED' | 'STALE_REJECTED' | 'CONFIRMED';
  submissionId: string; createdAt: string; attempts: number;
  body: AccidentSaveBody | null; // null ONLY when interrupted PREPARING
  result: AccidentSaveResult | null;
}
export type AccidentSaveGuard = () => boolean;
export class AccidentSaveFailure extends Error {
  constructor(message: string, public kind: 'SCOPE' | 'ACCESS' | 'BUSY' | 'VALIDATION' |
    'STORAGE' | 'REVIEW_REQUIRED' | 'UNCERTAIN', public httpStatus?: number) { super(message); }
}
interface Scope { apiBaseUrl: string; officerId: string; incidentId: string; }
interface Head {
  format: 1; scope: Scope; submissionId: string; createdAt: string;
  phase: PendingAccidentSave['phase']; attempts: number;
  bodyHash: string; bodyLength: number; bodyChunks: number;
  receiptHash: string | null; receiptLength: number; receiptChunks: number; receiptSlots: number;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH = /^[0-9a-f]{64}$/;
const CHUNK = 1600;
const MAX_BODY = 200000;
const MAX_RECEIPT = 200000;
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const busy = new Set<string>();
const record = (v: unknown): v is Record<string, any> => v !== null && typeof v === 'object' && !Array.isArray(v);
const positiveVersion = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 2147483647;
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
function ascii(v: unknown): string {
  return JSON.stringify(v).replace(/[\u007f-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4,'0')}`);
}
const digest = (v: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,v);
function base(v: string): string { return v.trim().replace(/\/+$/, ''); }
function scopeOf(c: AccidentSaveContext): Scope {
  const url = typeof c.apiBaseUrl === 'string' ? base(c.apiBaseUrl) : '';
  if (!UUID.test(c.officerId) || !UUID.test(c.incidentId) || !c.token || url !== base(appConfig.apiBaseUrl)
    || url.length > 300 || !/^https?:\/\/[^\s?#]+$/.test(url) || /^https?:\/\/[^/]*@/.test(url)) {
    throw new AccidentSaveFailure('Officer, incident or API configuration changed. Return and refresh.','SCOPE');
  }
  return { apiBaseUrl: url, officerId: c.officerId.toLowerCase(), incidentId: c.incidentId.toLowerCase() };
}
async function ensureCurrent(c: AccidentSaveContext, guard: AccidentSaveGuard): Promise<Scope> {
  const scope = scopeOf(c);
  if (AppState.currentState !== 'active' || !guard()) throw new AccidentSaveFailure('Screen is no longer active. Refresh under the correct officer.','SCOPE');
  const session = await readSecureSession('officer');
  const profile = session?.profile as { id?: string } | undefined;
  if (session?.token !== c.token || profile?.id?.toLowerCase() !== scope.officerId
    || AppState.currentState !== 'active' || !guard() || scope.apiBaseUrl !== base(appConfig.apiBaseUrl)) {
    throw new AccidentSaveFailure('Officer session or screen changed. No replacement reference was created.','SCOPE');
  }
  return scope;
}
function safeFailure(e: unknown): AccidentSaveFailure {
  return e instanceof AccidentSaveFailure ? e : new AccidentSaveFailure(
    'Protected save storage could not be verified. Do not clear app data or replace a pending reference.','STORAGE');
}
async function exclusive<T>(scope: Scope, work: (root: string) => Promise<T>): Promise<T> {
  const root = `accscene.v1.${await digest(ascii(scope))}`;
  if (busy.has(root)) throw new AccidentSaveFailure('A save/recovery operation is already in progress for this incident. Wait, then refresh.','BUSY');
  busy.add(root);
  try { return await work(root); } catch (e) { throw safeFailure(e); } finally { busy.delete(root); }
}
function reject(message: string): never { throw new AccidentSaveFailure(message,'VALIDATION'); }
function exact(v: unknown, keys: string[], label: string): asserts v is Record<string, any> {
  if (!record(v) || Object.keys(v).length !== keys.length || keys.some(k => !Object.prototype.hasOwnProperty.call(v,k))) reject(`${label} has missing or unexpected fields.`);
}
function text(v: unknown, min: number, max: number, label: string, nullable = false): string | null {
  if (nullable && v === null) return null;
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) reject(`${label} must contain ${min}-${max} characters${nullable ? ' or be null' : ''}.`);
  return (v as string).trim();
}
function number(v: unknown, min: number, max: number, label: string, nullable = false, integer = false): number | null {
  if (nullable && v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (integer && !Number.isInteger(v))) reject(`${label} is outside its allowed range${nullable ? '; use null for unknown' : ''}.`);
  return v as number;
}
function deviceTime(v: unknown): string | null {
  if (v === null) return null;
  const m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(v);
  if (!m) return reject('Device time must be a real timestamp with seconds and explicit timezone, or null.');
  const [y,mo,d,h,mi,s] = m.slice(1,7).map(Number);
  const date = new Date(0); date.setUTCFullYear(y,mo-1,d);
  if (y < 1 || mo < 1 || mo > 12 || d < 1 || date.getUTCFullYear() !== y || date.getUTCMonth() !== mo-1
    || date.getUTCDate() !== d || h > 23 || mi > 59 || s > 59 || !Number.isFinite(Date.parse(v as string))
    || (m[7] !== 'Z' && (Number(m[7].slice(1,3)) > 23 || Number(m[7].slice(4,6)) > 59))) reject('Device time contains an invalid date, time or offset.');
  const normalized = new Date(v as string).toISOString();
  if (!/^(?!0000)\d{4}-/.test(normalized)) reject('Normalized device time must remain within UTC years 0001-9999.');
  return normalized;
}
// Explicit extraction prevents caller-supplied actor/status/server fields reaching POST.
function fields(v: AccidentSaveFields): AccidentSaveFields {
  exact(v,['expectedVersion','changeReason','scene'],'Save');
  if (!positiveVersion(v.expectedVersion)) reject('Use the reviewed current parent version.');
  const s = v.scene;
  exact(s,['roadName','weatherCode','roadConditionCode','lightingCode','vehicleCount','injuredCount','fatalityCount','circumstances','sceneNotes','location'],'Scene');
  const l = s.location;
  if (!record(l)) reject('Location must have an explicit source.');
  let location: AccidentLocation;
  if (l.source === 'NOT_RECORDED') { exact(l,['source'],'Unrecorded location'); location = { source: 'NOT_RECORDED' }; }
  else if (l.source === 'MANUAL') {
    exact(l,['source','text','latitude','longitude'],'Manual location');
    if ((l.latitude === null) !== (l.longitude === null)) reject('Manual coordinates must be a pair or both null.');
    location = { source: 'MANUAL', text: text(l.text,3,500,'Manual location') as string,
      latitude: number(l.latitude,-90,90,'Latitude',true), longitude: number(l.longitude,-180,180,'Longitude',true) };
  } else if (l.source === 'DEVICE_GPS') {
    exact(l,['source','text','latitude','longitude','accuracyMeters','deviceReportedAt'],'GPS location');
    location = { source: 'DEVICE_GPS', text: text(l.text,3,500,'GPS location text',true),
      latitude: number(l.latitude,-90,90,'Latitude') as number, longitude: number(l.longitude,-180,180,'Longitude') as number,
      accuracyMeters: number(l.accuracyMeters,0,100000,'Reported accuracy',true), deviceReportedAt: deviceTime(l.deviceReportedAt) };
  } else return reject('Select a supported scene location source.');
  return { expectedVersion: v.expectedVersion, changeReason: text(v.changeReason,5,2000,'Change reason') as string,
    scene: { roadName: text(s.roadName,1,200,'Road name',true), weatherCode: text(s.weatherCode,1,100,'Weather code') as string,
      roadConditionCode: text(s.roadConditionCode,1,100,'Road code') as string, lightingCode: text(s.lightingCode,1,100,'Lighting code') as string,
      vehicleCount: number(s.vehicleCount,0,10000,'Vehicle count',true,true), injuredCount: number(s.injuredCount,0,10000,'Injury count',true,true),
      fatalityCount: number(s.fatalityCount,0,10000,'Fatality count',true,true), circumstances: text(s.circumstances,1,10000,'Circumstances',true),
      sceneNotes: text(s.sceneNotes,1,10000,'Scene notes',true), location } };
}
function checkHead(v: unknown, scope: Scope): Head {
  if (!record(v) || v.format !== 1 || ascii(v.scope) !== ascii(scope) || !UUID.test(v.submissionId)
    || !['PREPARING','UNSENT','ATTEMPTED','STALE_REJECTED','CONFIRMED'].includes(v.phase) || !Number.isSafeInteger(v.attempts) || v.attempts < 0
    || (['PREPARING','UNSENT'].includes(v.phase) && v.attempts !== 0) || (['ATTEMPTED','STALE_REJECTED','CONFIRMED'].includes(v.phase) && v.attempts < 1)
    || typeof v.createdAt !== 'string' || !Number.isFinite(Date.parse(v.createdAt)) || !HASH.test(v.bodyHash)
    || !Number.isSafeInteger(v.bodyLength) || v.bodyLength < 1 || v.bodyLength > MAX_BODY
    || v.bodyChunks !== Math.ceil(v.bodyLength/CHUNK) || !Number.isSafeInteger(v.receiptSlots) || v.receiptSlots < 0
    || v.receiptSlots > Math.ceil(MAX_RECEIPT/CHUNK) || !Number.isSafeInteger(v.receiptLength) || v.receiptLength < 0 || v.receiptLength > MAX_RECEIPT
    || v.receiptChunks !== Math.ceil(v.receiptLength/CHUNK) || v.receiptChunks > v.receiptSlots
    || (v.receiptLength === 0 ? v.receiptHash !== null : !HASH.test(v.receiptHash))
    || (v.phase === 'CONFIRMED' && v.receiptLength === 0)) throw new AccidentSaveFailure('Protected pending-save metadata is invalid. Do not clear or overwrite it.','STORAGE');
  return v as Head;
}
const chunkKey = (root: string,h: Head,kind: 'b' | 'r',i: number) => `${root}.${h.submissionId}.${kind}.${i}`;
async function readHead(root: string,scope: Scope): Promise<Head | null> {
  const value = await SecureStore.getItemAsync(`${root}.head`,OPTIONS);
  return value === null ? null : checkHead(JSON.parse(value),scope);
}
async function writeHead(root: string,h: Head): Promise<void> {
  const value = ascii(h);
  if (value.length > CHUNK) throw new AccidentSaveFailure('Protected save metadata exceeds the storage bound.','STORAGE');
  await SecureStore.setItemAsync(`${root}.head`,value,OPTIONS);
  if (await SecureStore.getItemAsync(`${root}.head`,OPTIONS) !== value) throw new AccidentSaveFailure('Protected save metadata could not be read back. Keep the original reference.','STORAGE');
}
async function writeChunks(root: string,h: Head,kind: 'b' | 'r',value: string): Promise<void> {
  for (let i=0; i<Math.ceil(value.length/CHUNK); i+=1) await SecureStore.setItemAsync(chunkKey(root,h,kind,i),value.slice(i*CHUNK,(i+1)*CHUNK),OPTIONS);
}
async function readChunks(root: string,h: Head,kind: 'b' | 'r'): Promise<string> {
  const length = kind === 'b' ? h.bodyLength : h.receiptLength;
  const expectedHash = kind === 'b' ? h.bodyHash : h.receiptHash;
  let value = '';
  for (let i=0; i<Math.ceil(length/CHUNK); i+=1) {
    const piece = await SecureStore.getItemAsync(chunkKey(root,h,kind,i),OPTIONS);
    if (piece === null || piece.length !== Math.min(CHUNK,length-i*CHUNK) || /[^\x00-\x7f]/.test(piece)) throw new AccidentSaveFailure('Protected save data is incomplete. Do not submit a reconstructed or replacement request.','STORAGE');
    value += piece;
  }
  if (value.length !== length || await digest(value) !== expectedHash) throw new AccidentSaveFailure('Protected save data failed verification. Retain the original reference.','STORAGE');
  return value;
}
function receipt(v: unknown,body: AccidentSaveBody,scope: Scope): AccidentSaveResult {
  if (!record(v) || ![200,201].includes(v.httpStatus) || typeof v.replayed !== 'boolean' || !record(v.receipt)
    || v.receipt.incidentId !== scope.incidentId || v.receipt.savedIncidentVersion !== body.expectedVersion+1
    || !record(v.receipt.scene) || v.receipt.scene.incident_id !== scope.incidentId
    || v.receipt.scene.incident_version !== body.expectedVersion+1 || v.receipt.scene.previous_incident_version !== body.expectedVersion
    || v.receipt.scene.updated_by_officer_id !== scope.officerId || !UUID.test(v.receipt.scene.created_by_officer_id)
    || v.receipt.scene.last_change_reason !== body.changeReason) throw new AccidentSaveFailure('Save receipt could not be verified. Keep the original pending request.','UNCERTAIN');
  const s = v.receipt.scene, b = body.scene, l = b.location;
  const comparisons = sceneComparisons(s,b);
  if (comparisons.some(([a,b]) => a !== b) || (l.source === 'NOT_RECORDED' ? s.location_recorded_at !== null
    : typeof s.location_recorded_at !== 'string' || !Number.isFinite(Date.parse(s.location_recorded_at)))) throw new AccidentSaveFailure('Receipt does not match the immutable reviewed scene. Keep the pending request.','UNCERTAIN');
  return copy(v) as AccidentSaveResult;
}
function sceneComparisons(s: Record<string,any>,b: AccidentSceneFields): Array<[unknown,unknown]> {
  const l = b.location;
  return [[s.road_name,b.roadName],[s.weather_code,b.weatherCode],
    [s.road_condition_code,b.roadConditionCode],[s.lighting_code,b.lightingCode],[s.vehicle_count,b.vehicleCount],
    [s.injured_count,b.injuredCount],[s.fatality_count,b.fatalityCount],[s.circumstances,b.circumstances],[s.scene_notes,b.sceneNotes],
    [s.location_source,l.source],[s.scene_location_text,l.source === 'NOT_RECORDED' ? null : l.text],
    [s.scene_latitude,l.source === 'NOT_RECORDED' ? null : l.latitude],[s.scene_longitude,l.source === 'NOT_RECORDED' ? null : l.longitude],
    [s.scene_accuracy_meters,l.source === 'DEVICE_GPS' ? l.accuracyMeters : null],
    [s.device_reported_at,l.source === 'DEVICE_GPS' ? l.deviceReportedAt : null]];
}
async function pending(root: string,scope: Scope): Promise<{ head: Head; value: PendingAccidentSave } | null> {
  const h = await readHead(root,scope);
  if (!h) return null;
  if (h.phase === 'PREPARING') return { head:h, value:{ phase:h.phase,submissionId:h.submissionId,createdAt:h.createdAt,attempts:h.attempts,body:null,result:null } };
  const body = JSON.parse(await readChunks(root,h,'b')) as AccidentSaveBody;
  exact(body,['submissionId','expectedVersion','changeReason','scene'],'Stored request');
  if (body.submissionId !== h.submissionId || ascii({ submissionId:body.submissionId,
    ...fields({ expectedVersion:body.expectedVersion,changeReason:body.changeReason,scene:body.scene }) }) !== ascii(body)) throw new AccidentSaveFailure('Stored request changed or has invalid fields. Do not replace it.','STORAGE');
  const result = h.phase === 'CONFIRMED' ? receipt(JSON.parse(await readChunks(root,h,'r')),body,scope) : null;
  return { head:h,value:{ phase:h.phase,submissionId:h.submissionId,createdAt:h.createdAt,attempts:h.attempts,body,result } };
}
async function authorize(c: AccidentSaveContext,guard: AccidentSaveGuard): Promise<{ scope: Scope; parent: Record<string,any>; canEdit: boolean; scene: unknown }> {
  const scope = await ensureCurrent(c,guard);
  let response;
  try { response = await axios.get(`${scope.apiBaseUrl}/accident-scenes/${scope.incidentId}`,{ timeout:15000,headers:{ Authorization:`Bearer ${c.token}` } }); }
  catch (e: any) {
    const status = e?.response?.status;
    if ([401,403,404].includes(status)) throw new AccidentSaveFailure('Officer session or current incident access is unavailable. Pending data was not discarded.','ACCESS',status);
    throw new AccidentSaveFailure('Current access could not be verified online. No save request was sent.','REVIEW_REQUIRED',typeof status === 'number' ? status : undefined);
  }
  await ensureCurrent(c,guard);
  const p = response.data?.incident;
  if (!record(p) || p.id !== scope.incidentId || p.incident_type !== 'ACCIDENT' || !Number.isInteger(p.row_version)
    || p.row_version < 1 || p.row_version > 2147483647 || typeof response.data?.canEdit !== 'boolean') throw new AccidentSaveFailure('Current accident response could not be verified. No save was sent.','REVIEW_REQUIRED');
  return { scope,parent:p,canEdit:response.data.canEdit,scene:response.data.scene };
}

export async function readPendingAccidentSave(c: AccidentSaveContext,guard: AccidentSaveGuard): Promise<PendingAccidentSave | null> {
  try {
    const { scope } = await authorize(c,guard);
    return await exclusive(scope,async root => { const p = await pending(root,scope); await ensureCurrent(c,guard); return p ? copy(p.value) : null; });
  } catch (e) { throw safeFailure(e); }
}
export async function prepareAccidentSave(c: AccidentSaveContext,input: AccidentSaveFields,guard: AccidentSaveGuard): Promise<PendingAccidentSave> {
  try {
    const reviewed = fields(input); // validate BEFORE JSON copy; NaN/Infinity must NOT become null
    const { scope,parent,canEdit,scene } = await authorize(c,guard);
    if (record(scene) && sceneComparisons(scene,reviewed.scene).every(([a,b]) => a === b)) throw new AccidentSaveFailure('No scene observations changed. A reason alone does not create a scene correction.','VALIDATION');
    if (!canEdit || ['APPROVED','CLOSED'].includes(parent.status) || parent.row_version !== reviewed.expectedVersion) throw new AccidentSaveFailure('Incident changed or is locked. Review current records; do not silently rebase the draft.','REVIEW_REQUIRED',409);
    return await exclusive(scope,async root => {
      if (await readHead(root,scope)) throw new AccidentSaveFailure('Resolve the existing pending save before starting another scene edit.','REVIEW_REQUIRED');
      await ensureCurrent(c,guard);
      if (!await SecureStore.isAvailableAsync()) throw new AccidentSaveFailure('Protected save storage is unavailable. No request was sent.','STORAGE');
      const body: AccidentSaveBody = { submissionId:Crypto.randomUUID(),...reviewed };
      const value = ascii(body);
      if (value.length > MAX_BODY) throw new AccidentSaveFailure('Reviewed request exceeds the protected storage bound. No request was sent.','VALIDATION');
      const h: Head = { format:1,scope,submissionId:body.submissionId,createdAt:new Date().toISOString(),phase:'PREPARING',attempts:0,
        bodyHash:await digest(value),bodyLength:value.length,bodyChunks:Math.ceil(value.length/CHUNK),
        receiptHash:null,receiptLength:0,receiptChunks:0,receiptSlots:0 };
      await writeHead(root,h); await writeChunks(root,h,'b',value); await readChunks(root,h,'b');
      h.phase = 'UNSENT'; await writeHead(root,h);
      const loaded = await pending(root,scope);
      await ensureCurrent(c,guard);
      if (!loaded || loaded.value.phase !== 'UNSENT') throw new AccidentSaveFailure('Protected request preparation was not verified. No POST was sent.','STORAGE');
      return copy(loaded.value);
    });
  } catch (e) { throw safeFailure(e); }
}
export async function submitPendingAccidentSave(c: AccidentSaveContext,submissionId: string,guard: AccidentSaveGuard): Promise<AccidentSaveResult> {
  try {
    const { scope,parent,canEdit } = await authorize(c,guard);
    return await exclusive(scope,async root => {
      const p = await pending(root,scope);
      if (!p || p.head.submissionId !== submissionId || !p.value.body) throw new AccidentSaveFailure('Pending request is missing, incomplete or different. Do not reconstruct it or create a replacement reference.','STORAGE');
      if (p.head.phase === 'CONFIRMED') { await ensureCurrent(c,guard); return copy(p.value.result!); }
      if (p.head.phase === 'STALE_REJECTED') throw new AccidentSaveFailure('This immutable request was explicitly rejected for a stale version. Review current scene/history before explicitly discarding it and opening a new draft.','REVIEW_REQUIRED',409);
      if (p.head.phase === 'UNSENT' && (!canEdit || ['APPROVED','CLOSED'].includes(parent.status) || parent.row_version !== p.value.body.expectedVersion)) throw new AccidentSaveFailure('Unsent draft no longer matches the current editable parent. Review it before discarding/replacing.','REVIEW_REQUIRED',409);
      const h = p.head;
      h.phase = 'ATTEMPTED'; h.attempts += 1;
      await writeHead(root,h);
      const immutableBody = await readChunks(root,h,'b');
      await ensureCurrent(c,guard); // last lifecycle/session gate before explicit POST
      let response;
      try { response = await axios.post(`${scope.apiBaseUrl}/accident-scenes/${scope.incidentId}/save`,immutableBody,
        { timeout:15000,headers:{ Authorization:`Bearer ${c.token}`,'Content-Type':'application/json' } }); }
      catch (e: any) {
        const status = e?.response?.status;
        if ([401,403,404].includes(status)) throw new AccidentSaveFailure('Current access is unavailable. The original pending request remains protected; no replacement was made.','ACCESS',status);
        if ([400,409].includes(status)) {
          const message = e?.response?.data?.message;
          if (status === 409 && message === 'Incident changed. Refresh and review before retrying.') {
            // Tested API checks serialized original-reference replay BEFORE this exact
            // version rejection. It is NOT a generic concurrency/lock/timeout response.
            await ensureCurrent(c,guard);
            h.phase = 'STALE_REJECTED'; await writeHead(root,h);
          }
          throw new AccidentSaveFailure((typeof message === 'string' && message.length <= 800 ? message : 'Server rejected this reviewed request.') + ' Original body/reference retained. Review current scene/history; do not automatically retry or replace it.','REVIEW_REQUIRED',status);
        }
        throw new AccidentSaveFailure('Save not confirmed. The server may have committed. Recover ONLY the protected original reference/body when current access is available.','UNCERTAIN',typeof status === 'number' ? status : undefined);
      }
      await ensureCurrent(c,guard); // session/background change retains ATTEMPTED
      const flag = response.headers['x-submission-replayed'];
      if (![200,201].includes(response.status) || !['true','false'].includes(flag)) throw new AccidentSaveFailure('Save response status/replay flag could not be verified. Keep the original pending request.','UNCERTAIN');
      const result = receipt({ httpStatus:response.status,replayed:flag === 'true',receipt:response.data },p.value.body,scope);
      const value = ascii(result);
      if (value.length > MAX_RECEIPT) throw new AccidentSaveFailure('Server receipt exceeded the protected storage bound. Recover the original request; do not replace it.','UNCERTAIN');
      h.receiptHash = await digest(value); h.receiptLength = value.length; h.receiptChunks = Math.ceil(value.length/CHUNK);
      h.receiptSlots = Math.max(h.receiptSlots,h.receiptChunks);
      await writeHead(root,h); // retain receipt slot count if interrupted during chunk writes
      await writeChunks(root,h,'r',value); await readChunks(root,h,'r');
      h.phase = 'CONFIRMED'; await writeHead(root,h);
      const verified = await pending(root,scope);
      await ensureCurrent(c,guard);
      if (!verified?.value.result) throw new AccidentSaveFailure('Local receipt confirmation is incomplete. Keep the original reference.','STORAGE');
      return copy(verified.value.result);
    });
  } catch (e) { throw safeFailure(e); }
}
async function removeLocal(root: string,h: Head): Promise<void> {
  // Remove/recheck the pointer FIRST. Never touch a different/newer request.
  await SecureStore.deleteItemAsync(`${root}.head`,OPTIONS);
  if (await SecureStore.getItemAsync(`${root}.head`,OPTIONS) !== null) throw new AccidentSaveFailure('Protected request removal could not be verified. Refresh before a new edit.','STORAGE');
  // A platform cleanup failure can leave encrypted orphan chunks, never an active
  // pending pointer. No server deletion occurs. Native storage/retention testing required.
  for (const [kind,count] of [['b',h.bodyChunks],['r',h.receiptSlots]] as const) {
    for (let i=0;i<count;i+=1) { try { await SecureStore.deleteItemAsync(chunkKey(root,h,kind,i),OPTIONS); } catch { /* no sensitive diagnostics */ } }
  }
}
export async function discardUnsentAccidentSave(c: AccidentSaveContext,submissionId: string,guard: AccidentSaveGuard): Promise<void> {
  try {
    const { scope } = await authorize(c,guard);
    await exclusive(scope,async root => {
      const h = await readHead(root,scope);
      if (!h || h.submissionId !== submissionId || !['PREPARING','UNSENT'].includes(h.phase)) throw new AccidentSaveFailure('Only an unattempted draft can be discarded. An attempted save may already have committed.','REVIEW_REQUIRED');
      await ensureCurrent(c,guard); await removeLocal(root,h);
    });
  } catch (e) { throw safeFailure(e); }
}
// Explicit UI confirmation required: current records/history must be reviewed first.
// This removes LOCAL rejected data only; it does not cancel/delete anything on server.
export async function discardStaleRejectedAccidentSave(c: AccidentSaveContext,submissionId: string,guard: AccidentSaveGuard): Promise<void> {
  try {
    const { scope,parent } = await authorize(c,guard);
    await exclusive(scope,async root => {
      const p = await pending(root,scope);
      if (!p || p.head.submissionId !== submissionId || p.head.phase !== 'STALE_REJECTED' || !p.value.body
        || parent.row_version <= p.value.body.expectedVersion) throw new AccidentSaveFailure('Only an explicitly stale-rejected request with a verified newer parent can be discarded. Keep uncertain attempts intact.','REVIEW_REQUIRED');
      await ensureCurrent(c,guard); await removeLocal(root,p.head);
    });
  } catch (e) { throw safeFailure(e); }
}
export async function acknowledgeAccidentReceipt(c: AccidentSaveContext,submissionId: string,guard: AccidentSaveGuard): Promise<void> {
  try {
    const { scope } = await authorize(c,guard);
    await exclusive(scope,async root => {
      const p = await pending(root,scope);
      if (!p || p.head.submissionId !== submissionId || p.head.phase !== 'CONFIRMED' || !p.value.result) throw new AccidentSaveFailure('A verified, protected server receipt is required before acknowledging this save.','REVIEW_REQUIRED');
      await ensureCurrent(c,guard); await removeLocal(root,p.head);
    });
  } catch (e) { throw safeFailure(e); }
}
