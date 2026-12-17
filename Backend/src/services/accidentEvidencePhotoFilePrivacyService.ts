// NEW: Backend/src/services/accidentEvidencePhotoFilePrivacyService.ts
// READ-ONLY Windows / isolated-test photo-child permission foundation.
// No evidence operations run on import. No mkdir, file creation/content reads,
// writes, linking, deletion, Set-Acl, migrations or upload enablement.
// Future flat private-root layout: photo-<server attachment UUID>.png|jpg,
// or photo-<server attachment UUID>.pending.png|jpg while staging.
// UUID must be canonical lowercase v4 from a server-reserved SQL attachment ID;
// MIME must come from validated image/journal metadata, not a client filename.
// Passing this schema does NOT prove its UUID came from the database.
// Higher-level storage MUST authenticate/recheck current access, validate the
// bound database namespace/journal/lease, and match this identity before I/O.
// Existing binding-only inspector is NOT relaxed or replaced by this module.
// Root/binding ACLs are checked before and after the specific child inspection.
// No arbitrary filename, path, extension, subdirectory or shell text is accepted.
// STAGING may be zero bytes before writing; PUBLISHED must be non-empty.
// Both must be bounded ordinary single-link files, owned by this Windows user
// with ONLY inherited current-user and SYSTEM FullControl permissions.
// A PASS is point-in-time metadata/ACL only: NOT byte/hash/decoder verification,
// SQL authorization, authenticity, path-race prevention, encryption, cloud-sync
// exclusion, privileged/local-attacker protection or power-loss durability.
// INTERNAL ONLY: never serialize/log paths, filesystem IDs or raw native errors.

import path from 'node:path';
import type { BigIntStats } from 'node:fs';
import { lstat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { z } from 'zod';
import {
  EvidenceDatabaseProbe,
  EvidenceStorageConfigurationFailure
} from './accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestRootPrivacy } from './accidentEvidenceWindowsAclInspectionService';
import { ACCIDENT_PHOTO_MAX_BYTES } from './accidentPhotoValidationService';

const identitySchema = z.object({
  attachmentId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
  mimeType: z.enum(['image/jpeg', 'image/png']),
  phase: z.enum(['STAGING', 'PUBLISHED'])
}).strict();

export type AccidentEvidencePhotoFileIdentity = z.infer<typeof identitySchema>;

// INTERNAL snapshot only. Recheck opened-handle identity and actual bytes in
// future readers/writers; this observation is not a held file handle.
export interface AccidentEvidencePhotoFilePrivacyInspection {
  readonly filePath: string;
  readonly byteLength: number;
  readonly device: bigint;
  readonly inode: bigint;
  readonly phase: 'STAGING' | 'PUBLISHED';
  readonly photoFileAclVerified: true;
  readonly inspectionOnly: true;
  readonly evidenceStorageEnabled: false;
}

function fail(code: string): never {
  throw new EvidenceStorageConfigurationFailure(code,
    'Private test photo-file identity or access rules could not be verified. Leave files unchanged pending review; uploads remain disabled.');
}
function requireOrdinary(stat: BigIntStats, phase: AccidentEvidencePhotoFileIdentity['phase']): void {
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== BigInt(1)
    || stat.size < BigInt(phase === 'STAGING' ? 0 : 1)
    || stat.size > BigInt(ACCIDENT_PHOTO_MAX_BYTES)) {
    fail('EVIDENCE_PHOTO_FILE_METADATA_INVALID');
  }
}
function unchanged(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino && a.nlink === b.nlink
    && a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}

