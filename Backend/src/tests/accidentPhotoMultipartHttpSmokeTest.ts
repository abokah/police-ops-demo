// NEW: Backend/src/tests/accidentPhotoMultipartHttpSmokeTest.ts
// ISOLATED LOOPBACK TRANSPORT TEST ONLY. No live app, DB, journals or private files.
// Generated 4x4 PNG/JPEG and synthetic text exist in memory only. No real tokens.
// Synthetic gate tests callback ordering, NOT officer authentication/SQL access.
// Does NOT test timeouts, aborted bodies, chunked total-body limits, multipart
// header edge cases, slow clients, native decode cancellation or crash recovery.
// Compile first. Run with --run-no-write-multipart-http-check. Stop on any failure.

import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';
import type { Request, Response } from 'express';
import express from 'express';
import sharp from 'sharp';
import { z } from 'zod';
import { withAccidentPhotoMultipart, AccidentPhotoMultipartFailure } from '../services/accidentPhotoMultipartService';
import { AccidentPhotoUploadRequestFailure } from '../services/accidentPhotoUploadRequestService';
import { ACCIDENT_PHOTO_MAX_BYTES, AccidentPhotoValidationFailure,
  acquireAccidentPhotoProcessingSlot } from '../services/accidentPhotoValidationService';

