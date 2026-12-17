// NEW: Backend/src/tests/accidentEvidencePrivacyInspection.ts
// STANDALONE READ-ONLY Windows evidence TEST-root acceptance check.
// Never import into app.ts/routes. Run from Backend only after compilation:
// node -r ts-node/register src/tests/accidentEvidencePrivacyInspection.ts
// Uses the actual database pool + reusable configuration/Windows ACL inspectors.
// Requires already initialized EMPTY test root; does not repair or create it.
// Reads directory-entry metadata only, not file/image content. Names not printed.
// Binding file is NOT created or inspected yet. No application database writes,
// permission changes, migrations, uploads or deletion are requested.
// No private paths, SIDs, database URLs, credentials or raw errors are printed.
// PASS is point-in-time root acceptance, not encryption/cloud-sync/security proof.
// This separate process closes its own pool, not the running HTTP server's pool.

import { readdir } from 'node:fs/promises';
import { db } from '../config/db';
import { EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestRootPrivacy } from '../services/accidentEvidenceWindowsAclInspectionService';

async function main(): Promise<void> {
  const watchdog = setTimeout(() => {
    console.error('FAIL: READ_ONLY_PRIVACY_INSPECTION_TIMEOUT. No initialization was requested.');
    process.exit(1);
  }, 35000);
  console.log('EVIDENCE ROOT PRIVACY INSPECTION: read-only; no binding or uploads.');
  try {
    const result = await inspectAccidentEvidenceTestRootPrivacy(db, false);
    if (!result.rootExists || !result.windowsRootAclVerified || result.bindingFileAclVerified !== false) {
      throw new EvidenceStorageConfigurationFailure(
        'EVIDENCE_ROOT_INSPECTION_STATE_INVALID',
        'Expected root-only privacy inspection did not complete; no writes were requested.'
      );
    }
    const entries = await readdir(result.rootPath);
    if (entries.length !== 0) {
      throw new EvidenceStorageConfigurationFailure(
        'EVIDENCE_TEST_ROOT_NOT_EMPTY',
        'This acceptance stage requires an empty test root. Leave unexpected entries untouched pending review.'
      );
    }
    console.log(`Database=${result.databaseName}`);
    console.log(`RootExists=${result.rootExists}`);
    console.log(`WindowsRootAclVerified=${result.windowsRootAclVerified}`);
    console.log(`RootEntryCount=${entries.length}`);
    console.log(`BindingFileAclChecked=${result.bindingFileAclVerified}`);
    console.log('DatabaseFilesystemBinding=NOT_CREATED');
    console.log('EncryptionCloudSyncAndPrivilegedAttackerProtection=NOT_VERIFIED');
    console.log('READ_ONLY_EVIDENCE_ROOT_PRIVACY_INSPECTION_PASSED');
    console.log('NO EVIDENCE FILES CREATED, PERMISSIONS CHANGED OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else console.error('FAIL: UNEXPECTED_READ_ONLY_PRIVACY_INSPECTION_FAILURE. Do not paste raw errors or connection settings.');
  } finally {
    try { await db.end(); }
    catch {
      process.exitCode = 1;
      console.error('FAIL: STANDALONE_DATABASE_POOL_CLOSE_FAILED');
    }
    clearTimeout(watchdog);
  }
}

if (require.main === module) {
  void main().catch(() => {
    process.exitCode = 1;
    console.error('FAIL: UNEXPECTED_STANDALONE_PRIVACY_INSPECTION_FAILURE');
  });
}
