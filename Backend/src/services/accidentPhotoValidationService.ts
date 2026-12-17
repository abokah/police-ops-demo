// NEW: Backend/src/services/accidentPhotoValidationService.ts
// PHOTO FOUNDATION ONLY: no routes, database writes or filesystem writes.
// Requires installed sharp. Compile, then test with synthetic buffers only.
// Proposed first-stage policy: JPEG/PNG, <=8 MiB, <=20 million pixels,
// <=10,000 pixels per side, one non-animated image. HEIC/SVG/PDF are not accepted.
// We preserve the exact RECEIVED bytes, not a guarantee of camera-original media.
// Metadata inspection is followed by pixel decoding; metadata alone is insufficient.
// PNG chunk framing/CRC and animation controls are checked separately: Sharp's
// documented metadata.pages is not sufficient to identify animated PNG.
// Original bytes may retain EXIF/location/private metadata. Never publish them
// through express.static or a public directory. Preview derivatives are separate work.
// SHA-256 checks byte integrity; it does NOT establish authenticity or chain of custody.
// This is NOT malware scanning, a forensic evidence archive or a hard CPU/memory sandbox.
// Future router: authenticate/current incident access BEFORE accepting file bytes;
// acquire a slot BEFORE multipart parsing; bound file/field/part/header counts;
// release on error/abort/completion. Do not mount Multer globally.
// Future API must recheck access/locks and reviewed parent version transactionally,
// authorize BEFORE replay, and commit upload metadata/history/replay consistently.
// Private durable storage/crash reconciliation and migration 015 are NOT implemented.
// Never log upload contents, original filenames, EXIF or native decoder diagnostics.

import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const ACCIDENT_PHOTO_MAX_BYTES = 8 * 1024 * 1024;
export const ACCIDENT_PHOTO_MAX_PIXELS = 20_000_000;
export const ACCIDENT_PHOTO_MAX_SIDE = 10_000;
const MAX_PNG_CHUNKS = 2048;
const MAX_PROCESSING_SLOTS = 1;

export type AccidentPhotoFailureCode =
  | 'EMPTY_IMAGE' | 'IMAGE_TOO_LARGE' | 'UNSUPPORTED_IMAGE'
  | 'INVALID_IMAGE' | 'ANIMATED_IMAGE' | 'IMAGE_DIMENSIONS'
  | 'VALIDATION_BUSY' | 'INVALID_VALIDATION_STATE' | 'IMAGE_INTEGRITY';

export class AccidentPhotoValidationFailure extends Error {
  constructor(
    public readonly code: AccidentPhotoFailureCode,
    public readonly httpStatus: number,
    message: string
  ) {
    super(message);
    this.name = 'AccidentPhotoValidationFailure';
  }
}

export interface ValidatedAccidentPhoto {
  // Buffer is mutable in JS: verifyPreservedAccidentPhoto MUST be called immediately
  // before future private storage. Do not modify bytes or use decoded pixels as originals.
  readonly bytes: Buffer;
  readonly byteLength: number;
  readonly sha256Hex: string;
  readonly mimeType: 'image/jpeg' | 'image/png';
  readonly extension: 'jpg' | 'png';
  readonly width: number;
  readonly height: number;
}

export interface AccidentPhotoProcessingSlot {
  validate(input: Buffer): Promise<ValidatedAccidentPhoto>;
  // One bounded stored-file revalidation after first validation, under the SAME admission.
  validateStored(input: Buffer): Promise<ValidatedAccidentPhoto>;
  release(): void;
}

function reject(code: AccidentPhotoFailureCode, status: number, message: string): never {
  throw new AccidentPhotoValidationFailure(code, status, message);
}
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let bit = 0; bit < 8; bit += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(bytes: Buffer, start: number, end: number): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function dimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
    && value > 0 && value <= ACCIDENT_PHOTO_MAX_SIDE;
}
function checkDimensions(width: unknown, height: unknown): asserts width is number {
  if (!dimension(width) || !dimension(height) || width * height > ACCIDENT_PHOTO_MAX_PIXELS) {
    reject('IMAGE_DIMENSIONS', 413,
      'Photo dimensions exceed the prototype limit: 10000 per side and 20 million pixels.');
  }
}

