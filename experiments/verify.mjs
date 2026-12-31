// Standalone receipt cross-check using Node's built-in OpenSSL-backed primitives.
import {readFileSync} from 'node:fs';
import {createPublicKey,verify,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const h=s=>Buffer.from(s,'hex'), bytes=a=>Buffer.from(JSON.stringify(a)),hash=b=>createHash('sha256').update(b).digest('hex');
const domain='P033-SIMULATION-v1';
const pub=(head,pk)=>createPublicKey({format:'der',type:'spki',key:h(head+pk)});
export function validate(r){
 const {output:o,tx:t,signed:b}=r;
 assert.equal(r.network,domain);
 assert.equal(b.record,'6c7490881778e61a13806f35224636ed12639407fe5b6672c9a6a7ec3426450a');
 assert.equal(b.recipient,'17C03C8360CB2496');
 assert.equal(o.value,5000000000);
 assert.equal(o.outpoint,'demo/'+hash(h(o.legacy))+'/0');
 assert.equal(o.priorCommitment,hash(h(b.credential)));
 assert.equal(t.changeTo,'Demo wallet');
 assert.ok(['Harbor','Orchard','Ridge'].includes(t.destination));
 assert.ok([t.amount,t.fee,t.change].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=o.value));
 assert.ok(t.amount>0&&t.fee>0&&t.amount+t.fee+t.change===o.value);
 const m=bytes([domain,'payment',o.outpoint,o.legacy,o.value,t.destination,t.amount,t.changeTo,t.change,t.fee]);
 const inventory=bytes([domain,'inventory',o.outpoint,o.legacy,o.value]);
 const ec=pub('3036301006072a8648ce3d020106052b8104000a032200',o.legacy);
 const pq=pub('308207b2300b0609608648016503040312038207a100',b.credential);
 assert.equal(hash(m),r.bodyHash);
 assert.ok(verify('sha256',m,{key:ec,dsaEncoding:'ieee-p1363'},h(b.legacySig)));
 assert.ok(verify(null,inventory,pq,h(b.certificate)));
 assert.ok(verify(null,m,pq,h(b.approval)));
 const packetHash=hash(bytes([m.toString('hex'),b.legacySig,b.record,b.recipient,b.credential,b.certificate]));
 for(const status of ['approved','other']){
  const own=status==='approved';
  assert.deepEqual(r[status],{legacy:true,registered:true,cert:true,approval:own,record:true,accept:[true,true,true,true,own],packetHash});
 }
 assert.deepEqual(r.withoutBinding,[false,false]);
 return true
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 validate(JSON.parse(readFileSync(process.argv[2],'utf8')));
 console.log('Valid synthetic receipt. Signatures and reported outcomes agree. No historical ownership established.')
}
