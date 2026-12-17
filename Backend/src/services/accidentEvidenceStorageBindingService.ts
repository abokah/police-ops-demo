// NEW: Backend/src/services/accidentEvidenceStorageBindingService.ts
// WINDOWS / ISOLATED TEST FOUNDATION ONLY. No operations run on import.
// Explicit initializer creates metadata only; never call it from a route/startup.
// Inspector is read-only. Neither function creates directories, changes SQL rows,
// repairs permissions, overwrites a binding, stores photos or enables uploads.
// Pass the application's actual database pool. Return objects are INTERNAL ONLY:
// never serialize/log private paths, namespace IDs, binding IDs or manifest data.
// Requires migration 015 + already initialized private EMPTY test root.
// Namespace and actual database identity are checked on each operation.
// Fixed binding filename; strict schema; bounded UTF-8 reads; regular/single-link
// file checks; root/file Windows ACL checks; original metadata SHA-256 comparison.
// Initial publication uses an exclusive staging file + same-directory hard link
// (no replacement). Filesystem must support hard links; no weaker fallback.
// Flushes file bytes before publication; directory/power-loss durability is NOT
// certified. A crash/failure can leave pending metadata: STOP, do not auto-clean,
// delete, repair permissions, rebind or reuse the folder. Inspection then fails.
// Only the initializer's own identified staging name is removed after publication.
// Namespace row is immutable, but filesystem and SQL are NOT one transaction.
// Copied/restored databases retain namespace IDs; clones/restore need coordinated
// operator policy. This is NOT authenticity, encryption, malware scanning,
// cloud-sync exclusion, privileged/local-attacker protection or a path-race defense.
// Default inspector STILL permits ONLY the binding file; existing tests keep
// that policy. Separate inspectAccidentEvidenceTestBindingForPhotoFiles requires
// migration 016 and recognizes ONLY journal-backed server photo names in the root.
// Prototype cap: 100 TOTAL journal rows (including failed/completed), 201 root
// entries. No pagination or cleanup fallback; exceeding the cap fails closed.
// PENDING may have no file, staging, published, or a verified same-inode two-link
// publication pair. COMPLETED requires one published file; FAILED requires none.
// A failed attempt leaving files requires operator review, not automatic removal.
// Photo layout inspection reads file metadata ONLY, not image bytes/hash/ACL.
// Use the per-photo privacy helper BEFORE any photo content read/write; this
// inspector does NOT authenticate officers, validate image bytes, prove file
// durability, prevent path races or enable uploads. No production claim.

import path from 'node:path';
import type { BigIntStats } from 'node:fs';
import { open, lstat, readdir, link, unlink } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { z } from 'zod';
import { ACCIDENT_PHOTO_MAX_BYTES } from './accidentPhotoValidationService';
import {
  ACCIDENT_EVIDENCE_TEST_DATABASE,
  EvidenceDatabaseProbe,
  EvidenceStorageConfigurationFailure
} from './accidentEvidenceStorageConfig';
import {
  ACCIDENT_EVIDENCE_BINDING_FILENAME,
  inspectAccidentEvidenceTestRootPrivacy
} from './accidentEvidenceWindowsAclInspectionService';

const MAX_MANIFEST_BYTES = 4096;
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const uuid = z.string().uuid().refine(value => value !== NIL_UUID);
const namespaceRow = z.object({
  singleton: z.literal(true),
  namespace_id: uuid,
  deployment_scope: z.literal('ISOLATED_TEST'),
  database_name_at_creation: z.literal(ACCIDENT_EVIDENCE_TEST_DATABASE),
  actual_database: z.literal(ACCIDENT_EVIDENCE_TEST_DATABASE),
  replication_role: z.literal('origin'),
  enabled_guard_count: z.literal(2)
}).strict();
const manifestSchema = z.object({
  schema_version: z.literal(1),
  storage_kind: z.literal('ACCIDENT_EVIDENCE_TEST_BINDING'),
  deployment_scope: z.literal('ISOLATED_TEST'),
  database_name: z.literal(ACCIDENT_EVIDENCE_TEST_DATABASE),
  namespace_id: uuid,
  binding_id: uuid,
  created_at: z.string().datetime({ precision: 3, offset: false })
}).strict();

// INTERNAL ONLY. None of these identifiers/paths should appear in API responses.
export interface AccidentEvidenceTestBindingInspection {
  readonly rootPath: string;
  readonly databaseName: typeof ACCIDENT_EVIDENCE_TEST_DATABASE;
  readonly namespaceId: string;
  readonly bindingId: string;
  readonly manifestSha256: string;
  readonly bindingVerified: true;
  readonly inspectionOnly: true;
  readonly evidenceStorageEnabled: false;
}

