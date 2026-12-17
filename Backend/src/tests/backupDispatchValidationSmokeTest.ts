// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1. Pure mock input checks only.
import { strict as assert } from 'node:assert';
import {backupDispatchChange,backupDispatchPage,backupNext} from '../services/backupDispatchContract';
const id='33333333-3333-4333-8333-333333333333';
const assign=()=>({action:'ASSIGN',expectedStatus:'OPEN',expectedVersion:0,reason:'Synthetic validation only',officerId:id,unitId:null,etaMinutes:10,acceptLegacyReplacement:false});
const status=()=>({action:'STATUS',expectedStatus:'OPEN',expectedVersion:0,reason:'Synthetic validation only',nextStatus:'ACKNOWLEDGED'});
const tests:Array<readonly[string,()=>void]>=[
 ['officer, unit or both accepted',()=>{for(const v of [assign(),{...assign(),officerId:null,unitId:id},{...assign(),unitId:id}])assert.ok(backupDispatchChange.safeParse(v).success);}],
 ['no assignee refused',()=>assert.ok(!backupDispatchChange.safeParse({...assign(),officerId:null}).success)],
 ['ETA null, zero and bound accepted',()=>{for(const etaMinutes of [null,0,1440])assert.ok(backupDispatchChange.safeParse({...assign(),etaMinutes}).success);}],
 ['invalid ETA refused',()=>{for(const etaMinutes of [-1,1441,1.5,'10',Infinity])assert.ok(!backupDispatchChange.safeParse({...assign(),etaMinutes}).success);}],
 ['invalid revisions refused',()=>{for(const expectedVersion of [-1,2147483646,1.5,'0'])assert.ok(!backupDispatchChange.safeParse({...assign(),expectedVersion}).success);}],
 ['reason bounds enforced',()=>{for(const reason of ['    ','1234','x'.repeat(2001)])assert.ok(!backupDispatchChange.safeParse({...assign(),reason}).success);}],
 ['bad or nil assignee refused',()=>{for(const officerId of ['bad','00000000-0000-0000-0000-000000000000'])assert.ok(!backupDispatchChange.safeParse({...assign(),officerId}).success);}],
 ['legacy replacement requires boolean',()=>assert.ok(!backupDispatchChange.safeParse({...assign(),acceptLegacyReplacement:'yes'}).success)],
 ['status carries no assignment or coordinates',()=>{assert.ok(backupDispatchChange.safeParse(status()).success);for(const key of ['assignedUnit','etaMinutes','responderLatitude','responderLongitude','officerId','actorId'])assert.ok(!backupDispatchChange.safeParse({...status(),[key]:1}).success);}],
 ['old simulation payload refused',()=>assert.ok(!backupDispatchChange.safeParse({assignedUnit:'Unit 12',etaMinutes:4,status:'EN_ROUTE',responderLatitude:1,responderLongitude:1}).success)],
 ['next-stage map ends at closed',()=>{assert.equal(backupNext.OPEN,'ACKNOWLEDGED');assert.equal(backupNext.ACKNOWLEDGED,'EN_ROUTE');assert.equal(backupNext.EN_ROUTE,'ARRIVED');assert.equal(backupNext.ARRIVED,'CLOSED');assert.equal(backupNext.CLOSED,undefined);}],
 ['page bounds and extra fields enforced',()=>{assert.ok(backupDispatchPage.safeParse({}).success);for(const v of [{limit:51},{offset:-1},{actorId:id}])assert.ok(!backupDispatchPage.safeParse(v).success);}]
];
assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-no-write-backup-dispatch-check');let n=0;for(const[label,test]of tests){test();console.log('PASS '+(++n)+': '+label);}assert.equal(n,12);
console.log('ALL 12 NO_WRITE_BACKUP_DISPATCH_CHECKS_PASSED');console.log('RealAuthorizationParentLocksVersionConflictsReceiptCompatibilityAndEtaPreservation=NOT_TESTED');
