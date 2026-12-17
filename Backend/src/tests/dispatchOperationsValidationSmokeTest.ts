// MOCK INPUTS ONLY. No DB/network/files/tokens/application operations.
import {strict as assert} from 'node:assert';
import {dispatchAssignment,dispatchAlertId,dispatchPaging} from '../services/dispatchOperationsSchemas';
const id='11111111-1111-4111-8111-111111111111';
const valid=()=>({expectedStatus:'OPEN',expectedVersion:0,officerId:id,unitId:null,etaMinutes:10,reason:'Synthetic dispatch validation'});
const checks:Array<readonly[string,()=>void]>=[
 ['officer-only assignment accepted',()=>assert.ok(dispatchAssignment.safeParse(valid()).success)],
 ['unit-only assignment accepted',()=>assert.ok(dispatchAssignment.safeParse({...valid(),officerId:null,unitId:id}).success)],
 ['officer and unit accepted',()=>assert.ok(dispatchAssignment.safeParse({...valid(),unitId:id}).success)],
 ['no assignee refused',()=>assert.ok(!dispatchAssignment.safeParse({...valid(),officerId:null}).success)],
 ['ETA null and explicit zero accepted',()=>{for(const etaMinutes of [null,0,1440])assert.ok(dispatchAssignment.safeParse({...valid(),etaMinutes}).success);}],
 ['invalid ETA refused',()=>{for(const etaMinutes of [-1,1441,1.5,'10',NaN,Infinity])assert.ok(!dispatchAssignment.safeParse({...valid(),etaMinutes}).success);}],
 ['invalid version refused',()=>{for(const expectedVersion of [-1,2147483646,1.5,'0'])assert.ok(!dispatchAssignment.safeParse({...valid(),expectedVersion}).success);}],
 ['blank and overlong reason refused',()=>{for(const reason of ['    ','1234','x'.repeat(2001)])assert.ok(!dispatchAssignment.safeParse({...valid(),reason}).success);}],
 ['nil and forged identities refused',()=>{for(const officerId of ['bad','00000000-0000-0000-0000-000000000000',1])assert.ok(!dispatchAssignment.safeParse({...valid(),officerId}).success);}],
 ['actor overrides refused',()=>{for(const key of ['actorId','role','updatedBy','requestId'])assert.ok(!dispatchAssignment.safeParse({...valid(),[key]:'override'}).success);}],
 ['alert IDs bounded to positive bigint',()=>{assert.ok(dispatchAlertId.safeParse('1').success);for(const v of ['0','01','-1','9223372036854775808','bad'])assert.ok(!dispatchAlertId.safeParse(v).success);}],
 ['queue kind and page bounds enforced',()=>{assert.ok(dispatchPaging.safeParse({kind:'help'}).success);for(const v of [{kind:'other'},{kind:'help',limit:51},{kind:'backup',offset:-1},{kind:'help',actorId:id}])assert.ok(!dispatchPaging.safeParse(v).success);}]
];
assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-no-write-dispatch-validation-check');
let n=0;for(const[label,test]of checks){test();console.log('PASS '+(++n)+': '+label);}assert.equal(n,12);
console.log('ALL 12 NO_WRITE_DISPATCH_VALIDATION_CHECKS_PASSED');
console.log('RealAuthorizationSQLAssignmentConflictsAlertDeliveryAndCitizenPrivacy=NOT_TESTED');
console.log('NO DATABASE, NETWORK, FILE OR APPLICATION OPERATIONS REQUESTED.');