function stop(code: string, message: string): never {
  throw new EvidenceStorageConfigurationFailure(code, message);
}
function sanitize(error: unknown, code: string): never {
  if (error instanceof EvidenceStorageConfigurationFailure) throw error;
  stop(code, 'Evidence binding verification/initialization stopped. Leave the test root unchanged pending review; storage remains disabled.');
}
function digest(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}
function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}
function requireRegularManifest(stat: BigIntStats): void {
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== ONE
    || stat.size <= ZERO || stat.size > BigInt(MAX_MANIFEST_BYTES)) {
    stop('EVIDENCE_BINDING_FILE_INVALID', 'Binding metadata must be a bounded ordinary single-link file; no repair or replacement is allowed.');
  }
}

async function readNamespace(database: EvidenceDatabaseProbe): Promise<string> {
  let rows: Array<Record<string, unknown>>;
  try {
    const result = await database.query(`
      SELECT n.singleton, n.namespace_id::text AS namespace_id,
             n.deployment_scope, n.database_name_at_creation,
             current_database() AS actual_database,
             current_setting('session_replication_role') AS replication_role,
             (SELECT COUNT(*)::integer FROM pg_catalog.pg_trigger
              WHERE tgrelid = 'public.accident_evidence_storage_namespace'::regclass
                AND NOT tgisinternal AND tgenabled = 'O'
                AND tgname IN ('accident_evidence_namespace_no_update_delete',
                               'accident_evidence_namespace_no_truncate')) AS enabled_guard_count
      FROM public.accident_evidence_storage_namespace n
    `);
    rows = result.rows; // Entire singleton table, not a filtered/truncated sample.
  } catch {
    stop('EVIDENCE_NAMESPACE_UNAVAILABLE', 'Actual database namespace/guard identity could not be read; storage remains disabled.');
  }
  if (!Array.isArray(rows) || rows.length !== 1) {
    stop('EVIDENCE_NAMESPACE_INVALID', 'Exactly one isolated-test namespace row is required.');
  }
  const parsed = namespaceRow.safeParse(rows[0]);
  if (!parsed.success) stop('EVIDENCE_NAMESPACE_INVALID', 'Database identity, namespace scope or normal guard state does not match this test setup.');
  return parsed.data.namespace_id;
}

async function requireBindingOnlyLayout(root: string): Promise<void> {
  const entries = await readdir(root);
  if (entries.length !== 1 || entries[0] !== ACCIDENT_EVIDENCE_BINDING_FILENAME) {
    stop('EVIDENCE_BINDING_LAYOUT_INVALID', 'This foundation requires only the fixed binding file. Pending or unexpected entries must remain untouched pending review.');
  }
}

const MAX_PHOTO_JOURNALS = 100;
const photoJournalShape = z.object({
  attachment_id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
  namespace_id: uuid,
  mime_type: z.enum(['image/jpeg', 'image/png']),
  byte_length: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),
  state: z.enum(['PENDING', 'COMPLETED', 'FAILED']),
  total_rows: z.number().int().min(1).max(MAX_PHOTO_JOURNALS)
}).strict();