const PHOTO_ACL_INSPECTOR = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
try {
  $data = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $root = [string]$data.root
  $leaf = [string]$data.leaf
  if ([string]::IsNullOrWhiteSpace($root) -or
      $leaf -cnotmatch '^photo-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(\.pending)?\.(jpg|png)$') {
    throw 'IDENTITY_POLICY'
  }
  $target = [IO.Path]::Combine($root, $leaf)
  $attributes = [IO.File]::GetAttributes($target)
  if (($attributes -band [IO.FileAttributes]::Directory) -ne 0 -or
      ($attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0 -or
      ($attributes -band [IO.FileAttributes]::Device) -ne 0) { throw 'FILE_POLICY' }
  $user = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
  if ($null -eq $user -or $user.Value -eq $system.Value) { throw 'IDENTITY_POLICY' }
  $allowed = @($user.Value, $system.Value)
  $acl = Get-Acl -LiteralPath $target -ErrorAction Stop
  if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $user.Value -or
      $acl.AreAccessRulesProtected) { throw 'OWNER_INHERITANCE_POLICY' }
  $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
  $seen = @($rules | ForEach-Object { $_.IdentityReference.Value } | Sort-Object -Unique)
  if ($rules.Count -ne 2 -or $seen.Count -ne 2) { throw 'ACE_COUNT_POLICY' }
  foreach ($rule in $rules) {
    if ($allowed -notcontains $rule.IdentityReference.Value -or
        -not $rule.IsInherited -or
        $rule.AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow -or
        $rule.FileSystemRights -ne [Security.AccessControl.FileSystemRights]::FullControl -or
        $rule.InheritanceFlags -ne [Security.AccessControl.InheritanceFlags]::None -or
        $rule.PropagationFlags -ne [Security.AccessControl.PropagationFlags]::None) { throw 'ACE_POLICY' }
  }
  [Console]::Out.WriteLine('TEST_PHOTO_FILE_ACL_VERIFIED')
  exit 0
} catch {
  [Console]::Error.WriteLine('TEST_PHOTO_FILE_ACL_INSPECTION_FAILED')
  exit 1
}
`;

function inspectPhotoPermissions(root: string, leaf: string): Promise<void> {
  const windows = process.env.SystemRoot;
  if (!windows || !/^[a-z]:[\\/]/i.test(windows)) fail('EVIDENCE_PHOTO_ACL_INSPECTOR_UNAVAILABLE');
  const executable = path.win32.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return new Promise((resolve, reject) => {
    const child = spawn(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', PHOTO_ACL_INSPECTOR], {
      windowsHide: true, stdio: ['pipe', 'pipe', 'pipe']
    });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 15000);
    const error = (code: string) => new EvidenceStorageConfigurationFailure(code,
      'Private test photo-file Windows permissions could not be verified. No permission repair was requested.');
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      if (output.length < 4096) output += chunk.slice(0, 4096 - output.length);
    });
    child.stderr.resume(); // Do not disclose child diagnostics or private paths.
    child.stdin.on('error', () => { /* close/error gives sanitized failure */ });
    child.once('error', () => {
      clearTimeout(timer);
      reject(error('EVIDENCE_PHOTO_ACL_INSPECTOR_START_FAILED'));
    });
    child.once('close', code => {
      clearTimeout(timer);
      if (!timedOut && code === 0 && output.trim() === 'TEST_PHOTO_FILE_ACL_VERIFIED') resolve();
      else reject(error(timedOut ? 'EVIDENCE_PHOTO_ACL_INSPECTION_TIMEOUT' : 'EVIDENCE_PHOTO_ACL_POLICY_FAILED'));
    });
    child.stdin.end(JSON.stringify({ root, leaf }), 'utf8');
  });
}

export async function inspectAccidentEvidencePhotoFilePrivacy(
  database: EvidenceDatabaseProbe,
  identity: AccidentEvidencePhotoFileIdentity
): Promise<AccidentEvidencePhotoFilePrivacyInspection> {
  try {
    const parsed = identitySchema.safeParse(identity);
    if (!parsed.success) fail('EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    const value = parsed.data;
    const extension = value.mimeType === 'image/jpeg' ? 'jpg' : 'png';
    const leaf = `photo-${value.attachmentId}${value.phase === 'STAGING' ? '.pending' : ''}.${extension}`;
    const root = await inspectAccidentEvidenceTestRootPrivacy(database, true);
    const filename = path.win32.join(root.rootPath, leaf);
    if (path.win32.dirname(filename).toLowerCase() !== root.rootPath.toLowerCase()) {
      fail('EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    }
    let before: BigIntStats;
    try { before = await lstat(filename, { bigint: true }); }
    catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') fail('EVIDENCE_PHOTO_FILE_MISSING');
      throw error;
    }
    requireOrdinary(before, value.phase);
    await inspectPhotoPermissions(root.rootPath, leaf);
    const afterRoot = await inspectAccidentEvidenceTestRootPrivacy(database, true);
    const after = await lstat(filename, { bigint: true });
    requireOrdinary(after, value.phase);
    if (afterRoot.rootPath !== root.rootPath || !unchanged(before, after)) {
      fail('EVIDENCE_PHOTO_FILE_CHANGED_DURING_INSPECTION');
    }
    return Object.freeze({
      filePath: filename, byteLength: Number(after.size), device: after.dev, inode: after.ino,
      phase: value.phase, photoFileAclVerified: true as const,
      inspectionOnly: true as const, evidenceStorageEnabled: false as const
    });
  } catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) throw error;
    fail('EVIDENCE_PHOTO_FILE_PRIVACY_INSPECTION_FAILED');
  }
}
