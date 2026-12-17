// Standalone in-memory admission regression; no DB/network/evidence operations.
import {strict as assert} from 'node:assert';
import sharp from 'sharp';
import {acquireAccidentPhotoProcessingSlot,AccidentPhotoValidationFailure} from '../services/accidentPhotoValidationService';
async function invalid(run:()=>Promise<unknown>){await assert.rejects(run,(e:unknown)=>e instanceof AccidentPhotoValidationFailure&&e.code==='INVALID_VALIDATION_STATE');}
async function main(){
 assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-no-write-admission-reuse-check');
 const bytes=await sharp({create:{width:4,height:4,channels:3,background:{r:20,g:60,b:100}}}).png().toBuffer();
 const slot=acquireAccidentPhotoProcessingSlot();let first:Buffer|undefined,second:Buffer|undefined;
 try{
  await invalid(()=>slot.validateStored(bytes));console.log('PASS 1: stored decode cannot precede initial validation');
  const a=await slot.validate(bytes);first=a.bytes;assert.equal(a.mimeType,'image/png');console.log('PASS 2: initial generated PNG validates');
  assert.throws(()=>acquireAccidentPhotoProcessingSlot(),(e:unknown)=>e instanceof AccidentPhotoValidationFailure&&e.code==='VALIDATION_BUSY');console.log('PASS 3: admission remains exclusive');
  const b=await slot.validateStored(bytes);second=b.bytes;assert.equal(a.sha256Hex,b.sha256Hex);assert.equal(a.width,b.width);assert.equal(a.height,b.height);console.log('PASS 4: stored decode reuses held admission and matches original');
  await invalid(()=>slot.validateStored(bytes));await invalid(()=>slot.validate(bytes));console.log('PASS 5: further decoding is refused');
 }finally{slot.release();bytes.fill(0);first?.fill(0);second?.fill(0);}
 await invalid(()=>slot.validateStored(Buffer.alloc(1)));const fresh=acquireAccidentPhotoProcessingSlot();fresh.release();console.log('PASS 6: closed scope refuses decode and admission is available again');
 console.log('ALL 6 NO_WRITE_ADMISSION_REUSE_CHECKS_PASSED');console.log('NO DATABASE, NETWORK OR EVIDENCE FILE OPERATIONS REQUESTED. UPLOADS REMAIN DISABLED.');
}
void main().catch(()=>{process.exitCode=1;console.error('FAIL: admission reuse check stopped. Do not enable uploads.');});