async function requireJournalledPhotoLayout(
  database: EvidenceDatabaseProbe, root: string, namespaceId: string
): Promise<void> {
  let guards: Array<Record<string, unknown>>;
  let rows: Array<Record<string, unknown>>;
  try {
    guards = (await database.query(`
      SELECT current_database() AS actual_database,
        current_setting('session_replication_role') AS replication_role,
        (SELECT COUNT(*)::integer FROM pg_catalog.pg_trigger
         WHERE tgrelid IN ('public.incident_accident_attachments'::regclass,
           'public.incident_accident_attachment_history'::regclass,
           'public.incident_accident_attachment_submissions'::regclass)
           AND NOT tgisinternal AND tgenabled='O' AND tgname IN (
           'photo_submission_guard','photo_attachment_guard','photo_attachment_audit',
           'photo_submission_completion_check','photo_attachment_completion_check',
           'photo_history_no_update_delete','photo_history_no_truncate',
           'photo_attachment_no_truncate','photo_submission_no_truncate')) AS enabled_guard_count,
        (SELECT COUNT(*)::integer FROM pg_catalog.pg_trigger
         WHERE tgrelid IN ('public.incident_accident_attachments'::regclass,
           'public.incident_accident_attachment_submissions'::regclass)
           AND NOT tgisinternal AND tgenabled='O' AND tgdeferrable AND tginitdeferred
           AND tgname IN ('photo_submission_completion_check','photo_attachment_completion_check')) AS deferred_check_count
    `)).rows;
    rows = (await database.query(`
      SELECT attachment_id::text AS attachment_id,namespace_id::text AS namespace_id,
        mime_type,byte_length,state,COUNT(*) OVER()::integer AS total_rows
      FROM public.incident_accident_attachment_submissions
      ORDER BY attachment_id LIMIT 101
    `)).rows;
  } catch {
    stop('EVIDENCE_PHOTO_LAYOUT_DATABASE_UNAVAILABLE', 'Required photo journal/guard metadata could not be verified. No file operations or repairs were requested.');
  }
  const guardShape = z.object({
    actual_database: z.literal(ACCIDENT_EVIDENCE_TEST_DATABASE),
    replication_role: z.literal('origin'), enabled_guard_count: z.literal(9),
    deferred_check_count: z.literal(2)
  }).strict();
  if (!Array.isArray(guards) || guards.length !== 1 || !guardShape.safeParse(guards[0]).success) {
    stop('EVIDENCE_PHOTO_LAYOUT_GUARDS_INVALID', 'Normal test-database photo guards and initially deferred completion checks are required.');
  }
  if (!Array.isArray(rows) || rows.length > MAX_PHOTO_JOURNALS) {
    stop('EVIDENCE_PHOTO_LAYOUT_LIMIT', 'Photo journal population exceeds the bounded test-layout policy. No automatic cleanup or partial inspection is allowed.');
  }
  const parsedRows: Array<z.infer<typeof photoJournalShape>> = [];
  const identities = new Set<string>();
  for (const row of rows) {
    const parsed = photoJournalShape.safeParse(row);
    if (!parsed.success || parsed.data.total_rows !== rows.length
      || parsed.data.namespace_id !== namespaceId || identities.has(parsed.data.attachment_id)) {
      stop('EVIDENCE_PHOTO_LAYOUT_JOURNAL_INVALID', 'Photo metadata is invalid, truncated, duplicated, over limit or bound to a different namespace.');
    }
    identities.add(parsed.data.attachment_id);
    parsedRows.push(parsed.data);
  }
  const entries = await readdir(root);
  if (entries.length > 1 + MAX_PHOTO_JOURNALS * 2 || !entries.includes(ACCIDENT_EVIDENCE_BINDING_FILENAME)) {
    stop('EVIDENCE_PHOTO_LAYOUT_INVALID', 'Photo layout is over limit or lacks its fixed binding metadata.');
  }
  const names = new Set(entries);
  const allowed = new Set<string>([ACCIDENT_EVIDENCE_BINDING_FILENAME]);
  for (const row of parsedRows) {
    const extension = row.mime_type === 'image/jpeg' ? 'jpg' : 'png';
    const published = `photo-${row.attachment_id}.${extension}`;
    const staging = `photo-${row.attachment_id}.pending.${extension}`;
    const hasPublished = names.has(published), hasStaging = names.has(staging);
    if ((row.state === 'COMPLETED' && (!hasPublished || hasStaging))
      || (row.state === 'FAILED' && (hasPublished || hasStaging))) {
      stop('EVIDENCE_PHOTO_LAYOUT_STATE_MISMATCH', 'Completed/failed metadata does not match the private photo layout. Leave all files untouched pending review.');
    }
    if (row.state !== 'FAILED') allowed.add(published);
    if (row.state === 'PENDING') allowed.add(staging);
    const pair = hasPublished && hasStaging;
    let publishedStat: BigIntStats | undefined;
    if (hasPublished) {
      const stat = await lstat(path.win32.join(root, published), { bigint: true });
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size !== BigInt(row.byte_length)
        || stat.nlink !== (pair ? TWO : ONE)) {
        stop('EVIDENCE_PHOTO_LAYOUT_FILE_INVALID', 'Published photo file metadata is not a bounded ordinary journal-backed file.');
      }
      publishedStat = stat;
    }
    if (hasStaging) {
      const stat = await lstat(path.win32.join(root, staging), { bigint: true });
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size < ZERO || stat.size > BigInt(row.byte_length)
        || stat.nlink !== (pair ? TWO : ONE)
        || (pair && (!publishedStat || !sameFile(stat, publishedStat) || stat.size !== publishedStat.size))) {
        stop('EVIDENCE_PHOTO_LAYOUT_FILE_INVALID', 'Staging metadata or its temporary publication pair is invalid. Nothing will be automatically deleted.');
      }
    }
  }
  if (entries.some(entry => !allowed.has(entry))) {
    stop('EVIDENCE_PHOTO_LAYOUT_UNRECOGNIZED_ENTRY', 'An unjournalled filename, directory, wrong MIME suffix or pending binding file is present. Leave it untouched pending review.');
  }
}

