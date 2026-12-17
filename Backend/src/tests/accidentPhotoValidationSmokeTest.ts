// NEW: Backend/src/tests/accidentPhotoValidationSmokeTest.ts
// Standalone SYNTHETIC, MEMORY-ONLY runtime tests. Never import into app/routes.
// No HTTP, files, database, .env, real photos, GPS or credentials.
// Run from Backend: node -r ts-node/register src/tests/accidentPhotoValidationSmokeTest.ts
// Require final ALL 20...PASSED line; partial PASS output is not a complete run.
// Oversized headers test policy rejection, not actual large-image decoding.
// APNG case checks a control chunk, not a full animated fixture.
// Admission checks are helper-level only, not HTTP concurrency/load tests.
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import sharp from 'sharp';
import {
  ACCIDENT_PHOTO_MAX_BYTES, ACCIDENT_PHOTO_MAX_PIXELS, ACCIDENT_PHOTO_MAX_SIDE,
  AccidentPhotoValidationFailure, acquireAccidentPhotoProcessingSlot,
  validateAccidentPhoto, verifyPreservedAccidentPhoto
} from '../services/accidentPhotoValidationService';
import type { AccidentPhotoFailureCode } from '../services/accidentPhotoValidationService';

let passed = 0;
function check(ok: boolean, message: string): void { if (!ok) throw new Error(message); }
function pass(label: string): void { console.log(`PASS ${++passed}: ${label}`); }
async function rejected(label: string, code: AccidentPhotoFailureCode, status: number,
  work: () => unknown | Promise<unknown>): Promise<void> {
  let caught: unknown;
  try { await work(); } catch (e: unknown) { caught = e; }
  check(caught instanceof AccidentPhotoValidationFailure, `${label}: controlled rejection missing.`);
  const e = caught as AccidentPhotoValidationFailure;
  check(e.code === code && e.httpStatus === status,
    `${label}: expected ${code}/${status}; received ${e.code}/${e.httpStatus}.`);
  pass(`${label} (${code}/${status})`);
}
// Independent slow bitwise CRC; production uses its own table-based implementation.
function crc(bytes: Buffer): number {
  let c = 0xffffffff;
  for (const b of bytes) {
    c ^= b;
    for (let bit = 0; bit < 8; bit += 1) c = (c & 1) ? ((c >>> 1) ^ 0xedb88320) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const n = Buffer.alloc(4), checksum = Buffer.alloc(4);
  n.writeUInt32BE(data.length); checksum.writeUInt32BE(crc(body));
  return Buffer.concat([n, body, checksum]);
}
interface Chunk { type: string; data: Buffer; start: number; end: number; }
function chunks(png: Buffer): Chunk[] {
  const result: Chunk[] = []; let start = 8;
  while (start < png.length) {
    check(png.length - start >= 12, 'Generated PNG framing incomplete.');
    const end = start + png.readUInt32BE(start) + 12;
    check(end <= png.length, 'Generated PNG length invalid.');
    result.push({ type: png.toString('ascii', start + 4, start + 8),
      data: png.subarray(start + 8, end - 4), start, end }); start = end;
  }
  return result;
}
function dimensions(png: Buffer, width: number, height: number): Buffer {
  const h = chunks(png)[0]; check(h.type === 'IHDR' && h.data.length === 13, 'IHDR missing.');
  const d = Buffer.from(h.data); d.writeUInt32BE(width, 0); d.writeUInt32BE(height, 4);
  return Buffer.concat([png.subarray(0, 8), chunk('IHDR', d), png.subarray(h.end)]);
}
async function main(): Promise<void> {
  console.log('SYNTHETIC PHOTO VALIDATION: memory-only; no uploads/files/database access.');
  const input = { create: { width: 2, height: 2, channels: 3 as const, background: '#336699' } };
  const png = await sharp(input).png().toBuffer(), jpeg = await sharp(input).jpeg().toBuffer();
  const pngBefore = Buffer.from(png), jpegBefore = Buffer.from(jpeg);
  const p = await validateAccidentPhoto(png);
  check(p.mimeType === 'image/png' && p.extension === 'png' && p.width === 2 && p.height === 2
    && p.byteLength === png.length && p.bytes !== png && p.bytes.equals(pngBefore)
    && png.equals(pngBefore) && p.sha256Hex === createHash('sha256').update(pngBefore).digest('hex'),
    'PNG descriptor/original-byte/hash mismatch.');
  verifyPreservedAccidentPhoto(p); pass('generated PNG accepted; dimensions, byte copy and SHA-256 verified');
  const j = await validateAccidentPhoto(jpeg);
  check(j.mimeType === 'image/jpeg' && j.extension === 'jpg' && j.width === 2 && j.height === 2
    && j.byteLength === jpeg.length && j.bytes !== jpeg && j.bytes.equals(jpegBefore)
    && jpeg.equals(jpegBefore) && j.sha256Hex === createHash('sha256').update(jpegBefore).digest('hex'),
    'JPEG descriptor/original-byte/hash mismatch.');
  verifyPreservedAccidentPhoto(j); pass('generated JPEG accepted; dimensions, byte copy and SHA-256 verified');
  await rejected('empty bytes', 'EMPTY_IMAGE', 400, () => validateAccidentPhoto(Buffer.alloc(0)));
  await rejected('oversized bytes', 'IMAGE_TOO_LARGE', 413,
    () => validateAccidentPhoto(Buffer.alloc(ACCIDENT_PHOTO_MAX_BYTES + 1)));
  await rejected('SVG bytes regardless of filename/MIME', 'UNSUPPORTED_IMAGE', 415,
    () => validateAccidentPhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')));
  await rejected('truncated PNG', 'INVALID_IMAGE', 422, () => validateAccidentPhoto(png.subarray(0, png.length - 1)));
  const badCrc = Buffer.from(png); badCrc[29] ^= 1;
  await rejected('PNG checksum corruption', 'INVALID_IMAGE', 422, () => validateAccidentPhoto(badCrc));
  await rejected('PNG trailing bytes', 'INVALID_IMAGE', 422,
    () => validateAccidentPhoto(Buffer.concat([png, Buffer.from('SYNTHETIC TRAILING DATA')])));
  const list = chunks(png), h = list[0], animation = Buffer.alloc(8); animation.writeUInt32BE(2, 0);
  const apng = Buffer.concat([png.subarray(0, h.end), chunk('acTL', animation), png.subarray(h.end)]);
  await rejected('correctly framed APNG control', 'ANIMATED_IMAGE', 415, () => validateAccidentPhoto(apng));
  // Valid framing, CRC and zlib stream; insufficient pixel scanlines for 2x2 RGB.
  const badPixels = Buffer.concat([png.subarray(0, 8),
    ...list.filter(c => c.type !== 'IDAT' && c.type !== 'IEND').map(c => png.subarray(c.start, c.end)),
    chunk('IDAT', deflateSync(Buffer.from([0]))), chunk('IEND', Buffer.alloc(0))]);
  await rejected('incomplete pixel data with valid PNG framing', 'INVALID_IMAGE', 422,
    () => validateAccidentPhoto(badPixels));
  await rejected('oversized PNG side header', 'IMAGE_DIMENSIONS', 413,
    () => validateAccidentPhoto(dimensions(png, ACCIDENT_PHOTO_MAX_SIDE + 1, 2)));
  check(5000 * 5000 > ACCIDENT_PHOTO_MAX_PIXELS, 'Pixel-area fixture does not exceed limit.');
  await rejected('oversized PNG pixel-area header', 'IMAGE_DIMENSIONS', 413,
    () => validateAccidentPhoto(dimensions(png, 5000, 5000)));
  await rejected('JPEG missing end marker', 'INVALID_IMAGE', 422,
    () => validateAccidentPhoto(jpeg.subarray(0, jpeg.length - 2)));
  p.bytes[0] ^= 1;
  await rejected('mutated preserved bytes', 'IMAGE_INTEGRITY', 500, () => verifyPreservedAccidentPhoto(p));
  check(png.equals(pngBefore), 'Mutating the isolated copy also changed caller input.');
  const reserved = acquireAccidentPhotoProcessingSlot();
  try { await rejected('second admission while reserved', 'VALIDATION_BUSY', 503,
    () => { const unexpected = acquireAccidentPhotoProcessingSlot(); unexpected.release(); }); }
  finally { reserved.release(); reserved.release(); }
  const available = acquireAccidentPhotoProcessingSlot(); available.release();
  pass('admission reusable after idempotent double release');
  const inFlight = acquireAccidentPhotoProcessingSlot(), decoding = inFlight.validate(png); inFlight.release();
  try {
    await rejected('in-flight release does not free admission early', 'VALIDATION_BUSY', 503,
      () => { const unexpected = acquireAccidentPhotoProcessingSlot(); unexpected.release(); });
    verifyPreservedAccidentPhoto(await decoding);
    const next = acquireAccidentPhotoProcessingSlot(); next.release();
    pass('admission reusable after native decoding finishes');
  } finally { await decoding.catch(() => undefined); inFlight.release(); }
  const single = acquireAccidentPhotoProcessingSlot();
  try { await single.validate(jpeg);
    await rejected('one validation per slot', 'INVALID_VALIDATION_STATE', 500, () => single.validate(jpeg)); }
  finally { single.release(); }
  await rejected('released slot cannot validate', 'INVALID_VALIDATION_STATE', 500, () => single.validate(jpeg));
  check(passed === 20, `Expected 20 completed checks; observed ${passed}.`);
  console.log('ALL 20 SYNTHETIC PHOTO VALIDATION CHECKS PASSED');
  console.log('NO UPLOAD ROUTES, FILES OR DATABASE RECORDS WERE CREATED BY THIS SCRIPT.');
}
void main().catch((e: unknown) => {
  console.error('FAIL: test stopped; partial PASS output is not a complete run.');
  console.error(e instanceof AccidentPhotoValidationFailure ? `${e.code}/${e.httpStatus}`
    : e instanceof Error ? e.message : 'Unexpected synthetic test failure.');
  process.exitCode = 1;
});
