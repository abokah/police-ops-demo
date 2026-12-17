// NEW: Backend/src/services/accidentEvidenceWindowsAclInspectionService.ts
// Reusable READ-ONLY Windows TEST root/optional binding-file permission inspector.
// No mkdir, Set-Acl, writes, deletion, content reads, migrations or uploads.
// No inspection runs merely by importing this module. Pass the actual database pool.
// Calls existing configuration inspector before/after Windows ACL inspection.
// Root policy: current Windows user owner; protected DACL; exactly current user
// and SYSTEM explicit FullControl rules inheritable to child files/directories.
// Optional fixed binding file: same owner and two inherited FullControl rules.
// No caller-controlled filename/path is accepted for the optional file inspection.
// A root-only PASS does NOT validate any existing child file's permissions.
// Windows account is the Node process account, not an authenticated police officer.
// INTERNAL ONLY: returned paths must never be serialized/logged or sent to clients.
// This checks metadata/ACL at points in time; it is NOT a path-race defense,
// encryption check, cloud-sync check, malware scan or privileged-attacker protection.
// Database namespace/manifest comparison and crash consistency are separate work.
// Future binding/storage must call appropriate checks before each operation.
// No elevation, interactive shell or execution-policy bypass is requested.

import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  AccidentEvidenceStorageConfiguration,
  EvidenceDatabaseProbe,
  EvidenceStorageConfigurationFailure,
  inspectAccidentEvidenceStorageConfiguration
} from './accidentEvidenceStorageConfig';

// Fixed INTERNAL metadata filename for the forthcoming binding helper.
export const ACCIDENT_EVIDENCE_BINDING_FILENAME = 'accident-evidence-binding.json';

export interface EvidenceTestRootPrivacyInspection extends AccidentEvidenceStorageConfiguration {
  readonly rootExists: true;
  readonly needsExplicitInitialization: false;
  readonly windowsRootAclVerified: true;
  readonly bindingFileAclVerified: boolean;
}