// Bounded even if a file grows during reading; no unbounded readFile operation.
async function readBoundedManifest(filename: string): Promise<Buffer> {
  const before = await lstat(filename, { bigint: true });
  requireRegularManifest(before);
  const file = await open(filename, 'r');
  try {
    const opened = await file.stat({ bigint: true });
    requireRegularManifest(opened);
    if (!sameFile(before, opened)) stop('EVIDENCE_BINDING_FILE_CHANGED', 'Binding file identity changed during inspection.');
    const buffer = Buffer.alloc(MAX_MANIFEST_BYTES + 1);
    let used = 0;
    while (used < buffer.length) {
      const result = await file.read(buffer, used, buffer.length - used, null);
      if (result.bytesRead === 0) break;
      used += result.bytesRead;
    }
    const after = await file.stat({ bigint: true });
    requireRegularManifest(after);
    const named = await lstat(filename, { bigint: true });
    requireRegularManifest(named);
    if (!sameFile(opened, after) || !sameFile(opened, named)
      || used !== Number(opened.size) || after.size !== opened.size
      || after.mtimeMs !== opened.mtimeMs || after.ctimeMs !== opened.ctimeMs
      || named.size !== after.size || named.mtimeMs !== after.mtimeMs
      || named.ctimeMs !== after.ctimeMs || used > MAX_MANIFEST_BYTES) {
      stop('EVIDENCE_BINDING_FILE_CHANGED', 'Binding metadata changed or exceeded its bound during inspection.');
    }
    return Buffer.from(buffer.subarray(0, used));
  } finally { await file.close(); }
}

async function inspectBinding(
  database: EvidenceDatabaseProbe,
  photoLayout: boolean
): Promise<AccidentEvidenceTestBindingInspection> {
  try {
    const root = await inspectAccidentEvidenceTestRootPrivacy(database, false);
    const namespaceId = await readNamespace(database);
    if (photoLayout) await requireJournalledPhotoLayout(database, root.rootPath, namespaceId);
    else await requireBindingOnlyLayout(root.rootPath);
    // Check existing child ACL before reading its bytes; root ACL alone is not enough.
    const permissions = await inspectAccidentEvidenceTestRootPrivacy(database, true);
    if (permissions.rootPath !== root.rootPath || !permissions.bindingFileAclVerified) {
      stop('EVIDENCE_BINDING_ROOT_CHANGED', 'Binding-file privacy inspection did not match the original root.');
    }
    const raw = await readBoundedManifest(path.win32.join(root.rootPath, ACCIDENT_EVIDENCE_BINDING_FILENAME));
    let input: unknown;
    try { input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)); }
    catch { stop('EVIDENCE_BINDING_JSON_INVALID', 'Binding metadata is not valid bounded UTF-8 JSON.'); }
    const parsed = manifestSchema.safeParse(input);
    if (!parsed.success) stop('EVIDENCE_BINDING_SCHEMA_INVALID', 'Binding metadata does not match the strict test schema.');
    if (parsed.data.namespace_id !== namespaceId) {
      stop('EVIDENCE_BINDING_NAMESPACE_MISMATCH', 'Folder binding does not match the connected database namespace. No automatic rebind is allowed.');
    }
    if (await readNamespace(database) !== namespaceId) stop('EVIDENCE_NAMESPACE_CHANGED', 'Database namespace changed during inspection.');
    if (photoLayout) await requireJournalledPhotoLayout(database, root.rootPath, namespaceId);
    else await requireBindingOnlyLayout(root.rootPath);
    return Object.freeze({
      rootPath: root.rootPath,
      databaseName: ACCIDENT_EVIDENCE_TEST_DATABASE,
      namespaceId,
      bindingId: parsed.data.binding_id,
      manifestSha256: digest(raw),
      bindingVerified: true as const,
      inspectionOnly: true as const,
      evidenceStorageEnabled: false as const
    });
  } catch (error) { return sanitize(error, 'EVIDENCE_BINDING_INSPECTION_FAILED'); }
}

// Backward-compatible, strict metadata-only inspection. Existing callers/tests
// intentionally refuse every photo entry, even a legitimate journal-backed one.
export async function inspectAccidentEvidenceTestBinding(
  database: EvidenceDatabaseProbe
): Promise<AccidentEvidenceTestBindingInspection> {
  return inspectBinding(database, false);
}

