// NEW: Backend/src/services/accidentEvidencePhotoSubmissionLeaseService.ts
// WINDOWS / ISOLATED TEST FOUNDATION. No operations run on import.
// Dedicated pool connection + nonblocking SESSION advisory lock per submission.
// Lock survives this helper's SQL transaction commits/rollbacks, not connection loss.
// Session end releases its advisory locks; that does NOT clean files or complete
// journals. Future recovery must reconcile original PENDING metadata/private bytes.
// Checked-out connection errors are handled without raw error logging. Uncertain
// acquisition/cleanup and reentrant lock residue destroy the connection rather
// than returning a potentially locked session to the pool.
// All workers MUST use this same lock protocol. Advisory locks are cooperative,
// not authorization or protection against superusers/noncooperating SQL clients.
// Requires migrations 015/016 and verified journal-backed private-root binding.
// Lock alone is NOT auth, reviewed-version validation, replay or crash recovery.
// No directory/image creation, file writes/deletion, schema change or upload route.
// Acquiring/inspecting/releasing alone writes NO application database rows.
// transaction() MAY commit caller-supplied trusted server DML; do NOT invoke it
// with writes until a separately reviewed metadata worker/test is implemented.
// Never accept SQL text/identifiers from HTTP. Parameterize all data values.
// Await every operation and ALL filesystem work before the outer callback ends.
// SQL/parent locks MUST NOT span actual file writing: commit PENDING first, write
// privately while holding this SESSION lease, then use another atomic transaction.
// Parent FIRST, journal SECOND, attachment THIRD; current auth/access/locks/version
// still required. COMPLETED replay needs current access before disclosure.
// No automatic retry/rebase; uncertain commit/connection/cleanup requires review.
// Never leak/log retained scope, private identifiers/paths, SQL or raw driver errors.
// Operator deadlines must NOT release a live lease while awaited file I/O runs.
// References: postgresql.org/docs/18/view-pg-locks.html and
// postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS

import type { Pool, PoolClient } from 'pg';
import { z } from 'zod';
import {
  ACCIDENT_EVIDENCE_TEST_DATABASE,
  EvidenceStorageConfigurationFailure
} from './accidentEvidenceStorageConfig';
import {
  AccidentEvidenceTestBindingInspection,
  inspectAccidentEvidenceTestBindingForPhotoFiles
} from './accidentEvidenceStorageBindingService';

const referenceSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const KEY_SQL = "hashtextextended('police-accident-photo:' || $1::uuid::text, 0)";

export class AccidentEvidencePhotoLeaseFailure extends EvidenceStorageConfigurationFailure {
  readonly sqlState: string | undefined;
  constructor(code: string, readonly outcomeMayBeUnknown = false, sqlState?: string) {
    super(code, 'Private photo submission operation stopped. Keep the original reference and leave files/data unchanged pending review; no automatic retry or permission repair is allowed.');
    this.name = 'AccidentEvidencePhotoLeaseFailure';
    this.sqlState = sqlState && /^[0-9A-Z]{5}$/.test(sqlState) ? sqlState : undefined;
  }
}
export interface AccidentPhotoSqlResult {
  rows: Array<Record<string, unknown>>;
  rowCount: number | null;
}
// Valid ONLY during its awaited callback. Raw PoolClient is never exposed.
export interface AccidentPhotoSqlScope {
  query(sql: string, values?: readonly unknown[]): Promise<AccidentPhotoSqlResult>;
}
// INTERNAL ONLY. Police-officer authorization is separate from this scope.
export interface AccidentEvidencePhotoSubmissionLease {
  readonly submissionId: string;
  inspectBinding(): Promise<AccidentEvidenceTestBindingInspection>;
  readOnly<T>(work: (database: AccidentPhotoSqlScope) => Promise<T>): Promise<T>;
  transaction<T>(work: (database: AccidentPhotoSqlScope) => Promise<T>): Promise<T>;
}
function failure(code: string, unknownOutcome = false, error?: unknown): AccidentEvidencePhotoLeaseFailure {
  const state = (error as { code?: unknown } | null)?.code;
  return new AccidentEvidencePhotoLeaseFailure(code, unknownOutcome, typeof state === 'string' ? state : undefined);
}
function sanitized(error: unknown, code: string, unknownOutcome = false): EvidenceStorageConfigurationFailure {
  if (error instanceof EvidenceStorageConfigurationFailure) return error;
  return failure(code, unknownOutcome, error);
}