const ACL_INSPECTOR = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
try {
  $data = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $root = [string]$data.root
  if ([string]::IsNullOrWhiteSpace($root)) { throw 'INVALID_INPUT' }
  $user = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
  if ($null -eq $user -or $user.Value -eq $system.Value) { throw 'UNSUPPORTED_IDENTITY' }
  $allowed = @($user.Value, $system.Value)
  $rootInheritance = [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
                     [Security.AccessControl.InheritanceFlags]::ObjectInherit

  # Check observable Windows reparse attributes on root and all ancestors.
  # Still point-in-time, not protection against replacement by a local attacker.
  $cursor = $root
  while (-not [string]::IsNullOrEmpty($cursor)) {
    $a = [IO.File]::GetAttributes($cursor)
    if (($a -band [IO.FileAttributes]::Directory) -eq 0 -or
        ($a -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'PATH_POLICY' }
    $parent = [IO.Directory]::GetParent($cursor)
    if ($null -eq $parent) { break }
    $cursor = $parent.FullName
  }

  function Assert-AclPolicy([string]$target, [bool]$isRoot) {
    $acl = Get-Acl -LiteralPath $target -ErrorAction Stop
    if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $user.Value) { throw 'OWNER_POLICY' }
    if ($isRoot -and -not $acl.AreAccessRulesProtected) { throw 'ROOT_INHERITANCE_POLICY' }
    if (-not $isRoot -and $acl.AreAccessRulesProtected) { throw 'FILE_INHERITANCE_POLICY' }
    $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
    $seen = @($rules | ForEach-Object { $_.IdentityReference.Value } | Sort-Object -Unique)
    if ($rules.Count -ne 2 -or $seen.Count -ne 2) { throw 'ACE_COUNT_POLICY' }
    $expectedInheritance = [Security.AccessControl.InheritanceFlags]::None
    if ($isRoot) { $expectedInheritance = $rootInheritance }
    foreach ($rule in $rules) {
      if ($allowed -notcontains $rule.IdentityReference.Value -or
          $rule.IsInherited -ne (-not $isRoot) -or
          $rule.AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow -or
          $rule.FileSystemRights -ne [Security.AccessControl.FileSystemRights]::FullControl -or
          $rule.InheritanceFlags -ne $expectedInheritance -or
          $rule.PropagationFlags -ne [Security.AccessControl.PropagationFlags]::None) { throw 'ACE_POLICY' }
    }
  }

  Assert-AclPolicy $root $true
  if ($data.inspectBindingFile -eq $true) {
    # Filename is a literal, not derived from untrusted stdin fields.
    $binding = [IO.Path]::Combine($root, 'accident-evidence-binding.json')
    $a = [IO.File]::GetAttributes($binding)
    if (($a -band [IO.FileAttributes]::Directory) -ne 0 -or
        ($a -band [IO.FileAttributes]::ReparsePoint) -ne 0 -or
        ($a -band [IO.FileAttributes]::Device) -ne 0) { throw 'BINDING_FILE_POLICY' }
    Assert-AclPolicy $binding $false
    [Console]::Out.WriteLine('TEST_ROOT_AND_BINDING_ACL_VERIFIED')
  } else {
    [Console]::Out.WriteLine('TEST_ROOT_ACL_VERIFIED')
  }
  exit 0
} catch {
  [Console]::Error.WriteLine('WINDOWS_TEST_EVIDENCE_ACL_INSPECTION_FAILED')
  exit 1
}
`;

function failure(code: string): EvidenceStorageConfigurationFailure {
  return new EvidenceStorageConfigurationFailure(
    code,
    'Private test-root access rules could not be verified; evidence storage remains disabled. No permission repair was requested.'
  );
}

function inspectWindowsPermissions(root: string, inspectBindingFile: boolean): Promise<void> {
  const windows = process.env.SystemRoot;
  if (!windows || !/^[a-z]:[\\/]/i.test(windows)) throw failure('EVIDENCE_WINDOWS_ACL_INSPECTOR_UNAVAILABLE');
  const executable = path.win32.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const expected = inspectBindingFile ? 'TEST_ROOT_AND_BINDING_ACL_VERIFIED' : 'TEST_ROOT_ACL_VERIFIED';
  return new Promise((resolve, reject) => {
    const child = spawn(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', ACL_INSPECTOR], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 15000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      if (output.length < 4096) output += chunk.slice(0, 4096 - output.length);
    });
    child.stderr.resume(); // Never forward raw errors/private paths to callers.
    child.stdin.on('error', () => { /* close/error produces the sanitized result */ });
    child.once('error', () => {
      clearTimeout(timer);
      reject(failure('EVIDENCE_WINDOWS_ACL_INSPECTOR_START_FAILED'));
    });
    child.once('close', code => {
      clearTimeout(timer);
      if (!timedOut && code === 0 && output.trim() === expected) resolve();
      else reject(failure(timedOut ? 'EVIDENCE_WINDOWS_ACL_INSPECTION_TIMEOUT' : 'EVIDENCE_WINDOWS_ACL_POLICY_FAILED'));
    });
    child.stdin.end(JSON.stringify({ root, inspectBindingFile }), 'utf8');
  });
}

export async function inspectAccidentEvidenceTestRootPrivacy(
  database: EvidenceDatabaseProbe,
  inspectBindingFile = false
): Promise<EvidenceTestRootPrivacyInspection> {
  if (typeof inspectBindingFile !== 'boolean') throw failure('EVIDENCE_WINDOWS_ACL_ARGUMENT_INVALID');
  const before = await inspectAccidentEvidenceStorageConfiguration(database);
  if (!before.rootExists) {
    throw new EvidenceStorageConfigurationFailure(
      'EVIDENCE_TEST_ROOT_NOT_INITIALIZED',
      'The dedicated test root must be explicitly initialized before privacy inspection; no directory was created.'
    );
  }
  await inspectWindowsPermissions(before.rootPath, inspectBindingFile);
  const after = await inspectAccidentEvidenceStorageConfiguration(database);
  if (!after.rootExists || after.rootPath !== before.rootPath) throw failure('EVIDENCE_TEST_ROOT_CHANGED_DURING_INSPECTION');
  return Object.freeze({
    ...after,
    rootExists: true as const,
    needsExplicitInitialization: false as const,
    windowsRootAclVerified: true as const,
    bindingFileAclVerified: inspectBindingFile
  });
}