// Strict container checks, NOT a replacement for image decoding or malware scanning.
function checkPngContainer(bytes: Buffer): { width: number; height: number } {
  let offset = pngSignature.length;
  let chunks = 0;
  let header: { width: number; height: number } | null = null;
  let palette = false;
  let dataSeen = false;
  let dataEnded = false;
  let finished = false;
  while (offset < bytes.length) {
    chunks += 1;
    if (chunks > MAX_PNG_CHUNKS || bytes.length - offset < 12) {
      reject('INVALID_IMAGE', 422, 'PNG structure is invalid or exceeds the chunk limit.');
    }
    const length = bytes.readUInt32BE(offset);
    if (length > bytes.length - offset - 12) {
      reject('INVALID_IMAGE', 422, 'PNG is incomplete or has invalid chunk lengths.');
    }
    const typeStart = offset + 4;
    const dataStart = offset + 8;
    const crcStart = dataStart + length;
    const end = crcStart + 4;
    const typeBytes = bytes.subarray(typeStart, dataStart);
    if (Array.from(typeBytes).some(b => !((b >= 65 && b <= 90) || (b >= 97 && b <= 122)))
      || (typeBytes[2] & 0x20) !== 0) {
      reject('INVALID_IMAGE', 422, 'PNG contains invalid chunk types.');
    }
    const type = typeBytes.toString('ascii');
    if (crc32(bytes, typeStart, crcStart) !== bytes.readUInt32BE(crcStart)) {
      reject('INVALID_IMAGE', 422, 'PNG integrity checks failed.');
    }
    if (['acTL', 'fcTL', 'fdAT'].includes(type)) {
      reject('ANIMATED_IMAGE', 415, 'Animated photos are not accepted in this first stage.');
    }
    if (chunks === 1 && type !== 'IHDR') {
      reject('INVALID_IMAGE', 422, 'PNG must start with its image header.');
    }
    if (type === 'IHDR') {
      if (header || chunks !== 1 || length !== 13) {
        reject('INVALID_IMAGE', 422, 'PNG has an invalid image header.');
      }
      const width = bytes.readUInt32BE(dataStart);
      const height = bytes.readUInt32BE(dataStart + 4);
      checkDimensions(width, height);
      header = { width, height };
    } else if (type === 'PLTE') {
      if (palette || dataSeen || length === 0 || length > 768 || length % 3 !== 0) {
        reject('INVALID_IMAGE', 422, 'PNG has an invalid palette.');
      }
      palette = true;
    } else if (type === 'IDAT') {
      if (dataEnded) reject('INVALID_IMAGE', 422, 'PNG image-data chunks must be consecutive.');
      dataSeen = true;
    } else {
      if (dataSeen) dataEnded = true;
      if (type === 'IEND') {
        if (length !== 0 || !dataSeen || end !== bytes.length) {
          reject('INVALID_IMAGE', 422, 'PNG has missing image data or unexpected trailing bytes.');
        }
        finished = true;
      } else if ((typeBytes[0] & 0x20) === 0) {
        reject('UNSUPPORTED_IMAGE', 415, 'PNG contains an unsupported critical chunk.');
      }
    }
    offset = end;
    if (finished) break;
  }
  if (!header || !dataSeen || !finished || offset !== bytes.length) {
    reject('INVALID_IMAGE', 422, 'PNG is incomplete.');
  }
  return header;
}