async function connectBounded(pool: Pool): Promise<PoolClient> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      reject(failure('EVIDENCE_PHOTO_CONNECTION_TIMEOUT'));
    }, 10000);
    pool.connect().then(client => {
      if (settled) { client.release(); return; }
      settled = true; clearTimeout(timer); resolve(client);
    }, () => {
      if (!settled) {
        settled = true; clearTimeout(timer);
        reject(failure('EVIDENCE_PHOTO_CONNECTION_UNAVAILABLE'));
      }
    });
  });
}
async function inspectIdentity(client: PoolClient): Promise<number> {
  const result = await client.query(`
    SELECT current_database() AS database_name,
      current_setting('session_replication_role') AS replication_role,
      pg_backend_pid() AS backend_pid
  `);
  const row = result.rows[0];
  if (result.rows.length !== 1 || row?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE
    || row?.replication_role !== 'origin' || !Number.isInteger(row?.backend_pid) || row.backend_pid <= 0) {
    throw failure('EVIDENCE_PHOTO_SESSION_IDENTITY_INVALID');
  }
  return row.backend_pid;
}
async function assertOwned(client: PoolClient, reference: string, pid: number, shouldOwn = true, shared = false): Promise<void> {
  const result = await client.query(`
    SELECT current_database() AS database_name,
      current_setting('session_replication_role') AS replication_role,
      pg_backend_pid() AS backend_pid,
      EXISTS(SELECT 1 FROM pg_catalog.pg_locks l
        WHERE l.locktype='advisory' AND l.granted AND (NOT $3::boolean OR l.mode=$2::text)
          AND l.pid=pg_backend_pid() AND l.objsubid=1
          AND l.database=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database())
          AND l.classid::bigint=((${KEY_SQL} >> 32) & 4294967295::bigint)
          AND l.objid::bigint=(${KEY_SQL} & 4294967295::bigint)) AS owns_lock
  `, [reference, shared ? 'ShareLock' : 'ExclusiveLock', shouldOwn]);
  const row = result.rows[0];
  if (result.rows.length !== 1 || row?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE
    || row?.replication_role !== 'origin' || row?.backend_pid !== pid || row?.owns_lock !== shouldOwn) {
    throw failure(shouldOwn ? 'EVIDENCE_PHOTO_SESSION_LEASE_LOST' : 'EVIDENCE_PHOTO_SESSION_LEASE_RESIDUE', true);
  }
}
function sameBinding(a: AccidentEvidenceTestBindingInspection, b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName
    && a.namespaceId === b.namespaceId && a.bindingId === b.bindingId
    && a.manifestSha256 === b.manifestSha256 && b.evidenceStorageEnabled === false;
}

// Upload workers retain their original EXCLUSIVE session lock and DML allowance.
export function withAccidentEvidencePhotoSubmissionLease<T>(
  pool: Pool, submissionId: string,
  work: (lease: AccidentEvidencePhotoSubmissionLease) => Promise<T>
): Promise<T> {
  return runPhotoSessionLease(pool, submissionId, work, false);
}

// Completed immutable reads may share the SAME submission-key lock. Exclusive
// workers still conflict with all readers. Caller must reauthorize and lock the
// parent inside transaction() before revealing metadata/bytes. Scoped SQL is
// restricted to top-level SELECT, including authorized parent row-lock queries.
// This lexical restriction is not an SQL security parser: only fixed trusted
// server SQL is allowed; SELECT can call functions. It is not a production role.
export function withAccidentEvidencePhotoReadLease<T>(
  pool: Pool, submissionId: string,
  work: (lease: AccidentEvidencePhotoSubmissionLease) => Promise<T>
): Promise<T> {
  return runPhotoSessionLease(pool, submissionId, work, true);
}

