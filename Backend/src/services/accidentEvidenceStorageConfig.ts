// NEW: Backend/src/services/accidentEvidenceStorageConfig.ts
// FOUNDATION ONLY: Windows/local TEST configuration inspection; no writes.
// Requires env.ACCIDENT_EVIDENCE_ROOT and an actual database query capability.
// Does NOT mkdir, upload, read evidence bytes, chmod, expose static files or migrate.
// Dedicated expected root: LOCALAPPDATA/PoliceAppPrivateEvidenceTest.
// Database must be police_app_rebuild_012_test, both in the URL and live query.
// Do not reuse this test root for working/production data.
// IMPORTANT: path/link checks do NOT prove Windows ACL privacy, encryption,
// physical disk locality, absence of cloud sync, or safety against a local attacker.
// Mapped drives and non-link reparse points need separate operational checks.
// Inspection is a point-in-time check, not protection against later path changes.
// Future storage must revalidate, bind its database namespace, use exclusive
// writes, verify hashes, and handle filesystem/database crash consistency.
// Never send returned paths or underlying errors to clients or application logs.
// No live database probe runs merely by importing this module.

import path from 'node:path';
import { lstat, realpath } from 'node:fs/promises';
import { env } from '../config/env';

export const ACCIDENT_EVIDENCE_TEST_DATABASE = 'police_app_rebuild_012_test';
export const ACCIDENT_EVIDENCE_TEST_FOLDER = 'PoliceAppPrivateEvidenceTest';

export class EvidenceStorageConfigurationFailure extends Error {
  readonly httpStatus = 503;
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = 'EvidenceStorageConfigurationFailure';
  }
}

// pg.Pool has a compatible query method. Pass the application's actual pool;
// a caller-supplied database-name string is not accepted as a live probe.
export interface EvidenceDatabaseProbe {
  query(sql: string): Promise<{ rows: Array<Record<string, unknown>> }>;
}

// INTERNAL ONLY. Do not serialize this object into any API response.
export interface AccidentEvidenceStorageConfiguration {
  readonly rootPath: string;
  readonly databaseName: typeof ACCIDENT_EVIDENCE_TEST_DATABASE;
  readonly rootExists: boolean;
  readonly needsExplicitInitialization: boolean;
  readonly inspectionOnly: true;
}

function stop(code: string, message: string): never {
  throw new EvidenceStorageConfigurationFailure(code, message);
}

function normalized(value: string): string {
  const p = path.win32.normalize(value);
  const driveRoot = path.win32.parse(p).root;
  return p.length > driveRoot.length ? p.replace(/[\\/]+$/, '') : p;
}

function samePath(a: string, b: string): boolean {
  return normalized(a).toLowerCase() === normalized(b).toLowerCase();
}

function localAbsolute(value: string): string {
  // UNC, device/extended paths, rooted-without-drive, drive-relative paths,
  // alternate data stream syntax, embedded NULs, and traversal are rejected.
  if (!value || value.includes('\0') || !/^[a-z]:[\\/]/i.test(value)
    || !path.win32.isAbsolute(value) || value.slice(2).includes(':')
    || value.split(/[\\/]/).some(segment => segment === '..')) {
    stop('EVIDENCE_PATH_INVALID', 'A dedicated absolute Windows test path is required; network/device/relative/traversal paths are not accepted.');
  }
  return normalized(value);
}

function contains(base: string, candidate: string): boolean {
  const relative = path.win32.relative(normalized(base).toLowerCase(), normalized(candidate).toLowerCase());
  return relative === '' || (!path.win32.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..\\'));
}

function rejectRepositoryOverlap(root: string, repository: string): void {
  if (contains(repository, root) || contains(root, repository)) {
    stop('EVIDENCE_REPOSITORY_OVERLAP', 'Evidence storage must be separate from the repository, not inside it or its enclosing storage tree.');
  }
}

function declaredDatabase(): void {
  try {
    const url = new URL(env.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname
      || decodeURIComponent(url.pathname) !== `/${ACCIDENT_EVIDENCE_TEST_DATABASE}`) {
      stop('EVIDENCE_DATABASE_CONFIGURATION', 'The evidence prototype requires the isolated test database in DATABASE_URL. Do not switch it to working data.');
    }
  } catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) throw error;
    stop('EVIDENCE_DATABASE_CONFIGURATION', 'The isolated test database connection configuration could not be verified.');
  }
}

