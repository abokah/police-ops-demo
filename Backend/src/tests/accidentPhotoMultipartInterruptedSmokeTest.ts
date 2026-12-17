// NEW: Backend/src/tests/accidentPhotoMultipartInterruptedSmokeTest.ts
// ISOLATED LOOPBACK CHARACTERIZATION: ONE case per fresh process.
// No live app, DB, journal, migrations, evidence files, credentials or real images.
// Synthetic incomplete body only. Never resets global processing admission.
// A held slot after uncertain parser cleanup is reported, NOT counted as proven
// successful cleanup. Do not mount uploads based on these results.
// Cases: abort, timeout (real configured timeout), chunked (raw aggregate limit).
// Compile first. Run one case with --run-interrupted-multipart-check --case=abort
// Stop on failure; do not automatically retry or restart the live backend.

import { strict as assert } from 'node:assert';
import { createServer, request as httpRequest } from 'node:http';
import express from 'express';
import {
  withAccidentPhotoMultipart, AccidentPhotoMultipartFailure,
  ACCIDENT_PHOTO_MULTIPART_MAX_BYTES, ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS
} from '../services/accidentPhotoMultipartService';
import {
  acquireAccidentPhotoProcessingSlot, AccidentPhotoValidationFailure
} from '../services/accidentPhotoValidationService';

interface Refusal { code: string; httpStatus: number; }
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(accept => { resolve = accept; });
  return { promise, resolve };
}
async function within<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([promise, new Promise<T>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error(message)), milliseconds);
    })]);
  } finally { if (timer) clearTimeout(timer); }
}
function admissionState(): 'AVAILABLE' | 'HELD' {
  try {
    const probe = acquireAccidentPhotoProcessingSlot();
    probe.release();
    return 'AVAILABLE';
  } catch (error: unknown) {
    assert.ok(error instanceof AccidentPhotoValidationFailure);
    assert.equal(error.code, 'VALIDATION_BUSY');
    return 'HELD';
  }
}

