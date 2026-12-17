// Complete replacement: Backend/src/config/env.ts
// Existing PORT/DATABASE_URL/JWT_SECRET behavior is preserved.
// PHOTO FOUNDATION: configure ACCIDENT_EVIDENCE_ROOT explicitly in private .env.
// Use a dedicated local TEST folder outside the repository, public/static roots,
// backups, shared/network locations and cloud-synchronised folders.
// Do not reuse the test evidence root for working/production evidence.
// Empty means evidence storage is NOT configured. No path fallback is supplied.
// This field does not create a directory, expose files or enable uploads.
// Future private-storage helper must validate the path, filesystem and database
// namespace before use, and fail closed when configuration is missing/unsafe.
// Keep .env and all evidence bytes outside Git. Never publish JWT/DB secrets.

import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT || 4000),
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || 'change-me-in-production',
  ACCIDENT_EVIDENCE_ROOT: process.env.ACCIDENT_EVIDENCE_ROOT?.trim() || ''
};
