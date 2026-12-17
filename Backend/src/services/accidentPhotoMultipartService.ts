// NEW: Backend/src/services/accidentPhotoMultipartService.ts
// UNMOUNTED prototype transport foundation. Import does not register a route.
// No database, private-file writes or journal operations are implemented here.
// Future router must use real officer authentication and CURRENT incident access
// in authorizeCurrentAccess. SQL access/locks/version must be rechecked later.
// Admission precedes Multer/body buffering. Memory storage only, never disk.
// consume runs only after bounded parsing, field checks and full image validation.
// Do NOT return/retain image buffers outside consume's awaited lifetime.
// Test isolated loopback requests, limits, aborts and slot cleanup BEFORE mounting.
// A parser that never calls back after destruction retains admission fail-closed;
// no timeout force-release while buffering may still be in progress. Restart is
// an operator decision, NOT automatic recovery. Native decode is not cancellable.
// This is not production resource isolation or a complete recovery/upload API.

import type { Request, Response } from 'express';
import multer from 'multer';
import {
  ACCIDENT_PHOTO_MAX_BYTES, acquireAccidentPhotoProcessingSlot,
  ValidatedAccidentPhoto
} from './accidentPhotoValidationService';
import {
  AccidentPhotoUploadRequest, parseAccidentPhotoUploadRequest
} from './accidentPhotoUploadRequestService';

export const ACCIDENT_PHOTO_MULTIPART_MAX_BYTES = ACCIDENT_PHOTO_MAX_BYTES + 64 * 1024;
export const ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS = 30_000;
export class AccidentPhotoMultipartFailure extends Error {
  constructor(public readonly code: string, public readonly httpStatus: number) {
    super('Photo request could not be accepted. Keep the original request reference; do not automatically retry.');
    this.name = 'AccidentPhotoMultipartFailure';
  }
}
export interface AccidentPhotoMultipartInput {
  readonly request: AccidentPhotoUploadRequest;
  readonly photo: ValidatedAccidentPhoto;
  // Trusted server-only callback; valid only inside the awaited consume scope.
  readonly validateStoredPhoto: (bytes: Buffer) => Promise<ValidatedAccidentPhoto>;
}
function failure(code: string, status: number): AccidentPhotoMultipartFailure {
  return new AccidentPhotoMultipartFailure(code, status);
}
function mapParserError(error: unknown): AccidentPhotoMultipartFailure {
  if (error instanceof AccidentPhotoMultipartFailure) return error;
  if (error instanceof multer.MulterError) {
    const sizeCodes = new Set(['LIMIT_FILE_SIZE', 'LIMIT_FIELD_VALUE',
      'LIMIT_FIELD_KEY', 'LIMIT_PART_COUNT', 'LIMIT_FILE_COUNT', 'LIMIT_FIELD_COUNT']);
    return failure('PHOTO_MULTIPART_LIMIT', sizeCodes.has(error.code) ? 413 : 400);
  }
  // Never propagate filenames, multipart headers, content or native diagnostics.
  return failure('INVALID_PHOTO_MULTIPART', 400);
}

// No parsing starts here: create one parser per admitted request below.
function newParser() {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: ACCIDENT_PHOTO_MAX_BYTES, files: 1, fields: 4,
      // Busboy can signal its limit at the terminal part. Allow six at parser
      // level; files/fields/strict field schema still accept only five total.
      parts: 6, fieldNameSize: 32, fieldSize: 8192, headerPairs: 32
    },
    fileFilter: (_req, file, callback) => {
      if (file.fieldname !== 'photo') {
        callback(failure('UNEXPECTED_PHOTO_FILE', 400)); return;
      }
      // This is only an early claimed-type filter. Actual bytes must fully decode.
      if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
        callback(failure('UNSUPPORTED_PHOTO_CONTENT_TYPE', 415)); return;
      }
      callback(null, true);
    }
  }).single('photo');
}

