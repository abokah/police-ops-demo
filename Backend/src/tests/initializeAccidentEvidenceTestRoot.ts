// NEW: Backend/src/tests/initializeAccidentEvidenceTestRoot.ts
// Standalone Windows TEST initializer. Never import into app.ts or routes.
// First compile: npx.cmd tsc --noEmit
// Later, explicitly run from Backend:
// node -r ts-node/register src/tests/initializeAccidentEvidenceTestRoot.ts --initialize-empty-test-root
// Creates ONLY the previously absent, empty dedicated test directory.
// Verifies actual database identity using the existing configuration inspector.
// Native exclusive creation supplies a protected DACL at creation: current
// Windows user + SYSTEM, inheritable FullControl. Never changes existing ACLs.
// No photo/manifest files, migrations, application-row changes or uploads.
// Database/installation binding is NOT implemented by this initializer.
// ACL inspection is not encryption, cloud-sync exclusion, or local/privileged
// attacker protection. Future storage must recheck policy and handle consistency.
// Failure can leave an empty directory: never automatically delete or reuse it.
// No private paths, SIDs, credentials, tokens or raw errors are printed.
// No elevation or PowerShell execution-policy bypass is requested.

import path from 'node:path';
import { spawn } from 'node:child_process';
import { db } from '../config/db';
import {
  EvidenceStorageConfigurationFailure,
  inspectAccidentEvidenceStorageConfiguration
} from '../services/accidentEvidenceStorageConfig';

class InitializationFailure extends Error {
  constructor(readonly code: string) {
    super('Test initialization stopped; evidence storage remains disabled.');
    this.name = 'InitializationFailure';
  }
}

