// NEW: Backend/src/tests/accidentEvidenceBindingCommand.ts
// STANDALONE operator command, WINDOWS / ISOLATED TEST ONLY. Never import into
// app.ts/routes. Use the same ordinary Windows account/terminal context as before.
// Compile first: npx.cmd tsc --noEmit
// Explicit metadata creation (ONCE, only after compilation succeeds):
// node -r ts-node/register src/tests/accidentEvidenceBindingCommand.ts --initialize-test-binding
// Later read-only verification (does NOT initialize/repair/rebind):
// node -r ts-node/register src/tests/accidentEvidenceBindingCommand.ts --inspect-test-binding
//
// Initialization creates only the fixed private JSON binding metadata, using the
// service's exclusive staging/publication checks. No images, uploads, SQL-row
// changes, directories or permission repairs. Existing/pending data is refused.
// No flag / wrong flag / extra arguments never initializes anything.
// A failure/time-out may leave metadata: STOP. Do not rerun initialization,
// delete files, change ACLs, disable guards or rebind automatically.
// Do NOT paste private paths, manifest contents, namespace/binding IDs or hashes.
// This command prints only sanitized status and closes this process's own pool.
// Metadata inspection is NOT tamper-proof evidence, clone isolation, encryption,
// cloud-sync exclusion, malware scanning or privileged/local-attacker protection.
// Do not use the earlier EMPTY-root acceptance script after binding: one metadata
// file is then expected. Use this command's --inspect-test-binding mode instead.

import { db } from '../config/db';
import { EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import {
  initializeAccidentEvidenceTestBinding,
  inspectAccidentEvidenceTestBinding
} from '../services/accidentEvidenceStorageBindingService';

type Mode = 'INITIALIZE_TEST_BINDING' | 'INSPECT_TEST_BINDING';

async function main(): Promise<void> {
  let initializationRequested = false;
  // Bounds this standalone process including database waiting/pool shutdown.
  // Does not terminate the running HTTP server. Never run in the server process.
  const watchdog = setTimeout(() => {
    console.error('FAIL: STANDALONE_BINDING_COMMAND_TIMEOUT');
    console.error('Leave test-root metadata untouched pending review. Do not rerun initialization.');
    process.exit(1);
  }, 120000);
  try {
    if (process.argv.length !== 3 || ![
      '--initialize-test-binding', '--inspect-test-binding'
    ].includes(process.argv[2])) {
      throw new EvidenceStorageConfigurationFailure(
        'EVIDENCE_BINDING_COMMAND_FLAG_REQUIRED',
        'Exactly one documented binding-command flag is required. No binding operation was requested.'
      );
    }
    initializationRequested = process.argv[2] === '--initialize-test-binding';
    const mode: Mode = initializationRequested ? 'INITIALIZE_TEST_BINDING' : 'INSPECT_TEST_BINDING';
    console.log(`Operation=${mode}`);
    const result = initializationRequested
      ? await initializeAccidentEvidenceTestBinding(db)
      : await inspectAccidentEvidenceTestBinding(db);
    if (result.bindingVerified !== true || result.evidenceStorageEnabled !== false) {
      throw new EvidenceStorageConfigurationFailure(
        'EVIDENCE_BINDING_COMMAND_RESULT_INVALID',
        'Expected metadata-only binding verification did not complete; uploads remain disabled.'
      );
    }
    console.log(`Database=${result.databaseName}`);
    console.log('DatabaseNamespaceAndNormalGuardState=PASS');
    console.log('NamespaceManifestMatch=PASS');
    console.log('RootAndBindingFileWindowsAcl=PASS');
    console.log('StrictSchemaBoundedUtf8AndSingleLinkFile=PASS');
    console.log('BindingOnlyDirectoryLayout=PASS');
    if (initializationRequested) {
      console.log('ExclusiveMetadataPublicationAndOriginalBytesIntegrity=PASS');
    }
    console.log(`BindingVerified=${result.bindingVerified}`);
    console.log(`EvidenceStorageEnabled=${result.evidenceStorageEnabled}`);
    console.log('EncryptionCloudSyncAndPrivilegedAttackerProtection=NOT_VERIFIED');
    console.log(initializationRequested
      ? 'METADATA_ONLY_EVIDENCE_BINDING_INITIALIZATION_PASSED'
      : 'READ_ONLY_EVIDENCE_BINDING_INSPECTION_PASSED');
    console.log('NO PHOTOS OR UPLOADS CREATED; NO APPLICATION DATABASE WRITES OR PERMISSION REPAIRS REQUESTED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else console.error('FAIL: UNEXPECTED_STANDALONE_BINDING_FAILURE. Do not paste raw errors or connection settings.');
    if (initializationRequested) {
      console.error('Initialization may have left metadata. STOP; leave it untouched and do not rerun initialization or delete/repair anything.');
    }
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
    console.error('FAIL: UNEXPECTED_BINDING_COMMAND_FAILURE. Leave metadata untouched pending review.');
  });
}
