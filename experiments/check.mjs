import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {inspect,fixture,recipient} from './engine.mjs'
import {validate} from './verify.mjs'
import {ml_dsa65 as pq} from '@noble/post-quantum/ml-dsa.js'
import {bytesToHex} from '@noble/hashes/utils.js'
const f=fixture(),a=f.trial('Harbor',3e8),b=f.trial('Orchard',3e8),c=f.trial('Harbor',3e8+1),d=f.trial('Harbor',3e8,1001)
const {output:o,tx:t,signed:s}=a
const when=(bundle,tx=t,out=o)=>inspect(out,tx,bundle)
const tests=[]
function test(label,ok){assert.ok(ok,label);tests.push(label);console.log('PASS',label)}
test('Exhibit prefix matches the published recipient ID',recipient==='17C03C8360CB2496')
test('Node independently verifies three signatures and the reported decisions',validate(a))
test('The legacy and public evidence bytes are identical in both cases',a.approved.packetHash===a.other.packetHash)
test('All five rules permit the approved payment',a.approved.accept.every(Boolean))
test('The first four rules also permit the legacy-only claimant with public evidence',a.other.accept.slice(0,4).every(Boolean))
test('Requiring the extra approval rejects the legacy-only claimant',!a.other.accept[4])
test('Without any trusted binding the strict policy rejects both cases',a.withoutBinding.join()==='false,false')
test('The owner still supplies a genuine signature when the binding is missing',a.approved.approval&&!a.withoutBinding[0])
test('Changing the PDF digest fails the record check',!when({...s,record:'0'.repeat(64)}).accept[1])
test('Changing the stated recipient fails the record check',!when({...s,recipient:'0000000000000000'}).accept[1])
test('Corrupting the legacy signature fails every policy',!when({...s,legacySig:'00'.repeat(64)}).accept.some(Boolean))
test('A substitute public key does not match the prior commitment',!when({...s,credential:bytesToHex(pq.keygen().publicKey)}).registered)
test('A missing commitment rejects even a valid independent signature',!when(s,t,{...o,priorCommitment:null}).accept[4])
test('An inventory certificate cannot approve a payment',!when({...s,approval:s.certificate}).accept[4])
test('A payment signature cannot replace the inventory certificate',!when({...s,certificate:s.approval}).accept[4])
test('Changing the outpoint invalidates the inventory and payment',!when(s,t,{...o,outpoint:'demo/'+'1'.repeat(64)+'/0'}).cert&&!when(s,t,{...o,outpoint:'demo/'+'1'.repeat(64)+'/0'}).approval)
for(const [label,r] of [['destination',b],['amount by one satoshi',c],['fee by one satoshi',d]]){
 const v=when({...r.signed,approval:s.approval},r.tx)
 test('Prior approval fails after changing the '+label+' with a fresh valid legacy signature',v.legacy&&v.cert&&!v.approval&&!v.accept[4]&&r.approved.accept[4])
}
test('An unbalanced payment fails',!when(s,{...t,change:0}).legacy)
test('A changed return address fails',!when(s,{...t,changeTo:'Orchard'}).approval)
test('A malformed signature is rejected',!when({...s,approval:'xyz'}).accept[4])
test('Removing optional evidence leaves the legacy route open',when({...s,approval:undefined}).accept[3])
test('Invalid payments are rejected before signing',[0,-1,5e9,2.2,Infinity,NaN].every(n=>{try{f.trial('Harbor',n);return false}catch{return true}}))
test('Maximum simulated payment with exact fee verifies',validate(f.trial('Ridge',4999999000)))
test('Signatures from one wallet do not carry over to a second',!when(s,t,fixture().output).accept.some(Boolean))
test('Simulation receipts contain no secret-key fields',!/privateKey|secretKey|seed/i.test(JSON.stringify(a)))
let rejected=false;try{validate({...a,tx:b.tx})}catch{rejected=true}
test('Native verifier rejects a modified receipt',rejected)
writeFileSync('sample.json',JSON.stringify(a,null,2))
writeFileSync('results.json',JSON.stringify({passed:tests.length,tests},null,2))
console.log(tests.length+' tests passed')
