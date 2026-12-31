import {secp256k1 as ec} from '@noble/curves/secp256k1.js';
import {ml_dsa65 as pq} from '@noble/post-quantum/ml-dsa.js';
import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex as hex,hexToBytes as bin} from '@noble/hashes/utils.js';

export const fileID='6c7490881778e61a13806f35224636ed12639407fe5b6672c9a6a7ec3426450a';
export const prefix='hQIOAxfAPINgyySW';
export const recipient=hex(Uint8Array.from(atob(prefix),c=>c.charCodeAt(0)).slice(4,12)).toUpperCase();
export const digest=b=>hex(sha256(b));
export const network='P033-SIMULATION-v1';
const encode=obj=>new TextEncoder().encode(JSON.stringify(obj));
export const payment=(o,tx)=>encode([network,'payment',o.outpoint,o.legacy,o.value,tx.destination,tx.amount,tx.changeTo,tx.change,tx.fee]);
export const inventory=o=>encode([network,'inventory',o.outpoint,o.legacy,o.value]);
export const publicInfo=b=>[fileID,recipient,b.credential,b.certificate];
function wellFormed(o,t){
 return o.value===5000000000 && /^demo\/[a-f0-9]{64}\/0$/.test(o.outpoint) &&
  ['Harbor','Orchard','Ridge'].includes(t.destination) && t.changeTo==='Demo wallet' &&
  [t.amount,t.change,t.fee].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=o.value)&&
  t.amount>0 && t.fee>0 && t.amount+t.change+t.fee===o.value
}
// The trusted output record is passed separately from the claimant's material.
export function inspect(o,t,b){
 const m=payment(o,t);
 let legacy=false,registered=false,cert=false,approval=false;
 try{
  legacy=wellFormed(o,t)&&ec.verify(bin(b.legacySig),m,bin(o.legacy));
  registered=typeof o.priorCommitment==='string'&&digest(bin(b.credential))===o.priorCommitment;
  cert=registered && pq.verify(bin(b.certificate),inventory(o),bin(b.credential));
  approval=registered && !!b.approval && pq.verify(bin(b.approval),m,bin(b.credential));
 }catch{}
 const record=b.record===fileID && b.recipient===recipient;
 const accept=[legacy,legacy&&record,legacy&&cert,legacy&&cert&&(!b.approval||approval),legacy&&cert&&approval];
 return {legacy,registered,cert,approval,record,accept,packetHash:digest(encode([hex(m),b.legacySig,b.record,b.recipient,b.credential,b.certificate]))};
}
export function fixture(){
 const old=ec.keygen(),wallet=pq.keygen(),pk=hex(wallet.publicKey);
 const output=Object.freeze({outpoint:'demo/'+digest(old.publicKey)+'/0',legacy:hex(old.publicKey),value:5000000000,priorCommitment:digest(wallet.publicKey)});
 const certificate=hex(pq.sign(inventory(output),wallet.secretKey));
 const paymentTo=(destination,amount,fee=1000)=>({destination,amount,fee,change:output.value-amount-fee,changeTo:'Demo wallet'});
 function trial(destination,amount,fee=1000){
  const tx=paymentTo(destination,amount,fee);
  if(!wellFormed(output,tx))throw Error('Invalid simulation payment');
  const body=payment(output,tx);
  const common={record:fileID,recipient,credential:pk,certificate,legacySig:hex(ec.sign(body,old.secretKey))};
  const signed={...common,approval:hex(pq.sign(body,wallet.secretKey))};
  const approved=inspect(output,tx,signed);
  // The counterfactual reuses a valid legacy signature on exactly the same bytes.
  // No key is recovered or exposed. No Bitcoin transaction is built.
  const other=inspect(output,tx,common);
  const unbound={...output,priorCommitment:null};
  const withoutBinding=[signed,common].map(inputs=>inspect(unbound,tx,inputs).accept[4]);
  return {network,output,tx,signed,approved,other,withoutBinding,bodyHash:digest(body)}
 }
 return {trial,output}
}
