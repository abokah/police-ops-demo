// NEW: Backend/src/tests/accidentEvidenceBindingSmokeTest.ts
// STANDALONE READ-ONLY binding guard checks. Never import into app.ts/routes.
// Run from Backend after compilation:
// node -r ts-node/register src/tests/accidentEvidenceBindingSmokeTest.ts
// Requires the verified, already bound isolated test root and migration 015.
// Real database queries are SELECTs. Faults modify copies of query responses in
// THIS process's memory only: not SQL rows, triggers, settings, .env or files.
// NEVER calls initialization, changes a manifest or switches database targets.
// These are injected-response regression checks, not a real database-switch,
// clone-isolation, crash, concurrency, corruption, ACL-change or upload test.
// Uses actual root/file permission checks and actual bounded manifest reads.
// Confirms original binding identifiers + bytes hash unchanged after all cases.
// No private paths, UUIDs, manifest contents, hashes or credentials are printed.
// Do not manually edit the root/database/configuration while this check runs.
// Closes only this standalone process's pool; does not stop the HTTP server.

import { randomUUID } from 'node:crypto';
import { db } from '../config/db';
import {
  EvidenceDatabaseProbe,
  EvidenceStorageConfigurationFailure
} from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestBinding } from '../services/accidentEvidenceStorageBindingService';

class BindingGuardTestFailure extends Error {
  constructor(readonly code: string) {
    super('Read-only binding guard check stopped. Leave configuration and metadata unchanged.');
    this.name = 'BindingGuardTestFailure';
  }
}
interface GuardCase {
  label: string;
  patch: Record<string, unknown>;
  expectedCode: string;
}

async function expectInjectedRefusal(testNumber: number, test: GuardCase): Promise<void> {
  let injections = 0;
  const probe: EvidenceDatabaseProbe = {
    async query(sql: string) {
      const result = await db.query(sql);
      if (!/FROM\s+public\.accident_evidence_storage_namespace\s+n\b/i.test(sql)) {
        return { rows: result.rows };
      }
      if (!Array.isArray(result.rows) || result.rows.length !== 1) {
        throw new BindingGuardTestFailure('REAL_NAMESPACE_BASELINE_CHANGED');
      }
      injections += 1;
      // Clone the response row; never mutate the driver result or database.
      return { rows: [{ ...result.rows[0], ...test.patch }] };
    }
  };
  let observedCode: string | undefined;
  try { await inspectAccidentEvidenceTestBinding(probe); }
  catch (error) {
    if (!(error instanceof EvidenceStorageConfigurationFailure)) {
      throw new BindingGuardTestFailure('UNEXPECTED_INJECTED_TEST_ERROR_TYPE');
    }
    observedCode = error.code;
  }
  if (injections !== 1 || observedCode !== test.expectedCode) {
    console.error(`FailedCase=${test.label}`);
    throw new BindingGuardTestFailure('EXPECTED_INJECTED_REFUSAL_NOT_OBSERVED');
  }
  console.log(`PASS ${testNumber}: ${test.label} rejected (${test.expectedCode})`);
}

async function main(): Promise<void> {
  const watchdog = setTimeout(() => {
    console.error('FAIL: READ_ONLY_BINDING_GUARD_TEST_TIMEOUT. Do not change or reinitialize the root.');
    process.exit(1);
  }, 180000);
  console.log('BINDING GUARD CHECKS: read-only; faults injected into response copies only.');
  try {
    if (process.argv.length !== 2) throw new BindingGuardTestFailure('NO_TEST_ARGUMENTS_EXPECTED');
    const before = await inspectAccidentEvidenceTestBinding(db);
    if (!before.bindingVerified || before.evidenceStorageEnabled !== false) {
      throw new BindingGuardTestFailure('REAL_BINDING_BASELINE_INVALID');
    }
    console.log(`Database=${before.databaseName}`);
    console.log('PASS 1: real bound test root accepted; uploads remain disabled');
    let differentNamespace = randomUUID();
    while (differentNamespace === before.namespaceId) differentNamespace = randomUUID();
    const cases: GuardCase[] = [
      {
        label: 'injected different namespace',
        patch: { namespace_id: differentNamespace },
        expectedCode: 'EVIDENCE_BINDING_NAMESPACE_MISMATCH'
      },
      {
        label: 'injected non-test deployment scope',
        patch: { deployment_scope: 'WORKING' },
        expectedCode: 'EVIDENCE_NAMESPACE_INVALID'
      },
      {
        label: 'injected wrong database identity',
        patch: { actual_database: 'police_app' },
        expectedCode: 'EVIDENCE_NAMESPACE_INVALID'
      },
      {
        label: 'injected missing enabled namespace guards',
        patch: { enabled_guard_count: 0 },
        expectedCode: 'EVIDENCE_NAMESPACE_INVALID'
      },
      {
        label: 'injected non-origin replication role',
        patch: { replication_role: 'replica' },
        expectedCode: 'EVIDENCE_NAMESPACE_INVALID'
      }
    ];
    for (let i = 0; i < cases.length; i += 1) await expectInjectedRefusal(i + 2, cases[i]);
    const after = await inspectAccidentEvidenceTestBinding(db);
    if (after.rootPath !== before.rootPath || after.databaseName !== before.databaseName
      || after.namespaceId !== before.namespaceId || after.bindingId !== before.bindingId
      || after.manifestSha256 !== before.manifestSha256 || !after.bindingVerified
      || after.evidenceStorageEnabled !== false) {
      throw new BindingGuardTestFailure('ORIGINAL_BINDING_CHANGED_AFTER_CHECKS');
    }
    console.log('PASS 7: fresh real inspection accepted; original binding identity and metadata hash unchanged');
    console.log('ALL 7 READ_ONLY_BINDING_GUARD_CHECKS_PASSED');
    console.log('INJECTION TESTS ONLY: NO ACTUAL DATABASE SWITCH, TRIGGER DISABLING OR REPLICATION-ROLE CHANGE.');
    console.log('NO INITIALIZATION, FILE WRITES, PERMISSION CHANGES OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure || error instanceof BindingGuardTestFailure) {
      console.error(`FAIL: ${error.code}`);
    } else console.error('FAIL: UNEXPECTED_READ_ONLY_BINDING_GUARD_FAILURE. Do not paste raw errors or connection settings.');
    console.error('Leave metadata, permissions and database settings unchanged pending review.');
  } finally {
    try { await db.end(); }
    catch { process.exitCode = 1; console.error('FAIL: STANDALONE_DATABASE_POOL_CLOSE_FAILED'); }
    clearTimeout(watchdog);
  }
}

if (require.main === module) {
  void main().catch(() => {
    process.exitCode = 1;
    console.error('FAIL: UNEXPECTED_STANDALONE_BINDING_GUARD_FAILURE');
  });
}
