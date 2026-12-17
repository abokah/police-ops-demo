// NEW: Backend/src/tests/accidentPhotoUploadRequestSmokeTest.ts
// PURE REQUEST-CONTRACT TEST. No DB/FS/network/image operations or tokens.
// Only synthetic strings/objects. Does not import runtime journal/storage code.
// Compile first; then run with --run-no-write-upload-request-check.
// This is NOT HTTP multipart, authorization, upload or recovery verification.

import { strict as assert } from 'node:assert';
import {
  AccidentPhotoUploadRequest,
  AccidentPhotoUploadRequestFailure,
  parseAccidentPhotoUploadRequest,
  buildAccidentPhotoUploadJournalInput
} from '../services/accidentPhotoUploadRequestService';

const reference = '11111111-1111-4111-8111-111111111111';
const incident = '22222222-2222-4222-8222-222222222222';
const officer = '33333333-3333-4333-8333-333333333333';
const nil = '00000000-0000-0000-0000-000000000000';
function fields(): Record<string, unknown> {
  return { submissionId: reference, expectedVersion: '1',
    changeReason: 'Synthetic request contract check', caption: 'Synthetic caption' };
}
function refuses(action: () => unknown): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof AccidentPhotoUploadRequestFailure);
    assert.equal(error.code, 'INVALID_PHOTO_UPLOAD_REQUEST');
    assert.equal(error.httpStatus, 400);
    return true;
  });
}
function normalized(): AccidentPhotoUploadRequest {
  return parseAccidentPhotoUploadRequest(fields());
}
function forged(value: unknown): AccidentPhotoUploadRequest {
  // Deliberately bypass compile-time types to exercise runtime defensive checks.
  return value as AccidentPhotoUploadRequest;
}