// New READ-ONLY layout check for future private photo storage/recovery.
// This is NOT a file writer or permission/hash verifier. SQL actor authorization
// and a per-submission lease remain mandatory in the higher-level operation.
export async function inspectAccidentEvidenceTestBindingForPhotoFiles(
  database: EvidenceDatabaseProbe
): Promise<AccidentEvidenceTestBindingInspection> {
  return inspectBinding(database, true);
}

export async function initializeAccidentEvidenceTestBinding(
  database: EvidenceDatabaseProbe
): Promise<AccidentEvidenceTestBindingInspection> {
  try {
    const root = await inspectAccidentEvidenceTestRootPrivacy(database, false);
    const namespaceId = await readNamespace(database);
    const entries = await readdir(root.rootPath);
    if (entries.length !== 0) {
      stop(entries.length === 1 && entries[0] === ACCIDENT_EVIDENCE_BINDING_FILENAME
        ? 'EVIDENCE_BINDING_ALREADY_EXISTS' : 'EVIDENCE_BINDING_ROOT_NOT_EMPTY',
      'Binding initialization requires the empty initialized test root. Existing/pending files are never overwritten, rebound or automatically removed.');
    }
    const manifest = manifestSchema.parse({
      schema_version: 1,
      storage_kind: 'ACCIDENT_EVIDENCE_TEST_BINDING',
      deployment_scope: 'ISOLATED_TEST',
      database_name: ACCIDENT_EVIDENCE_TEST_DATABASE,
      namespace_id: namespaceId,
      binding_id: randomUUID(),
      created_at: new Date().toISOString()
    });
    const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    if (bytes.length > MAX_MANIFEST_BYTES) stop('EVIDENCE_BINDING_SIZE_INVALID', 'Generated binding metadata exceeded the internal byte bound.');
    const staging = path.win32.join(root.rootPath, `accident-evidence-binding.pending-${randomUUID()}.json`);
    const target = path.win32.join(root.rootPath, ACCIDENT_EVIDENCE_BINDING_FILENAME);
    // wx refuses existing paths. On Windows, privacy comes from inherited ACL,
    // not from the POSIX mode argument. Post-publication ACL is checked explicitly.
    const file = await open(staging, 'wx', 0o600);
    let owned: BigIntStats;
    try {
      await file.writeFile(bytes);
      await file.sync();
      owned = await file.stat({ bigint: true });
      requireRegularManifest(owned);
    } finally { await file.close(); }
    if (digest(await readBoundedManifest(staging)) !== digest(bytes)) {
      stop('EVIDENCE_BINDING_INTEGRITY_FAILED', 'Staged metadata does not match the originally generated bytes. Leave it untouched pending review.');
    }
    const checked = await inspectAccidentEvidenceTestRootPrivacy(database, false);
    if (checked.rootPath !== root.rootPath || await readNamespace(database) !== namespaceId) {
      stop('EVIDENCE_BINDING_CONTEXT_CHANGED', 'Storage/database context changed before publication.');
    }
    // Hard link publication is exclusive. Do NOT substitute rename/overwrite.
    await link(staging, target);
    const stageStat = await lstat(staging, { bigint: true });
    const targetStat = await lstat(target, { bigint: true });
    if (!stageStat.isFile() || stageStat.isSymbolicLink()
      || !targetStat.isFile() || targetStat.isSymbolicLink()
      || !sameFile(owned, stageStat) || !sameFile(owned, targetStat)
      || stageStat.nlink !== TWO || targetStat.nlink !== TWO
      || stageStat.size !== BigInt(bytes.length) || targetStat.size !== BigInt(bytes.length)) {
      stop('EVIDENCE_BINDING_PUBLICATION_INVALID', 'Published/staged metadata identity is unexpected. Nothing will be cleaned up automatically.');
    }
    const privateFile = await inspectAccidentEvidenceTestRootPrivacy(database, true);
    if (privateFile.rootPath !== root.rootPath || !privateFile.bindingFileAclVerified) {
      stop('EVIDENCE_BINDING_FILE_PRIVACY_FAILED', 'Published binding privacy could not be verified. Leave metadata untouched pending review.');
    }
    // Remove ONLY our verified same-inode staging name after exclusive publication.
    // Any failure before/after this point leaves state for explicit operator review.
    await unlink(staging);
    const result = await inspectAccidentEvidenceTestBinding(database);
    if (result.namespaceId !== namespaceId || result.manifestSha256 !== digest(bytes)
      || result.bindingId !== manifest.binding_id) {
      stop('EVIDENCE_BINDING_FINAL_VERIFICATION_FAILED', 'Final binding does not match the original generated metadata.');
    }
    return result;
  } catch (error) { return sanitize(error, 'EVIDENCE_BINDING_INITIALIZATION_FAILED'); }
}