async function validateBytes(input: Buffer): Promise<ValidatedAccidentPhoto> {
  if (!Buffer.isBuffer(input) || input.length === 0) {
    reject('EMPTY_IMAGE', 400, 'Supply one non-empty JPEG or PNG photo.');
  }
  if (input.length > ACCIDENT_PHOTO_MAX_BYTES) {
    reject('IMAGE_TOO_LARGE', 413, 'Photo exceeds the 8 MiB prototype upload limit.');
  }
  // Isolate against caller mutation while awaiting native decoding. No file is written.
  const original = Buffer.from(input);
  const png = original.length >= 8 && original.subarray(0, 8).equals(pngSignature);
  const jpeg = original.length >= 4 && original[0] === 0xff
    && original[1] === 0xd8 && original[2] === 0xff;
  if (!png && !jpeg) {
    reject('UNSUPPORTED_IMAGE', 415, 'Only JPEG and PNG photos are accepted; renaming a file does not convert it.');
  }
  const pngHeader = png ? checkPngContainer(original) : null;
  if (jpeg && (original[original.length - 2] !== 0xff || original[original.length - 1] !== 0xd9)) {
    reject('INVALID_IMAGE', 422, 'JPEG is incomplete or has unsupported trailing bytes.');
  }
  const options = { failOn: 'warning' as const, limitInputPixels: ACCIDENT_PHOTO_MAX_PIXELS };
  try {
    const metadata = await sharp(original, options).metadata();
    if (metadata.format !== (png ? 'png' : 'jpeg')) {
      reject('UNSUPPORTED_IMAGE', 415, 'The decoded format does not match the supported photo container.');
    }
    const width = metadata.width, height = metadata.height;
    checkDimensions(width, height);
    // Explicit second guard also gives TypeScript a definite height type.
    if (!dimension(height)) reject('IMAGE_DIMENSIONS', 413, 'Invalid photo height.');
    if (pngHeader && (pngHeader.width !== width || pngHeader.height !== height)) {
      reject('INVALID_IMAGE', 422, 'PNG header and decoder dimensions disagree.');
    }
    if ((metadata.pages ?? 1) !== 1
      || (metadata.pageHeight !== undefined && metadata.pageHeight !== height)) {
      reject('ANIMATED_IMAGE', 415, 'Multi-page photos are not accepted in this first stage.');
    }
    if (!Number.isInteger(metadata.channels) || !metadata.channels
      || metadata.channels < 1 || metadata.channels > 4) {
      reject('INVALID_IMAGE', 422, 'Photo channels are unavailable or unsupported.');
    }
    // Await a full pixel decode, not just metadata(). Do not auto-orient, resize,
    // rewrite EXIF or re-encode the received original. Raw pixels are discarded.
    const decoded = await sharp(original, options).raw().toBuffer({ resolveWithObject: true });
    try {
      if (decoded.info.width !== width || decoded.info.height !== height
        || !Number.isInteger(decoded.info.channels) || decoded.info.channels < 1 || decoded.info.channels > 4
        || decoded.data.length !== width * height * decoded.info.channels) {
        reject('INVALID_IMAGE', 422, 'Decoded photo dimensions or pixel length are inconsistent.');
      }
    } finally {
      decoded.data.fill(0);
    }
    return Object.freeze({
      bytes: original, byteLength: original.length,
      sha256Hex: createHash('sha256').update(original).digest('hex'),
      mimeType: png ? 'image/png' as const : 'image/jpeg' as const,
      extension: png ? 'png' as const : 'jpg' as const,
      width, height
    });
  } catch (error: unknown) {
    if (error instanceof AccidentPhotoValidationFailure) throw error;
    // Do not propagate raw decoder details or embedded metadata to HTTP clients.
    reject('INVALID_IMAGE', 422, 'Photo could not be fully decoded safely; supply a valid single JPEG or PNG.');
  }
}

let occupiedSlots = 0;
export function acquireAccidentPhotoProcessingSlot(): AccidentPhotoProcessingSlot {
  if (occupiedSlots >= MAX_PROCESSING_SLOTS) {
    reject('VALIDATION_BUSY', 503, 'Photo processing is busy. Keep the same original upload reference; do not automatically retry.');
  }
  occupiedSlots += 1;
  let released = false, releaseRequested = false, validating = false, consumed = false, storedConsumed = false;
  const releaseNow = () => {
    if (!released) { released = true; occupiedSlots -= 1; }
  };
  return {
    async validate(input: Buffer): Promise<ValidatedAccidentPhoto> {
      if (released || releaseRequested || consumed) {
        reject('INVALID_VALIDATION_STATE', 500, 'Photo validation slot is no longer available.');
      }
      consumed = true; validating = true;
      try { return await validateBytes(input); }
      finally { validating = false; if (releaseRequested) releaseNow(); }
    },
    async validateStored(input: Buffer): Promise<ValidatedAccidentPhoto> {
      if (released || releaseRequested || !consumed || validating || storedConsumed) {
        reject('INVALID_VALIDATION_STATE', 500, 'Stored photo validation slot is unavailable.');
      }
      storedConsumed = true; validating = true;
      try { return await validateBytes(input); }
      finally { validating = false; if (releaseRequested) releaseNow(); }
    },
    release(): void {
      releaseRequested = true;
      // An aborted HTTP request must not free admission while native decoding
      // is still running. Caller finally/abort hooks may safely call release twice.
      if (!validating) releaseNow();
    }
  };
}

// Convenience for isolated synthetic tests. Future HTTP routes should acquire a
// slot BEFORE Multer, not wait until file bytes are already buffered in memory.
export async function validateAccidentPhoto(input: Buffer): Promise<ValidatedAccidentPhoto> {
  const slot = acquireAccidentPhotoProcessingSlot();
  try { return await slot.validate(input); }
  finally { slot.release(); }
}

export function verifyPreservedAccidentPhoto(photo: ValidatedAccidentPhoto): void {
  if (!Buffer.isBuffer(photo.bytes) || photo.bytes.length !== photo.byteLength
    || photo.byteLength < 1 || photo.byteLength > ACCIDENT_PHOTO_MAX_BYTES
    || !/^[0-9a-f]{64}$/.test(photo.sha256Hex)
    || createHash('sha256').update(photo.bytes).digest('hex') !== photo.sha256Hex) {
    reject('IMAGE_INTEGRITY', 500, 'Preserved photo bytes changed; do not store this upload.');
  }
}
