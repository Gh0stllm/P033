// Purpose-specific offline verifier for the two transactions in proof.json.
// Requires Node 22+ and @noble/curves 2.5.2. The bundled version needs only Node.
import {secp256k1} from '@noble/curves/secp256k1.js'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const file=name=>readFileSync(new URL(name,import.meta.url))
const p=JSON.parse(file('proof.json')), hex=s=>Buffer.from(s,'hex')
const sha=x=>createHash('sha256').update(x).digest(), double=x=>sha(sha(x))
const join=(...items)=>Buffer.concat(items)
const id=x=>double(x).reverse().toString('hex')
const tag=(name,...args)=>{const a=sha(name);return sha(join(a,a,...args))}
const hdr=hex(p.header)
assert.equal(hdr.length,80)
assert.equal(id(hdr),p.block)
assert.equal(p.block,'00000000000000000001676d55e19f25adeff680da28dbb3afaf7e1c2d778fda')
assert.equal(p.height,982443)
assert.equal(new Date(hdr.readUInt32LE(68)*1000).toISOString(),new Date(p.time_utc).toISOString())
const target=BigInt(hdr.readUIntLE(72,3)) << BigInt(8*(hdr[75]-3))
assert(BigInt('0x'+p.block)<=target)
console.log('Header and advertised proof of work verified',p.block)
function load(name){
 const x=p[name],raw=hex(file(name+'.hex').toString().trim())
 // Both transactions have a single input with empty scriptSig and two short outputs.
 assert.equal(raw.subarray(0,7).toString('hex'),'02000000000101')
 assert.equal(raw[43],0);assert.equal(raw[48],2)
 let offset=49
 const outs=[0,1].map(()=>{
   let amount=raw.readBigUInt64LE(offset), len=raw[offset+8]
   assert(len<76)
   const script=raw.subarray(offset+9,offset+9+len)
   offset+=9+len
   return {amount,script}
 })
 const hash=id(join(raw.subarray(0,4),raw.subarray(6,offset),raw.subarray(-4)))
 assert.equal(hash,x.txid)
 let root=hex(hash).reverse(),j=x.pos
 for(const sibling of x.merkle){
   const other=hex(sibling).reverse()
   assert.equal(other.length,32)
   root=double(j%2?join(other,root):join(root,other))
   j=Math.floor(j/2)
 }
 assert.equal(j,0); assert(root.equals(hdr.subarray(36,68)),name+' branch mismatch')
 console.log(name,'txid and Merkle branch verified',hash)
 return {raw,outs,offset,hash}
}
const c=load('commit'),r=load('reveal')
assert.equal(r.hash+'i0',p.inscription_id)
assert.equal(r.raw.subarray(7,39).reverse().toString('hex'),c.hash)
r.raw.subarray(7,39).reverse() // restore the little-endian prevout
assert.equal(r.raw.readUInt32LE(39),0)
assert.equal(c.outs[0].amount,6811n)
assert.equal(r.outs[0].amount,330n)
assert.equal(r.outs[1].amount,3150n)
assert.equal(c.outs[0].amount-r.outs[0].amount-r.outs[1].amount,3331n)
assert.equal(p.destination,'bc1pcmwtnmqz87sxtjhq3spzl40alz8u5e6wlqrezyezumm5jsfsuh3q83tmjx')
assert.equal(r.outs[0].script.toString('hex'),'5120c6dcb9ec023fa065cae08c022fd5fdf88fca674ef807911322e6f7494130e5e2')
assert.equal(sha(r.raw).toString('hex'),'76fdacd7e73645d475d948a2207d09aa62dacd76648fc6f0f687167d37389eda')
const w=r.raw.subarray(r.offset,-4)
assert.equal(w.subarray(0,2).toString('hex'),'0340')
assert.equal(w[66],253)
const length=w.readUInt16LE(67), script=w.subarray(69,69+length),control=w.subarray(70+length)
assert.equal(w[69+length],33);assert.equal(control.length,33);assert.equal(control[0],192)
const key=control.subarray(1)
const leaf=tag('TapLeaf',control.subarray(0,1),w.subarray(66,69),script)
const tweak=BigInt('0x'+tag('TapTweak',key,leaf).toString('hex'))
const P=secp256k1.Point
const out=P.fromHex('02'+key.toString('hex')).add(P.BASE.multiply(tweak))
assert.equal(out.toHex(true),'02'+c.outs[0].script.subarray(2).toString('hex'))
assert.equal(c.outs[0].script.subarray(0,2).toString('hex'),'5120')
console.log('BIP 341 single-leaf commitment verified. TapLeaf',leaf.toString('hex'))
assert(script.subarray(0,59).equals(join(hex('20'),key,hex('ac0063036f726401010f'),Buffer.from('application/pdf'),hex('00'))))
const chunks=[]
let i=59
while(i<script.length-1){
 const op=script[i++];assert(op===76||op===77)
 const n=op===77?script.readUInt16LE(i):script[i]; i+=op===77?2:1
 assert(n<=520 && n>0 && i+n<script.length)
 chunks.push(script.subarray(i,i+n)); i+=n
}
assert.equal(i,script.length-1);assert.equal(script[i],104)
const pdf=join(...chunks)
assert.equal(pdf.length,12585);assert.equal(pdf.length,p.size)
assert.equal(sha(pdf).toString('hex'),p.pdf_sha256)
assert.equal(p.pdf_sha256,'fb2ce8c3470d635750b67cb77f2fed640a41e2e1ed0da28ea46bcfd88d7a6a21')
assert(pdf.equals(file('P033-Whitepaper.pdf')))
console.log('Exact PDF and output 0 verified',pdf.length,'bytes',p.pdf_sha256)
console.log('Reveal wtxid',id(r.raw))
if(process.argv.includes('--core')){
 const rpc=(...a)=>execFileSync('bitcoin-cli',a,{encoding:'utf8',maxBuffer:100000000}).trim()
 assert.equal(rpc('getblockhash',String(p.height)),p.block)
 for(const x of [c,r])assert.equal(rpc('getrawtransaction',x.hash,'false',p.block),x.raw.toString('hex'))
 console.log('Active chain block hash and both full transactions verified with Bitcoin Core.')
}else console.log('Offline checks passed. Use --core for the active chain and full witness comparison.')
