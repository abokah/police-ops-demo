import type { PoolClient } from 'pg';
import { assertDeploymentScope } from './deploymentScope';

// Fixed reference-only SQL. Caller owns the existing transaction and client.
type ReferenceLockKind = 'BACKUP_SEVERITY' | 'VIOLATION' | 'UNIT_ID' | 'UNIT_NAME';
const referenceSql = Object.freeze({
  BACKUP_SEVERITY: Object.freeze({ local: `SELECT code
       FROM backup_severity_lookup
       WHERE code = $1
         AND active = TRUE
       FOR SHARE`, beta: "SELECT code FROM private_beta.lock_backup_severity($1::text)" }),
  VIOLATION: Object.freeze({ local: `SELECT code,
              default_fine_amount::text AS fine_amount,
              currency
       FROM violation_codes
       WHERE code = $1 AND active = TRUE
       FOR SHARE`, beta: "SELECT code,fine_amount,currency FROM private_beta.lock_violation_settings($1::text)" }),
  UNIT_ID: Object.freeze({ local: 'SELECT id FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE', beta: "SELECT id FROM private_beta.lock_dispatch_unit($1::uuid)" }),
  UNIT_NAME: Object.freeze({ local: 'SELECT unit_name FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE', beta: "SELECT unit_name FROM private_beta.lock_dispatch_unit($1::uuid)" })
});

export async function requireReferenceLookupScope(client: PoolClient) {
  try {
    const scope = await assertDeploymentScope(client);
    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') throw new Error('INVALID_REFERENCE_SCOPE');
    return scope;
  } catch {
    const failure = new Error("Reference lookup requires reviewed deployment scope.");
    Object.assign(failure, { status: 503 });
    throw failure;
  }
}

export async function reviewedReferenceLockSql(client: PoolClient, kind: ReferenceLockKind): Promise<string> {
  if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(referenceSql, kind)) {
    throw new Error("Reference lookup requires reviewed deployment scope.");
  }
  const scope = await requireReferenceLookupScope(client);
  return scope.mode === 'LOCAL_TEST' ? referenceSql[kind].local : referenceSql[kind].beta;
}