const checks: Array<readonly [string, () => void]> = [
  ['canonical text fields produce numeric reviewed version', () => {
    assert.deepEqual(normalized(), { submissionId: reference, expectedVersion: 1,
      changeReason: 'Synthetic request contract check', caption: 'Synthetic caption' });
  }],
  ['empty and whitespace captions become null', () => {
    for (const caption of ['', ' \t\r\n ']) {
      assert.equal(parseAccidentPhotoUploadRequest({ ...fields(), caption }).caption, null);
    }
  }],
  ['reason and caption trim consistently', () => {
    const value = parseAccidentPhotoUploadRequest({ ...fields(),
      changeReason: '  Valid reason  ', caption: '  Valid caption  ' });
    assert.equal(value.changeReason, 'Valid reason');
    assert.equal(value.caption, 'Valid caption');
  }],
  ['inclusive version and text-length boundaries accepted', () => {
    const value = parseAccidentPhotoUploadRequest({ ...fields(), expectedVersion: '2147483646',
      changeReason: 'r'.repeat(2000), caption: 'c'.repeat(2000) });
    assert.equal(value.expectedVersion, 2147483646);
    assert.equal(value.caption?.length, 2000);
    assert.equal(parseAccidentPhotoUploadRequest({ ...fields(), changeReason: '12345' }).changeReason, '12345');
  }],
  ['noncanonical, non-string and out-of-range versions refused', () => {
    for (const expectedVersion of ['', '0', '-1', '+1', '01', ' 1', '1 ', '1.0', '1e0',
      '2147483647', '99999999999', 1, null, undefined, ['1'], {}]) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), expectedVersion }));
    }
  }],
  ['invalid, nil, wrong-version and uppercase references refused', () => {
    for (const submissionId of [nil, 'not-a-uuid', reference.replace('-4111-', '-5111-'),
      'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA', reference.replace('-8111-', '-7111-'), 1, null]) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), submissionId }));
    }
  }],
  ['each required text field must be present', () => {
    for (const key of Object.keys(fields())) {
      const value = fields(); delete value[key];
      refuses(() => parseAccidentPhotoUploadRequest(value));
    }
  }],
  ['array-valued duplicate scalar fields refused', () => {
    for (const key of Object.keys(fields())) {
      const value = fields(); value[key] = [value[key], value[key]];
      refuses(() => parseAccidentPhotoUploadRequest(value));
    }
  }],
  ['unknown and server-owned metadata fields refused', () => {
    for (const key of ['officerId', 'incidentId', 'role', 'attachmentId', 'namespaceId',
      'mimeType', 'byteLength', 'sha256Hex', 'width', 'height', 'photo', 'unexpected']) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), [key]: 'untrusted' }));
    }
  }],
  ['non-object transport input refused', () => {
    for (const value of [undefined, null, '', 1, true, [], [fields()]]) {
      refuses(() => parseAccidentPhotoUploadRequest(value));
    }
  }],
  ['short, blank and non-string reasons refused', () => {
    for (const changeReason of ['', '    ', '1234', ' 1234 ', 12345, null, {}]) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), changeReason }));
    }
  }],
  ['non-string transport captions refused', () => {
    for (const caption of [null, undefined, 1, false, {}, ['caption']]) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), caption }));
    }
  }],
  ['overlong raw reason and caption refused before normalization', () => {
    for (const key of ['changeReason', 'caption']) {
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), [key]: 'x'.repeat(2001) }));
      refuses(() => parseAccidentPhotoUploadRequest({ ...fields(), [key]: ' '.repeat(2001) }));
    }
  }],
  ['parsed result frozen and input not changed', () => {
    const original = fields(); const before = JSON.stringify(original);
    assert.ok(Object.isFrozen(parseAccidentPhotoUploadRequest(original)));
    assert.equal(JSON.stringify(original), before);
  }],
  ['identical original text fields yield identical normalized request', () => {
    assert.deepEqual(parseAccidentPhotoUploadRequest(fields()), parseAccidentPhotoUploadRequest(fields()));
  }],
  ['journal input takes actor and incident only from separate trusted arguments', () => {
    const value = buildAccidentPhotoUploadJournalInput(incident, officer, normalized());
    assert.deepEqual(value, { incidentId: incident, officerId: officer, expectedVersion: 1,
      changeReason: 'Synthetic request contract check', caption: 'Synthetic caption' });
    assert.ok(Object.isFrozen(value));
    assert.ok(!Object.prototype.hasOwnProperty.call(value, 'submissionId'));
  }],
  ['invalid actor or route identities refused', () => {
    for (const value of [nil, 'not-a-uuid', null, 1, ['id'],
      'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA']) {
      refuses(() => buildAccidentPhotoUploadJournalInput(value, officer, normalized()));
      refuses(() => buildAccidentPhotoUploadJournalInput(incident, value, normalized()));
    }
  }],
  ['forged normalized requests revalidated before journal input construction', () => {
    for (const value of [null, {}, { ...normalized(), expectedVersion: '1' },
      { ...normalized(), expectedVersion: 0 }, { ...normalized(), expectedVersion: 2147483647 },
      { ...normalized(), submissionId: nil }, { ...normalized(), caption: '' },
      { ...normalized(), changeReason: 'bad' }, { ...normalized(), officerId: officer }]) {
      refuses(() => buildAccidentPhotoUploadJournalInput(incident, officer, forged(value)));
    }
  }],
  ['normalized null caption remains null in journal input', () => {
    const request = parseAccidentPhotoUploadRequest({ ...fields(), caption: '' });
    assert.equal(buildAccidentPhotoUploadJournalInput(incident, officer, request).caption, null);
  }],
  ['failure exposes only fixed sanitized message, code and status', () => {
    const marker = 'SYNTHETIC_DO_NOT_ECHO';
    try {
      parseAccidentPhotoUploadRequest({ ...fields(), unexpected: marker });
      assert.fail('Expected request refusal');
    } catch (error: unknown) {
      assert.ok(error instanceof AccidentPhotoUploadRequestFailure);
      assert.equal(error.message, 'Invalid photo upload request. Review the original photo request fields.');
      assert.ok(!error.message.includes(marker));
      assert.equal(error.httpStatus, 400);
    }
  }]
];

function main(): void {
  if (process.argv.length !== 3 || process.argv[2] !== '--run-no-write-upload-request-check') {
    throw new Error('Use --run-no-write-upload-request-check for this standalone synthetic test.');
  }
  console.log('PHOTO UPLOAD REQUEST CONTRACT: synthetic strings only; no application operations.');
  let passed = 0;
  for (const [label, check] of checks) {
    check(); passed += 1;
    console.log(`PASS ${passed}: ${label}`);
  }
  assert.equal(passed, 20);
  console.log('ALL 20 NO_WRITE_PHOTO_UPLOAD_REQUEST_CHECKS_PASSED');
  console.log('MultipartHTTPAuthorizationFileStorageReplayAndRecovery=NOT_TESTED');
  console.log('NO DATABASE, FILE, NETWORK OR IMAGE OPERATIONS REQUESTED. UPLOADS REMAIN DISABLED.');
}
try { main(); }
catch (error: unknown) {
  console.error('FAIL: request-contract test did not pass.');
  if (error instanceof Error) console.error(error.message);
  process.exitCode = 1;
}