async function runPhotoSessionLease<T>(
  pool: Pool, submissionId: string,
  work: (lease: AccidentEvidencePhotoSubmissionLease) => Promise<T>, shared: boolean
): Promise<T> {
  const reference = referenceSchema.safeParse(submissionId);
  if (!reference.success || typeof work !== 'function') throw failure('EVIDENCE_PHOTO_LEASE_INPUT_INVALID');
  // Capture the validated primitive before nested asynchronous callbacks.
  // No assertion, fallback or weakening of the UUID validation is used.
  const validatedReference: string = reference.data;
  const client = await connectBounded(pool);
  let locked = false, active = true, accepting = true, destroy = false;
  let pid = 0;
  let operation: Promise<unknown> | undefined;
  let result: T | undefined;
  let stopped: EvidenceStorageConfigurationFailure | undefined;
  let initial: AccidentEvidenceTestBindingInspection;
  const connectionLost = () => {
    destroy = true; active = false; accepting = false;
    stopped = failure('EVIDENCE_PHOTO_CONNECTION_LOST', true);
  };
  client.on('error', connectionLost);

  function runOperation<R>(body: () => Promise<R>): Promise<R> {
    if (!active || !accepting) return Promise.reject(failure('EVIDENCE_PHOTO_LEASE_SCOPE_CLOSED'));
    if (operation) return Promise.reject(failure('EVIDENCE_PHOTO_LEASE_OPERATION_BUSY'));
    const promise = (async () => {
      try {
        await assertOwned(client, validatedReference, pid, true, shared);
        const value = await body();
        await assertOwned(client, validatedReference, pid, true, shared);
        return value;
      } catch (error) { throw sanitized(error, 'EVIDENCE_PHOTO_LEASE_OPERATION_FAILED'); }
    })();
    operation = promise;
    const clear = () => { if (operation === promise) operation = undefined; };
    void promise.then(clear, clear);
    return promise;
  }

  async function runTransaction<R>(readOnly: boolean, body: (database: AccidentPhotoSqlScope) => Promise<R>): Promise<R> {
    let open = false, usable = true, committing = false;
    let queryPromise: Promise<AccidentPhotoSqlResult> | undefined;
    const query: AccidentPhotoSqlScope['query'] = (sql, values) => {
      if (!active || !accepting || !usable) return Promise.reject(failure('EVIDENCE_PHOTO_SQL_SCOPE_CLOSED'));
      if (queryPromise) return Promise.reject(failure('EVIDENCE_PHOTO_SQL_QUERY_BUSY'));
      // Fixed server SQL only. No caller-managed transaction/DDL/multi-command text.
      // This lexical guard is NOT an SQL security parser; READ ONLY is enforced by PG.
      if (typeof sql !== 'string' || sql.includes(';')
        || !((readOnly || shared) ? /^\s*SELECT\b/i : /^\s*(SELECT|INSERT|UPDATE|DELETE)\b/i).test(sql)) {
        return Promise.reject(failure('EVIDENCE_PHOTO_SQL_TEXT_NOT_ALLOWED'));
      }
      const pending = (async (): Promise<AccidentPhotoSqlResult> => {
        await assertOwned(client, validatedReference, pid, true, shared);
        try {
          const response = await client.query(sql, values ? [...values] : undefined);
          await assertOwned(client, validatedReference, pid, true, shared);
          return { rows: response.rows, rowCount: response.rowCount };
        } catch (error) { throw sanitized(error, 'EVIDENCE_PHOTO_SQL_REFUSED'); }
      })();
      queryPromise = pending;
      const clear = () => { if (queryPromise === pending) queryPromise = undefined; };
      void pending.then(clear, clear);
      return pending;
    };
    try {
      await client.query(readOnly ? 'BEGIN READ ONLY' : 'BEGIN'); open = true;
      await client.query("SET LOCAL lock_timeout='5s'");
      await client.query("SET LOCAL statement_timeout='15s'");
      const value = await body(Object.freeze({ query }));
      usable = false;
      if (queryPromise) {
        await queryPromise.catch(() => undefined);
        throw failure('EVIDENCE_PHOTO_SQL_UNAWAITED_QUERY');
      }
      if (!accepting) throw failure('EVIDENCE_PHOTO_LEASE_UNAWAITED_OPERATION');
      await assertOwned(client, validatedReference, pid, true, shared);
      committing = true;
      await client.query('COMMIT');
      open = false;
      return value;
    } catch (error) {
      usable = false;
      if (queryPromise) await queryPromise.catch(() => undefined);
      if (open) {
        try { await client.query('ROLLBACK'); }
        catch { destroy = true; throw failure('EVIDENCE_PHOTO_TRANSACTION_ROLLBACK_FAILED', true); }
      }
      throw sanitized(error, committing ? 'EVIDENCE_PHOTO_COMMIT_OUTCOME_REQUIRES_REVIEW' : 'EVIDENCE_PHOTO_TRANSACTION_FAILED', committing);
    } finally { usable = false; }
  }

  try {
    pid = await inspectIdentity(client);
    // A failed acquisition query might still have acquired a session lock.
    // Destroy until absence/response are verified; never pool an uncertain client.
    destroy = true;
    await assertOwned(client, validatedReference, pid, false, shared);
    const attempt = await client.query(`SELECT pg_try_advisory_lock${shared ? '_shared' : ''}(${KEY_SQL}) AS acquired`, [validatedReference]);
    if (attempt.rows.length !== 1 || typeof attempt.rows[0]?.acquired !== 'boolean') {
      throw failure('EVIDENCE_PHOTO_LEASE_ACQUISITION_UNVERIFIED', true);
    }
    locked = attempt.rows[0].acquired;
    destroy = false;
    if (!locked) throw failure('EVIDENCE_PHOTO_SUBMISSION_BUSY');
    await assertOwned(client, validatedReference, pid, true, shared);
    initial = await inspectAccidentEvidenceTestBindingForPhotoFiles(client);
    await assertOwned(client, validatedReference, pid, true, shared);
    const lease: AccidentEvidencePhotoSubmissionLease = Object.freeze({
      submissionId: validatedReference,
      inspectBinding: () => runOperation(async () => {
        const checked = await inspectAccidentEvidenceTestBindingForPhotoFiles(client);
        if (!sameBinding(initial, checked)) throw failure('EVIDENCE_PHOTO_LEASE_BINDING_CHANGED');
        return checked;
      }),
      readOnly: <R>(body: (database: AccidentPhotoSqlScope) => Promise<R>) => runOperation(() => runTransaction(true, body)),
      transaction: <R>(body: (database: AccidentPhotoSqlScope) => Promise<R>) => runOperation(() => runTransaction(false, body))
    });
    result = await work(lease);
    if (operation) throw failure('EVIDENCE_PHOTO_LEASE_UNAWAITED_OPERATION');
    const finalBinding = await inspectAccidentEvidenceTestBindingForPhotoFiles(client);
    if (!sameBinding(initial, finalBinding)) throw failure('EVIDENCE_PHOTO_LEASE_BINDING_CHANGED');
    await assertOwned(client, validatedReference, pid, true, shared);
  } catch (error) {
    if (!stopped) stopped = sanitized(error, 'EVIDENCE_PHOTO_SUBMISSION_SCOPE_FAILED');
  } finally {
    accepting = false;
    if (operation) {
      try { await operation; }
      catch (error) { if (!stopped) stopped = sanitized(error, 'EVIDENCE_PHOTO_LEASE_UNAWAITED_OPERATION'); }
      if (!stopped) stopped = failure('EVIDENCE_PHOTO_LEASE_UNAWAITED_OPERATION');
    }
    if (locked && !destroy) {
      try {
        // Defensive rollback never removes files or reverses already committed DML.
        await client.query('ROLLBACK');
        await assertOwned(client, validatedReference, pid, true, shared);
        const unlocked = await client.query(`SELECT pg_advisory_unlock${shared ? '_shared' : ''}(${KEY_SQL}) AS released`, [validatedReference]);
        if (unlocked.rows.length !== 1 || unlocked.rows[0]?.released !== true) {
          throw failure('EVIDENCE_PHOTO_LEASE_RELEASE_UNVERIFIED', true);
        }
        // A reentrant acquisition needs multiple unlocks; never silently pool it.
        await assertOwned(client, validatedReference, pid, false, shared);
      } catch {
        destroy = true;
        stopped = failure('EVIDENCE_PHOTO_LEASE_CLEANUP_FAILED', true);
      }
    }
    active = false;
    client.removeListener('error', connectionLost);
    client.release(destroy); // Destroy on uncertain cleanup; never return a locked client.
  }
  if (stopped) throw stopped;
  return result as T;
}