export async function withAccidentPhotoMultipart<T>(
  req: Request,
  res: Response,
  authorizeCurrentAccess: () => Promise<void>,
  consume: (input: AccidentPhotoMultipartInput) => Promise<T>
): Promise<T> {
  // Authorization must fail by throwing. Do not supply a no-op outside isolated
  // transport tests. This callback contract itself cannot prove authentication.
  await authorizeCurrentAccess();
  if (req.method !== 'POST') throw failure('PHOTO_METHOD_NOT_ALLOWED', 405);
  if (!req.is('multipart/form-data')) throw failure('PHOTO_MULTIPART_REQUIRED', 415);
  if (req.aborted || req.destroyed || req.readableEnded || req.readableFlowing === true
      || res.destroyed || res.writableEnded) {
    throw failure('PHOTO_REQUEST_UNAVAILABLE', 400);
  }
  const length = req.headers['content-length'];
  if (length !== undefined) {
    if (typeof length !== 'string' || !/^[1-9][0-9]{0,9}$/.test(length)) {
      throw failure('INVALID_PHOTO_CONTENT_LENGTH', 400);
    }
    if (Number(length) > ACCIDENT_PHOTO_MULTIPART_MAX_BYTES) {
      throw failure('PHOTO_MULTIPART_LIMIT', 413);
    }
  }
  // This shared validator admission is also used by verified photo downloads.
  const slot = acquireAccidentPhotoProcessingSlot();
  let parserPending = false;
  let scopeClosed = false;
  let stopped: AccidentPhotoMultipartFailure | undefined;
  let rejectParsing: ((error: AccidentPhotoMultipartFailure) => void) | undefined;
  let totalBytes = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const releaseWhenSafe = () => {
    if (scopeClosed && !parserPending) slot.release();
  };
  const stop = (error: AccidentPhotoMultipartFailure) => {
    if (!stopped) stopped = error;
    // Stop further reception rather than draining an unbounded hostile body.
    // A destroyed connection may not receive a structured HTTP error response.
    req.destroy();
    rejectParsing?.(stopped);
  };
  const onAborted = () => stop(failure('PHOTO_REQUEST_ABORTED', 400));
  const onError = () => stop(failure('PHOTO_REQUEST_STREAM_FAILED', 400));
  const onResponseClose = () => {
    if (!res.writableFinished) stop(failure('PHOTO_RESPONSE_CLOSED', 400));
  };
  const onData = (chunk: unknown) => {
    if (!Buffer.isBuffer(chunk)) {
      stop(failure('PHOTO_REQUEST_STREAM_INVALID', 400)); return;
    }
    totalBytes += chunk.length;
    if (totalBytes > ACCIDENT_PHOTO_MULTIPART_MAX_BYTES) {
      stop(failure('PHOTO_MULTIPART_LIMIT', 413));
    }
  };
  const checkConnection = () => {
    if (stopped) throw stopped;
    // IncomingMessage may be auto-destroyed after a normally completed body.
    // That flag alone must not reject a complete request with a live response.
    // Still reject aborted/incomplete requests and a closed response transport.
    if (req.aborted || !req.complete || res.destroyed || res.writableEnded) {
      throw failure('PHOTO_REQUEST_UNAVAILABLE', 400);
    }
  };
  try {
    req.pause();
    req.on('aborted', onAborted);
    req.on('error', onError);
    res.on('close', onResponseClose);
    req.on('data', onData);
    timer = setTimeout(() => stop(failure('PHOTO_MULTIPART_TIMEOUT', 408)),
      ACCIDENT_PHOTO_MULTIPART_TIMEOUT_MS);
    timer.unref();
    const parser = newParser();
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const rejectOnce = (error: AccidentPhotoMultipartFailure) => {
        if (!settled) { settled = true; reject(error); }
      };
      rejectParsing = rejectOnce;
      parserPending = true;
      try {
        parser(req, res, (error: unknown) => {
          parserPending = false;
          releaseWhenSafe();
          if (stopped) { rejectOnce(stopped); return; }
          if (error) { rejectOnce(mapParserError(error)); return; }
          if (!settled) { settled = true; resolve(); }
        });
      } catch (error: unknown) {
        // A synchronous failure has not established parser cleanup. Destroy the
        // request and keep admission held unless its callback proves completion.
        stop(mapParserError(error));
      }
    });
    rejectParsing = undefined;
    if (timer) { clearTimeout(timer); timer = undefined; }
    req.removeListener('data', onData);
    checkConnection();
    const request = parseAccidentPhotoUploadRequest(req.body);
    const file = req.file;
    if (!file || file.fieldname !== 'photo' || !Buffer.isBuffer(file.buffer)
      || file.buffer.length < 1 || file.size !== file.buffer.length
      || file.buffer.length > ACCIDENT_PHOTO_MAX_BYTES) {
      throw failure('PHOTO_FILE_REQUIRED_OR_INVALID', 400);
    }
    const photo = await slot.validate(file.buffer);
    checkConnection();
    // HTTP media claim must agree with detected/decoded image format.
    if (photo.mimeType !== file.mimetype) throw failure('PHOTO_MEDIA_TYPE_MISMATCH', 415);
    let consuming = true;
    let result: T;
    try {
      result = await consume(Object.freeze({ request, photo,
        validateStoredPhoto: async (bytes: Buffer): Promise<ValidatedAccidentPhoto> => {
          if (!consuming || scopeClosed || stopped) throw failure('PHOTO_CONSUMER_SCOPE_CLOSED', 503);
          return await slot.validateStored(bytes);
        }
      }));
    } finally { consuming = false; }
    checkConnection();
    return result;
  } finally {
    if (timer) clearTimeout(timer);
    req.removeListener('data', onData);
    req.removeListener('aborted', onAborted);
    req.removeListener('error', onError);
    res.removeListener('close', onResponseClose);
    rejectParsing = undefined;
    scopeClosed = true;
    releaseWhenSafe();
    // Drop request-owned references; do not print or save bytes/filenames/fields.
    // If parser cleanup is outstanding, it may still own temporary memory.
    delete req.file;
    req.body = undefined;
  }
}