async function main(): Promise<void> {
  assert.equal(process.argv.length, 4, 'Supply the explicit run flag and exactly one case.');
  assert.equal(process.argv[2], '--run-interrupted-multipart-check');
  const selected = process.argv[3];
  assert.ok(['--case=abort', '--case=timeout', '--case=chunked'].includes(selected), 'Unsupported synthetic case.');
  const name = selected.slice('--case='.length);
  const gate = deferred<void>();
  const terminal = deferred<Refusal>();
  let consumeCalls = 0;
  let routeCalls = 0;
  let chunkedTransport = false;
  const boundary = 'PoliceSyntheticInterruptedBoundary';
  const app = express(); // No global body parser, live routes or authentication imports.
  app.post('/synthetic-interruption', (req, res) => {
    routeCalls += 1;
    chunkedTransport = req.headers['transfer-encoding'] === 'chunked'
      && req.headers['content-length'] === undefined;
    void (async () => {
      try {
        await withAccidentPhotoMultipart(req, res, async () => {
          assert.equal(req.file, undefined);
          assert.equal(req.body, undefined);
          gate.resolve(undefined); // Synthetic ordering gate, NOT police authentication.
        }, async () => {
          consumeCalls += 1;
          return 'UNEXPECTED_CONSUME';
        });
        terminal.resolve({ code: 'UNEXPECTED_ACCEPTANCE', httpStatus: 200 });
      } catch (error: unknown) {
        if (error instanceof AccidentPhotoMultipartFailure) {
          terminal.resolve({ code: error.code, httpStatus: error.httpStatus });
        } else {
          terminal.resolve({ code: 'UNEXPECTED_TEST_ERROR', httpStatus: 500 });
        }
      }
      // The helper may destroy the transport; do not pretend a status reached
      // the client. These are server-observed refusal codes/statuses only.
      if (!res.destroyed && !res.writableEnded) res.status(400).end();
    })();
  });
  const server = createServer(app);
  // Ensure Node's server-wide request timeout does not replace the helper timeout.
  server.requestTimeout = ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS + 20_000;
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.removeListener('error', reject); resolve(); });
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const clientClosed = deferred<void>();
  const client = httpRequest({ hostname: '127.0.0.1', port: address.port,
    path: '/synthetic-interruption', method: 'POST', agent: false,
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` }
  }, response => { response.resume(); });
  // ECONNRESET/closure is expected when the helper stops a hostile/incomplete
  // body. Never print native errors or raw data; do not retry this request.
  client.on('error', () => { /* Expected transport teardown; server result is checked. */ });
  client.once('close', () => clientClosed.resolve(undefined));
  client.setTimeout(ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS + 12_000, () => client.destroy());
  let passed = 0;
  function pass(label: string): void { passed += 1; console.log(`PASS ${passed}: ${label}`); }
  console.log(`INTERRUPTED MULTIPART: case=${name}; isolated loopback; no evidence operations.`);
  try {
    assert.equal(address.address, '127.0.0.1');
    assert.notEqual(address.port, 4000);
    assert.equal(admissionState(), 'AVAILABLE');
    pass('fresh process and separate loopback server start with available admission');

    if (name === 'chunked') {
      // A long multipart PREAMBLE avoids triggering the per-file limit first.
      // No file or field is created, and no closing boundary/end is sent.
      client.write(Buffer.from('SYNTHETIC_PREAMBLE_'));
    } else {
      client.write(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="synthetic"\r\nContent-Type: image/png\r\n\r\nSYNTHETIC_INCOMPLETE_IMAGE`));
    }
    await within(gate.promise, 5000, 'Synthetic ordering gate did not execute.');
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(routeCalls, 1);
    assert.equal(chunkedTransport, true);
    pass('one chunked request reaches synthetic gate before fields/file parsing');
    assert.equal(admissionState(), 'HELD');
    assert.equal(consumeCalls, 0);
    pass('processing admission remains held while the incomplete body is being received');

    const began = Date.now();
    if (name === 'abort') client.destroy();
    else if (name === 'chunked') {
      // Bounded synthetic allocation: cap plus one byte (about 8 MiB).
      // This single test sends no Content-Length and does NOT finish the body.
      client.write(Buffer.alloc(ACCIDENT_PHOTO_MULTIPART_MAX_BYTES + 1, 80));
    }
    // Timeout case deliberately remains incomplete for the real configured time.
    const result = await within(terminal.promise,
      ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS + 10_000, 'No bounded server refusal was observed.');
    if (name === 'abort') {
      assert.ok(['PHOTO_REQUEST_ABORTED', 'PHOTO_REQUEST_STREAM_FAILED',
        'PHOTO_RESPONSE_CLOSED'].includes(result.code), `Unexpected server code: ${result.code}`);
      assert.equal(result.httpStatus, 400);
    } else if (name === 'timeout') {
      assert.equal(result.code, 'PHOTO_MULTIPART_TIMEOUT');
      assert.equal(result.httpStatus, 408);
      // Gate/next-tick overhead permits slight scheduling drift before measurement.
      assert.ok(Date.now() - began >= ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS - 1500,
        'Refusal happened before the configured receive timeout.');
    } else {
      assert.equal(result.code, 'PHOTO_MULTIPART_LIMIT');
      assert.equal(result.httpStatus, 413);
    }
    pass('server-observed refusal matches the selected interruption; no HTTP-delivery claim');
    assert.equal(consumeCalls, 0);
    pass('interrupted body never reached the validated-image consume callback');
    await within(clientClosed.promise, 5000, 'Synthetic client transport did not close.');
    await new Promise<void>(resolve => setImmediate(resolve));
    const after = admissionState();
    console.log(`ServerRefusalCode=${result.code}`);
    console.log(`AdmissionAfterRefusal=${after}`);
    console.log(`ParserCleanupProven=${after === 'AVAILABLE' ? 'ADMISSION_RELEASE_OBSERVED_ONLY' : 'NO'}`);
    // Characterization, not a demand to force-release an uncertain parser.
    // HELD requires investigation before operational uploads; never reset here.
    if (after === 'HELD') console.log('FOLLOW_UP_REQUIRED: admission still held; uploads must remain disabled.');
    pass('post-refusal admission state measured without force-release or a replacement upload');
  } finally {
    client.destroy();
    server.closeAllConnections();
    await within(new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    }), 5000, 'Temporary loopback server did not close.');
  }
  assert.equal(passed, 6);
  assert.equal(server.listening, false);
  console.log('ALL 6 INTERRUPTED_MULTIPART_CHARACTERIZATION_CHECKS_PASSED');
  console.log(`Case=${name}`);
  console.log('TemporaryLoopbackServerClosed=true');
  console.log('HeldAdmissionIsNotSuccessfulCleanup=true');
  console.log('NO LIVE BACKEND, DATABASE, JOURNAL OR EVIDENCE FILE OPERATIONS REQUESTED. UPLOADS REMAIN DISABLED.');
}
void main().catch((error: unknown) => {
  console.error('FAIL: interrupted multipart characterization did not complete.');
  if (error instanceof Error) console.error(error.message);
  process.exitCode = 1;
});
