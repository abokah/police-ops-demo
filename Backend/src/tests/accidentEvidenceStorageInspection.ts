// NEW: Backend/src/tests/accidentEvidenceStorageInspection.ts
// STANDALONE, READ-ONLY operator check. Never import into app.ts or routes.
// Run from Backend with: node -r ts-node/register src/tests/accidentEvidenceStorageInspection.ts
// Requires compiled env.ts and accidentEvidenceStorageConfig.ts, plus private .env.
// Queries actual database identity only; no migrations or application-row changes.
// Inspects existing directories/ancestors; never creates folders or evidence files.
// No private path, connection URL, credential, token or raw error is printed.
// A PASS is configuration inspection only: not ACL/privacy/encryption/write tests.
// This separate process closes its own pool; do not run inside the HTTP server.

import { db } from '../config/db';
import {
  EvidenceStorageConfigurationFailure,
  inspectAccidentEvidenceStorageConfiguration
} from '../services/accidentEvidenceStorageConfig';

// Bound operator waiting, including a stalled connection or pool shutdown.
// This terminates THIS standalone inspection process, not the running backend.
const watchdog = setTimeout(() => {
  console.error('FAIL: READ_ONLY_INSPECTION_TIMEOUT. No evidence initialization was requested.');
  process.exit(1);
}, 30000);

async function main(): Promise<void> {
  console.log('EVIDENCE STORAGE INSPECTION: read-only; no initialization or uploads.');
  try {
    const result = await inspectAccidentEvidenceStorageConfiguration(db);
    console.log(`Database=${result.databaseName}`);
    console.log('DedicatedTestPathAndRepositorySeparation=PASS');
    console.log('ObservableLinkAndCanonicalPathChecks=PASS');
    console.log(`RootExists=${result.rootExists}`);
    console.log(`InitializationNeeded=${result.needsExplicitInitialization}`);
    console.log(`InspectionOnly=${result.inspectionOnly}`);
    console.log('WindowsACLPrivacyEncryptionAndCloudSync=NOT_VERIFIED');
    console.log('READ_ONLY_EVIDENCE_CONFIGURATION_INSPECTION_PASSED');
    console.log('NO DIRECTORY OR EVIDENCE-FILE CREATION WAS REQUESTED BY THIS SCRIPT.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      // These codes/messages are deliberately sanitized by the inspector.
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else {
      console.error('FAIL: Unexpected inspection failure. Do not paste connection settings or raw errors.');
    }
  } finally {
    try {
      await db.end();
    } catch {
      process.exitCode = 1;
      console.error('FAIL: The standalone database pool did not close cleanly.');
    }
    clearTimeout(watchdog);
  }
}

void main().catch(() => {
  clearTimeout(watchdog);
  process.exitCode = 1;
  console.error('FAIL: Unexpected standalone inspection failure. No evidence initialization was requested.');
});