// The validated private path arrives as UTF-8 JSON on stdin, never interpolated
// into executable code. Child runs under the same Windows account as Node.
const INITIALIZER = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
try {
  $data = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $root = [string]$data.root
  if ([string]::IsNullOrWhiteSpace($root)) { throw 'INVALID_INPUT' }
  if ([IO.Directory]::Exists($root) -or [IO.File]::Exists($root)) { throw 'ALREADY_EXISTS' }
  $cursor = [IO.Path]::GetDirectoryName($root)
  while (-not [string]::IsNullOrEmpty($cursor)) {
    $a = [IO.File]::GetAttributes($cursor)
    if (($a -band [IO.FileAttributes]::Directory) -eq 0 -or
        ($a -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'ANCESTOR_POLICY' }
    $parent = [IO.Directory]::GetParent($cursor)
    if ($null -eq $parent) { break }
    $cursor = $parent.FullName
  }
  $user = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
  if ($null -eq $user -or $user.Value -eq $system.Value) { throw 'OPERATOR_IDENTITY' }
  $inherit = [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
             [Security.AccessControl.InheritanceFlags]::ObjectInherit
  $security = [Security.AccessControl.DirectorySecurity]::new()
  $security.SetAccessRuleProtection($true, $false)
  $security.SetOwner($user)
  foreach ($sid in @($user, $system)) {
    $security.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
      $sid, [Security.AccessControl.FileSystemRights]::FullControl, $inherit,
      [Security.AccessControl.PropagationFlags]::None,
      [Security.AccessControl.AccessControlType]::Allow
    ))
  }
  # CreateDirectoryW refuses existing targets. ACL is supplied atomically during
  # creation, avoiding an initially inherited create-then-SetAcl exposure window.
  # Ancestor inspection is still point-in-time, not a local-attacker race defense.
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class EvidenceEmptyRootNative {
  [StructLayout(LayoutKind.Sequential)] public struct Attributes {
    public uint Length;
    public IntPtr Descriptor;
    [MarshalAs(UnmanagedType.Bool)] public bool InheritHandle;
  }
  [DllImport("kernel32.dll", EntryPoint="CreateDirectoryW", CharSet=CharSet.Unicode,
    ExactSpelling=true, SetLastError=true)]
  [return: MarshalAs(UnmanagedType.Bool)]
  public static extern bool CreateDirectory(string path, ref Attributes attributes);
}
'@
  $binary = $security.GetSecurityDescriptorBinaryForm()
  $pin = [Runtime.InteropServices.GCHandle]::Alloc($binary, [Runtime.InteropServices.GCHandleType]::Pinned)
  try {
    $native = [EvidenceEmptyRootNative+Attributes]::new()
    $native.Length = [uint32][Runtime.InteropServices.Marshal]::SizeOf([type][EvidenceEmptyRootNative+Attributes])
    $native.Descriptor = $pin.AddrOfPinnedObject()
    $native.InheritHandle = $false
    if (-not [EvidenceEmptyRootNative]::CreateDirectory($root, [ref]$native)) { throw 'EXCLUSIVE_CREATION_FAILED' }
  } finally {
    if ($pin.IsAllocated) { $pin.Free() }
  }
  $a = [IO.File]::GetAttributes($root)
  if (($a -band [IO.FileAttributes]::Directory) -eq 0 -or
      ($a -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'ROOT_POLICY' }
  $acl = Get-Acl -LiteralPath $root -ErrorAction Stop
  if (-not $acl.AreAccessRulesProtected -or
      $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $user.Value) { throw 'OWNER_DACL_POLICY' }
  $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
  $allowed = @($user.Value, $system.Value)
  $seen = @($rules | ForEach-Object { $_.IdentityReference.Value } | Sort-Object -Unique)
  if ($rules.Count -ne 2 -or $seen.Count -ne 2) { throw 'ACE_COUNT' }
  foreach ($rule in $rules) {
    if ($rule.IsInherited -or $allowed -notcontains $rule.IdentityReference.Value -or
        $rule.AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow -or
        $rule.FileSystemRights -ne [Security.AccessControl.FileSystemRights]::FullControl -or
        $rule.InheritanceFlags -ne $inherit -or
        $rule.PropagationFlags -ne [Security.AccessControl.PropagationFlags]::None) { throw 'ACE_POLICY' }
  }
  if (@([IO.Directory]::EnumerateFileSystemEntries($root)).Count -ne 0) { throw 'ROOT_NOT_EMPTY' }
  [Console]::Out.WriteLine('EMPTY_TEST_ROOT_CREATED_AND_ACL_VERIFIED')
  exit 0
} catch {
  [Console]::Error.WriteLine('INITIALIZATION_STOPPED_LEAVE_ROOT_UNUSED_PENDING_REVIEW')
  exit 1
}
`;

function createEmptyRoot(root: string): Promise<void> {
  const windows = process.env.SystemRoot;
  if (!windows || !/^[a-z]:[\\/]/i.test(windows)) throw new InitializationFailure('POWERSHELL_UNAVAILABLE');
  const executable = path.win32.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return new Promise((resolve, reject) => {
    const child = spawn(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', INITIALIZER], {
      windowsHide: true, stdio: ['pipe', 'pipe', 'pipe']
    });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 25000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      if (output.length < 4096) output += chunk.slice(0, 4096 - output.length);
    });
    child.stderr.resume(); // Drain; never print raw potentially private errors.
    child.stdin.on('error', () => { /* close/error determines sanitized result */ });
    child.once('error', () => {
      clearTimeout(timer);
      reject(new InitializationFailure('POWERSHELL_START_FAILED'));
    });
    child.once('close', code => {
      clearTimeout(timer);
      if (!timedOut && code === 0 && output.trim() === 'EMPTY_TEST_ROOT_CREATED_AND_ACL_VERIFIED') resolve();
      else reject(new InitializationFailure(timedOut ? 'INITIALIZER_TIMEOUT' : 'WINDOWS_INITIALIZER_FAILED'));
    });
    child.stdin.end(JSON.stringify({ root }), 'utf8');
  });
}

async function main(): Promise<void> {
  let attempted = false;
  const watchdog = setTimeout(() => {
    console.error('FAIL: INITIALIZATION_TIMEOUT. Leave any test root unused pending review.');
    process.exit(1);
  }, 45000);
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--initialize-empty-test-root') {
      throw new InitializationFailure('EXPLICIT_INITIALIZATION_FLAG_REQUIRED');
    }
    const before = await inspectAccidentEvidenceStorageConfiguration(db);
    if (before.rootExists) throw new InitializationFailure('ROOT_ALREADY_EXISTS_NO_CHANGES_ALLOWED');
    attempted = true;
    await createEmptyRoot(before.rootPath);
    const after = await inspectAccidentEvidenceStorageConfiguration(db);
    if (!after.rootExists || after.rootPath !== before.rootPath) throw new InitializationFailure('POST_CREATION_INSPECTION_FAILED');
    console.log(`Database=${after.databaseName}`);
    console.log('EmptyTestRootCreated=true');
    console.log('ProtectedDACLCurrentWindowsUserAndSystemOnly=PASS');
    console.log('CurrentWindowsUserOwnership=PASS');
    console.log('PostCreationPathInspection=PASS');
    console.log('DatabaseInstallationBinding=NOT_IMPLEMENTED');
    console.log('EncryptionCloudSyncAndPrivilegedAttackerProtection=NOT_VERIFIED');
    console.log('EMPTY_EVIDENCE_TEST_ROOT_INITIALIZATION_PASSED');
    console.log('NO PHOTO OR MANIFEST FILES CREATED; NO APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure || error instanceof InitializationFailure) console.error(`FAIL: ${error.code}`);
    else console.error('FAIL: UNEXPECTED_INITIALIZATION_FAILURE');
    if (attempted) console.error('Root may exist. Leave it unused; do not delete or repair permissions automatically.');
  } finally {
    try { await db.end(); }
    catch { process.exitCode = 1; console.error('FAIL: STANDALONE_DATABASE_POOL_CLOSE_FAILED'); }
    clearTimeout(watchdog);
  }
}

if (require.main === module) {
  void main().catch(() => {
    process.exitCode = 1;
    console.error('FAIL: UNEXPECTED_STANDALONE_INITIALIZATION_FAILURE');
  });
}
