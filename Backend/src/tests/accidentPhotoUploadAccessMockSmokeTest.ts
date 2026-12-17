// NEW: Backend/src/tests/accidentPhotoUploadAccessMockSmokeTest.ts
// MOCK ONLY: no DB/network/files/images/admission/journals/authentication/uploads.
// SQL text checks are NOT proof of real PostgreSQL authorization behavior.
// Synthetic IDs/results only. Compile first; run with the explicit flag below.
import { strict as assert } from 'node:assert';
import type { AccidentPhotoSqlScope, AccidentPhotoSqlResult } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { authorizeAccidentPhotoUploadReceptionInSqlScope as authorize,
  requireAccidentPhotoUploadReceptionInSqlScope as requireAccess,
  AccidentPhotoUploadAccessFailure, AccidentPhotoUploadAccessRefused
} from '../services/accidentPhotoUploadAccessService';
const incidentId = '11111111-1111-4111-8111-111111111111';
const officerId = '22222222-2222-4222-8222-222222222222';
const nil = '00000000-0000-0000-0000-000000000000';
const input = () => ({ incidentId, officerId });
const row = (allowed = true): AccidentPhotoSqlResult => ({ rows: [{ isolation: 'read committed', allowed }], rowCount: 1 });
function mock(respond: () => Promise<AccidentPhotoSqlResult> = async () => row()) {
  const calls: Array<{ sql: string; values: readonly unknown[] }> = [];
  const scope: AccidentPhotoSqlScope = { async query(sql, values) {
    calls.push({ sql, values: [...(values ?? [])] }); return await respond();
  } };
  return { scope, calls };
}
async function fails(action: () => Promise<unknown>, status: 400 | 503) {
  await assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof AccidentPhotoUploadAccessFailure);
    assert.equal(error.httpStatus, status);
    assert.equal(error.code, status === 400 ? 'INVALID_PHOTO_ACCESS_INPUT' : 'PHOTO_ACCESS_CHECK_UNAVAILABLE');
    return true;
  });
}
const checks: Array<readonly [string, () => Promise<void>]> = [
 ['allowed decision grants reception only', async () => {
  assert.deepEqual(await authorize(mock().scope, input()), { kind: 'RECEPTION_ACCESS_ALLOWED', writeAuthorized: false, receiptVerified: false });
 }],
 ['denied decision is fixed nondisclosing 404', async () => {
  assert.deepEqual(await authorize(mock(async () => row(false)).scope, input()), { kind: 'NOT_FOUND', httpStatus: 404, message: 'Incident not found.' });
 }],
 ['allowed adapter returns void', async () => { assert.equal(await requireAccess(mock().scope, input()), undefined); }],
 ['denied adapter throws instead of returning a decision', async () => {
  await assert.rejects(() => requireAccess(mock(async () => row(false)).scope, input()), (error: unknown) => {
   assert.ok(error instanceof AccidentPhotoUploadAccessRefused); assert.equal(error.httpStatus, 404);
   assert.equal(error.code, 'INCIDENT_NOT_FOUND'); assert.equal(error.message, 'Incident not found.'); return true;
  });
 }],
 ['invalid incident identities refused before query', async () => {
  for (const value of [nil, 'bad', null, 1, [incidentId], 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA']) {
   const m = mock(); await fails(() => authorize(m.scope, { ...input(), incidentId: value }), 400); assert.equal(m.calls.length, 0);
  }
 }],
 ['invalid officer identities refused before query', async () => {
  for (const value of [nil, 'bad', null, 1, [officerId], 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA']) {
   const m = mock(); await fails(() => authorize(m.scope, { ...input(), officerId: value }), 400); assert.equal(m.calls.length, 0);
  }
 }],
 ['non-object inputs refused without query', async () => {
  for (const value of [undefined, null, '', 1, true, [], [input()]]) {
   const m = mock(); await fails(() => authorize(m.scope, value), 400); assert.equal(m.calls.length, 0);
  }
 }],
 ['role and receipt overrides refused', async () => {
  for (const key of ['role', 'userId', 'submissionId', 'expectedVersion', 'namespaceId', 'attachmentId']) {
   const m = mock(); await fails(() => authorize(m.scope, { ...input(), [key]: 'override' }), 400); assert.equal(m.calls.length, 0);
  }
 }],
 ['both identities required', async () => {
  for (const value of [{ incidentId }, { officerId }, {}]) {
   const m = mock(); await fails(() => authorize(m.scope, value), 400); assert.equal(m.calls.length, 0);
  }
 }],
 ['one query uses bound identity parameters', async () => {
  const m = mock(); await authorize(m.scope, input()); assert.equal(m.calls.length, 1);
  assert.deepEqual(m.calls[0].values, [incidentId, officerId]);
  assert.ok(!m.calls[0].sql.includes(incidentId)); assert.ok(!m.calls[0].sql.includes(officerId));
  assert.match(m.calls[0].sql, /\$1::uuid/); assert.match(m.calls[0].sql, /\$2::uuid/);
 }],
 ['query text contains access predicates but no mutation or receipt lookup', async () => {
  const m = mock(); await authorize(m.scope, input()); const sql = m.calls[0].sql;
  assert.match(sql, /o\.role='ADMIN'/); assert.match(sql, /reported_by_officer_id/); assert.match(sql, /revoked_at IS NULL/);
  assert.ok(!/\b(INSERT|UPDATE|DELETE|TRUNCATE|ALTER|CREATE|DROP)\b/i.test(sql));
  assert.ok(!/attachment|submission|namespace|row_version|status|FOR\s+SHARE/i.test(sql));
 }],
 ['native query failure sanitized without retry', async () => {
  const m = mock(async () => { throw new Error('SYNTHETIC_PRIVATE_DIAGNOSTIC'); });
  await assert.rejects(() => authorize(m.scope, input()), (error: unknown) => {
   assert.ok(error instanceof AccidentPhotoUploadAccessFailure); assert.equal(error.httpStatus, 503);
   assert.ok(!error.message.includes('SYNTHETIC_PRIVATE_DIAGNOSTIC')); return true;
  }); assert.equal(m.calls.length, 1);
 }],
 ['invalid row counts fail closed', async () => {
  for (const value of [{ rows: [], rowCount: 0 }, { rows: row().rows, rowCount: 0 },
   { rows: row().rows, rowCount: null }, { rows: [...row().rows, ...row().rows], rowCount: 2 }]) {
   await fails(() => authorize(mock(async () => value).scope, input()), 503);
  }
 }],
 ['non-boolean access results fail closed', async () => {
  for (const allowed of ['true', 'false', 1, 0, null, undefined, []]) {
   await fails(() => authorize(mock(async () => ({ rows: [{ isolation: 'read committed', allowed }], rowCount: 1 })).scope, input()), 503);
  }
 }],
 ['unexpected isolation fails closed', async () => {
  for (const isolation of ['repeatable read', 'serializable', '', null, undefined]) {
   await fails(() => authorize(mock(async () => ({ rows: [{ isolation, allowed: true }], rowCount: 1 })).scope, input()), 503);
  }
 }],
 ['unexpected result fields fail closed', async () => {
  await fails(() => authorize(mock(async () => ({ rows: [{ isolation: 'read committed', allowed: true, privateReceipt: 'synthetic' }], rowCount: 1 })).scope, input()), 503);
 }],
 ['each call queries again rather than caching access', async () => {
  let allowed = true; const m = mock(async () => row(allowed));
  assert.equal((await authorize(m.scope, input())).kind, 'RECEPTION_ACCESS_ALLOWED'); allowed = false;
  assert.equal((await authorize(m.scope, input())).kind, 'NOT_FOUND'); assert.equal(m.calls.length, 2);
 }],
 ['decisions frozen and original input unchanged', async () => {
  const value = input(); const before = JSON.stringify(value);
  assert.ok(Object.isFrozen(await authorize(mock().scope, value)));
  assert.ok(Object.isFrozen(await authorize(mock(async () => row(false)).scope, value)));
  assert.equal(JSON.stringify(value), before);
 }]
];
async function main() {
 assert.equal(process.argv.length, 3); assert.equal(process.argv[2], '--run-no-write-upload-access-mock-check');
 console.log('UPLOAD ACCESS MOCKS: synthetic query results only; no real SQL executed.');
 let passed = 0;
 for (const [label, check] of checks) { await check(); passed += 1; console.log(`PASS ${passed}: ${label}`); }
 assert.equal(passed, 18);
 console.log('ALL 18 NO_WRITE_UPLOAD_ACCESS_MOCK_CHECKS_PASSED');
 console.log('RealSQLRoleReporterAssignmentHTTPAuthenticationRevocationRacesAndStorage=NOT_TESTED');
 console.log('NO DATABASE, NETWORK, FILE, IMAGE OR UPLOAD OPERATIONS REQUESTED. UPLOADS REMAIN DISABLED.');
}
void main().catch((error: unknown) => {
 console.error('FAIL: upload access mock checks did not pass.');
 if (error instanceof Error) console.error(error.message); process.exitCode = 1;
});