const boundary = 'PoliceSyntheticMultipartBoundary2026';
const contentType = `multipart/form-data; boundary=${boundary}`;
const successSchema = z.object({ mimeType: z.enum(['image/png', 'image/jpeg']),
  byteLength: z.number().int(), width: z.number().int(), height: z.number().int(),
  sha256Hex: z.string(), expectedVersion: z.number().int(), caption: z.string().nullable()
}).strict();
interface Part { name: string; text?: string; bytes?: Buffer; mime?: string; }
interface Reply { status: number; payload: unknown; }
class SyntheticGateFailure extends Error {}
function textParts(): Part[] {
  return [
    { name: 'submissionId', text: '11111111-1111-4111-8111-111111111111' },
    { name: 'expectedVersion', text: '1' },
    { name: 'changeReason', text: 'Synthetic multipart transport check' },
    { name: 'caption', text: 'Generated image; no operational evidence' }
  ];
}
function filePart(bytes: Buffer, mime = 'image/png', name = 'photo'): Part {
  return { name, bytes, mime };
}
function multipart(parts: Part[]): Buffer {
  const chunks: Buffer[] = [];
  for (const part of parts) {
    let header = `--${boundary}\r\nContent-Disposition: form-data; name="${part.name}"`;
    if (part.bytes !== undefined) header += '; filename="synthetic-image"';
    header += '\r\n';
    if (part.bytes !== undefined) header += `Content-Type: ${part.mime}\r\n`;
    header += '\r\n';
    chunks.push(Buffer.from(header, 'utf8'));
    chunks.push(part.bytes ?? Buffer.from(part.text ?? '', 'utf8'));
    chunks.push(Buffer.from('\r\n'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return Buffer.concat(chunks);
}

async function main(): Promise<void> {
  if (process.argv.length !== 3 || process.argv[2] !== '--run-no-write-multipart-http-check') {
    throw new Error('Use --run-no-write-multipart-http-check for this isolated test.');
  }
  const png = await sharp({ create: { width: 4, height: 4, channels: 3,
    background: { r: 20, g: 60, b: 100 } } }).png().toBuffer();
  const jpeg = await sharp({ create: { width: 4, height: 4, channels: 3,
    background: { r: 20, g: 60, b: 100 } } }).jpeg().toBuffer();
  let consumed = 0;
  let gateCalls = 0;
  const app = express(); // Deliberately no global body parsers or live app imports.
  app.all('/synthetic-photo', (req: Request, res: Response) => {
    void (async () => {
      try {
        const summary = await withAccidentPhotoMultipart(req, res, async () => {
          gateCalls += 1;
          // The gate executes before Multer establishes fields or a file buffer.
          assert.equal(req.file, undefined);
          assert.equal(req.body, undefined);
          if (req.headers['x-synthetic-gate'] !== 'allow') throw new SyntheticGateFailure();
        }, async input => {
          consumed += 1;
          return { mimeType: input.photo.mimeType, byteLength: input.photo.byteLength,
            width: input.photo.width, height: input.photo.height, sha256Hex: input.photo.sha256Hex,
            expectedVersion: input.request.expectedVersion, caption: input.request.caption };
        });
        res.setHeader('Cache-Control', 'no-store');
        res.json(summary);
      } catch (error: unknown) {
        let status = 500;
        let code = 'UNEXPECTED_SYNTHETIC_TEST_FAILURE';
        if (error instanceof SyntheticGateFailure) { status = 401; code = 'SYNTHETIC_GATE_DENIED'; }
        else if (error instanceof AccidentPhotoMultipartFailure
          || error instanceof AccidentPhotoUploadRequestFailure
          || error instanceof AccidentPhotoValidationFailure) {
          status = error.httpStatus; code = error.code;
        }
        if (!res.destroyed && !res.headersSent) res.status(status).json({ code });
      }
    })();
  });
  const server = createServer(app);
  let passed = 0;
  async function check(label: string, run: () => Promise<void>): Promise<void> {
    await run(); passed += 1; console.log(`PASS ${passed}: ${label}`);
  }
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.removeListener('error', reject); resolve(); });
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const port = address.port;
  async function send(body: Buffer, options: { method?: string; type?: string; gate?: string } = {}): Promise<Reply> {
    return await new Promise<Reply>((resolve, reject) => {
      const req = httpRequest({ hostname: '127.0.0.1', port, path: '/synthetic-photo',
        method: options.method ?? 'POST', agent: false,
        headers: { 'Content-Type': options.type ?? contentType, 'Content-Length': String(body.length),
          'X-Synthetic-Gate': options.gate ?? 'allow' }
      }, res => {
        const chunks: Buffer[] = [];
        let length = 0;
        res.on('data', (chunk: Buffer) => {
          length += chunk.length;
          if (length > 8192) { req.destroy(new Error('Unexpected oversized synthetic response.')); return; }
          chunks.push(chunk);
        });
        res.on('error', reject);
        res.on('end', () => {
          try {
            const payload: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            resolve({ status: res.statusCode ?? 0, payload });
          } catch { reject(new Error('Synthetic response was not valid JSON.')); }
        });
      });
      req.on('error', reject);
      req.setTimeout(10_000, () => req.destroy(new Error('Synthetic HTTP check timed out.')));
      req.end(body);
    });
  }
  async function refused(body: Buffer, statuses: number[], options: { method?: string; type?: string; gate?: string } = {}): Promise<void> {
    const before = consumed;
    const reply = await send(body, options);
    assert.ok(statuses.includes(reply.status), `Expected status ${statuses.join('/')} but received ${reply.status}`);
    assert.equal(consumed, before, 'Refused request reached consume callback');
    const error = z.object({ code: z.string().min(1) }).strict().parse(reply.payload);
    assert.notEqual(error.code, 'UNEXPECTED_SYNTHETIC_TEST_FAILURE');
    // Probe admission after each ordinary refusal, without image decoding.
    const probe = acquireAccidentPhotoProcessingSlot(); probe.release();
  }
  async function accepted(bytes: Buffer, mime: 'image/png' | 'image/jpeg', first = false): Promise<void> {
    const parts = first ? [filePart(bytes, mime), ...textParts()] : [...textParts(), filePart(bytes, mime)];
    const before = consumed;
    const reply = await send(multipart(parts));
    assert.equal(reply.status, 200);
    const value = successSchema.parse(reply.payload);
    assert.equal(value.mimeType, mime);
    assert.equal(value.byteLength, bytes.length);
    assert.equal(value.width, 4); assert.equal(value.height, 4);
    assert.equal(value.sha256Hex, createHash('sha256').update(bytes).digest('hex'));
    assert.equal(value.expectedVersion, 1);
    assert.equal(consumed, before + 1);
    const probe = acquireAccidentPhotoProcessingSlot(); probe.release();
  }
  console.log('MULTIPART HTTP: isolated loopback; generated in-memory images; synthetic gate only.');
  try {
    await check('temporary server binds only loopback, separate from the live backend', async () => {
      assert.equal(address.address, '127.0.0.1'); assert.notEqual(port, 4000);
    });
    await check('four text fields and PNG decode preserve received bytes/hash', async () => accepted(png, 'image/png'));
    await check('JPEG decode preserves received bytes/hash', async () => accepted(jpeg, 'image/jpeg'));
    await check('file-before-fields order accepted without early consume', async () => accepted(png, 'image/png', true));
    await check('synthetic gate refusal occurs before parsing/consume', async () => {
      await refused(multipart([...textParts(), filePart(png)]), [401], { gate: 'deny' });
    });
    await check('non-multipart content refused', async () => {
      await refused(Buffer.from('{}'), [415], { type: 'application/json' });
    });
    await check('non-POST method refused', async () => {
      await refused(multipart([...textParts(), filePart(png)]), [405], { method: 'PUT' });
    });
    await check('missing photo refused', async () => { await refused(multipart(textParts()), [400]); });
    await check('unexpected file field refused', async () => {
      await refused(multipart([...textParts(), filePart(png, 'image/png', 'other')]), [400]);
    });
    await check('second file refused', async () => {
      await refused(multipart([...textParts(), filePart(png), filePart(png)]), [400, 413]);
    });
    await check('duplicate fifth text field refused', async () => {
      await refused(multipart([...textParts(), { name: 'caption', text: 'duplicate' }, filePart(png)]), [413]);
    });
    await check('unknown replacement field refused by strict request schema', async () => {
      const parts = textParts(); parts[3] = { name: 'officerId', text: 'untrusted' };
      await refused(multipart([...parts, filePart(png)]), [400]);
    });
    await check('noncanonical reviewed version refused', async () => {
      const parts = textParts(); parts[1] = { name: 'expectedVersion', text: '01' };
      await refused(multipart([...parts, filePart(png)]), [400]);
    });
    await check('oversized multipart text field refused', async () => {
      const parts = textParts(); parts[3] = { name: 'caption', text: 'x'.repeat(8193) };
      await refused(multipart([...parts, filePart(png)]), [413]);
    });
    await check('claimed JPEG containing a valid PNG refused after validation', async () => {
      await refused(multipart([...textParts(), filePart(png, 'image/jpeg')]), [415]);
    });
    await check('file larger than 8 MiB refused without consuming', async () => {
      const large = Buffer.alloc(ACCIDENT_PHOTO_MAX_BYTES + 1, 0);
      await refused(multipart([...textParts(), filePart(large)]), [413]);
    });
    await check('busy shared processing admission refuses parsing/consume', async () => {
      const held = acquireAccidentPhotoProcessingSlot();
      const before = consumed;
      try {
        const reply = await send(multipart([...textParts(), filePart(png)]));
        assert.equal(reply.status, 503);
        assert.deepEqual(reply.payload, { code: 'VALIDATION_BUSY' });
        assert.equal(consumed, before);
      } finally { held.release(); }
    });
    await check('fresh valid request succeeds after ordinary refusals and busy release', async () => {
      await accepted(png, 'image/png');
      assert.equal(consumed, 4);
      // Check 1 verifies the server only; checks 2 through 18 issue 17 requests.
      assert.equal(gateCalls, 17);
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
  assert.equal(passed, 18);
  assert.equal(server.listening, false);
  console.log('ALL 18 NO_WRITE_MULTIPART_HTTP_CHECKS_PASSED');
  console.log('TemporaryLoopbackServerClosed=true');
  console.log('RealAuthenticationSQLAuthorizationAbortTimeoutChunkedTotalLimitHeaderEdgesStorageReplayRecovery=NOT_TESTED');
  console.log('NO LIVE ROUTE, DATABASE OR EVIDENCE FILE OPERATIONS REQUESTED. UPLOADS REMAIN DISABLED.');
}
void main().catch((error: unknown) => {
  console.error('FAIL: isolated multipart HTTP checks did not pass.');
  if (error instanceof Error) console.error(error.message);
  process.exitCode = 1;
});
