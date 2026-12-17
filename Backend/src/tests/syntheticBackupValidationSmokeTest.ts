// SYNTHETIC_BACKUP_TEST_MVP_V1. Pure mock inputs, no DB/network/file/env writes.
import {strict as assert} from 'node:assert';
import {syntheticBackupBody,syntheticBackupInput,SYNTHETIC_BACKUP_NOTES,SYNTHETIC_LATITUDE,SYNTHETIC_LONGITUDE} from '../services/syntheticBackupContract';
const valid=()=>({submissionId:'22222222-2222-4222-8222-222222222222',clientCreatedAt:'2026-10-15T10:00:00.000Z',severity:'HIGH'});
const tests:Array<readonly[string,()=>void]>=[
 ['valid synthetic envelope accepted',()=>assert.ok(syntheticBackupBody.safeParse(valid()).success)],
 ['caller latitude refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),latitude:1}).success)],
 ['caller longitude refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),longitude:1}).success)],
 ['caller notes refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),notes:'override'}).success)],
 ['caller identity refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),officerId:valid().submissionId}).success)],
 ['invalid reference refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),submissionId:'bad'}).success)],
 ['nil reference refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),submissionId:'00000000-0000-0000-0000-000000000000'}).success)],
 ['invalid time refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),clientCreatedAt:'yesterday'}).success)],
 ['empty severity refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),severity:'  '}).success)],
 ['overlong severity refused',()=>assert.ok(!syntheticBackupBody.safeParse({...valid(),severity:'x'.repeat(101)}).success)],
 ['fixed fake coordinates and marker installed',()=>{const x=syntheticBackupInput(valid());assert.equal(x.latitude,SYNTHETIC_LATITUDE);assert.equal(x.longitude,SYNTHETIC_LONGITUDE);assert.notEqual(x.latitude,0);assert.notEqual(x.longitude,0);assert.equal(x.notes,SYNTHETIC_BACKUP_NOTES);assert.ok(x.notes.length<2000);}],
 ['original envelope retained and not mutated',()=>{const x=valid(),before=JSON.stringify(x),v=syntheticBackupInput(x);assert.equal(JSON.stringify(x),before);assert.equal(v.submissionId,x.submissionId);assert.equal(v.clientCreatedAt,x.clientCreatedAt);assert.equal(v.severity,x.severity);}]
];
assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-no-write-synthetic-backup-check');
let n=0;for(const[label,test]of tests){test();console.log('PASS '+(++n)+': '+label);}assert.equal(n,12);
console.log('ALL 12 NO_WRITE_SYNTHETIC_BACKUP_CHECKS_PASSED');console.log('RealDatabaseGatesAuthorizationReceiptReplayAndAlerts=NOT_TESTED');