async function liveDatabase(database: EvidenceDatabaseProbe): Promise<void> {
  let rows: Array<Record<string, unknown>>;
  try {
    const result = await database.query('SELECT current_database() AS database_name');
    rows = result.rows;
  } catch {
    stop('EVIDENCE_DATABASE_UNAVAILABLE', 'The live database identity could not be verified; evidence storage remains disabled.');
  }
  if (!Array.isArray(rows) || rows.length !== 1
    || rows[0]?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE) {
    stop('EVIDENCE_DATABASE_MISMATCH', 'The connected database is not the required isolated test database; evidence storage remains disabled.');
  }
}

async function canonical(value: string): Promise<string> {
  try {
    return localAbsolute(await realpath(value));
  } catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) throw error;
    stop('EVIDENCE_PATH_UNAVAILABLE', 'The private test path could not be resolved safely. No folder was created.');
  }
}

async function inspectAncestors(root: string): Promise<boolean> {
  let cursor = root;
  let first = true;
  let rootExists = true;
  while (true) {
    try {
      const entry = await lstat(cursor);
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        stop('EVIDENCE_PATH_REDIRECTED', 'Evidence path ancestors must be ordinary directories, not observable symbolic links/junctions or files.');
      }
    } catch (error) {
      if (error instanceof EvidenceStorageConfigurationFailure) throw error;
      const code = (error as NodeJS.ErrnoException)?.code;
      if (first && code === 'ENOENT') rootExists = false;
      else stop('EVIDENCE_PATH_UNAVAILABLE', 'An evidence path ancestor is missing or could not be inspected. No folder was created.');
    }
    const parent = path.win32.dirname(cursor);
    if (samePath(parent, cursor)) break;
    cursor = parent;
    first = false;
  }
  return rootExists;
}

export async function inspectAccidentEvidenceStorageConfiguration(
  database: EvidenceDatabaseProbe
): Promise<AccidentEvidenceStorageConfiguration> {
  if (process.platform !== 'win32') {
    stop('EVIDENCE_PLATFORM_UNSUPPORTED', 'This initial evidence-storage inspector supports the Windows test setup only. A separate deployment policy is required elsewhere.');
  }
  if (!env.ACCIDENT_EVIDENCE_ROOT) {
    stop('EVIDENCE_STORAGE_UNCONFIGURED', 'Set the explicit private test evidence root; no default or temporary storage fallback is used.');
  }
  declaredDatabase();
  const appDataValue = process.env.LOCALAPPDATA;
  if (!appDataValue) stop('EVIDENCE_PATH_INVALID', 'The local application-data location is unavailable; evidence storage remains disabled.');
  const appData = localAbsolute(appDataValue);
  if (samePath(appData, path.win32.parse(appData).root)) {
    stop('EVIDENCE_PATH_INVALID', 'A drive root is not an acceptable application-data location.');
  }
  const root = localAbsolute(env.ACCIDENT_EVIDENCE_ROOT);
  const expected = path.win32.join(appData, ACCIDENT_EVIDENCE_TEST_FOLDER);
  if (!samePath(root, expected)) {
    stop('EVIDENCE_PATH_INVALID', 'This test stage requires the dedicated local application-data evidence-test folder configured in the setup instructions.');
  }

  // src/services and dist/services are both two levels below Backend.
  const repository = localAbsolute(path.resolve(__dirname, '../../..'));
  rejectRepositoryOverlap(root, repository);
  await liveDatabase(database);
  const rootExists = await inspectAncestors(root);
  const resolvedAppData = await canonical(appData);
  if (!samePath(resolvedAppData, appData)) {
    stop('EVIDENCE_PATH_REDIRECTED', 'The application-data location resolves through an alias or redirection; use a separately reviewed storage configuration.');
  }
  const resolvedRepository = await canonical(repository);
  rejectRepositoryOverlap(root, resolvedRepository);
  if (rootExists) {
    const resolvedRoot = await canonical(root);
    if (!samePath(root, resolvedRoot)) {
      stop('EVIDENCE_PATH_REDIRECTED', 'The evidence-test folder resolves through an alias or redirection; storage remains disabled.');
    }
    rejectRepositoryOverlap(resolvedRoot, resolvedRepository);
  }
  return Object.freeze({
    rootPath: root,
    databaseName: ACCIDENT_EVIDENCE_TEST_DATABASE,
    rootExists,
    needsExplicitInitialization: !rootExists,
    inspectionOnly: true as const
  });
}
