// Supplement to Historical Evidence and Payment Authority in Bitcoin, v1.
// Node 24.8+ with ML-DSA-65. Offline demonstration only. No external dependencies.
// The historical and legacy predicates are held true by assumption.
// Different labels and keys are used exclusively on synthetic data.
import {generateKeyPairSync, sign, verify, createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const enc = a => Buffer.from(JSON.stringify(['P033-control-v1', ...a]))
const key = () => generateKeyPairSync('ml-dsa-65')
const id = k => createHash('sha256').update(k.export({type:'spki',format:'der'})).digest('hex')
const ballot = (k,tx) => ({pub:k.publicKey, sig:sign(null,enc(tx),k.privateKey)})
function eligible(tx,witness,anchor) {
  return Boolean(witness && anchor && id(witness.pub) === anchor &&
    verify(null,enc(tx),witness.pub,witness.sig))
}
const optional = (tx,w,a) => !w || eligible(tx,w,a)
const selfNominated = (tx,w) => !!w && verify(null,enc(tx),w.pub,w.sig)
const result = {}
function observe(name, x, expected) {
  const row = result[name] ??= {accepted:0, tested:0}
  row.tested++; row.accepted+=Number(x)
  assert.equal(x,expected,name)
}
for (let i=0;i<64;i++) {
  const A=key(), B=key()
  const a=id(A.publicKey), b=id(B.publicKey)
  assert.notEqual(a,b)
  const t=['test-output-'+i,'Harbor',1250000000,'Return',3749999000,1000]
  const u=[...t]; u[1]='Orchard'
  const x=ballot(A,t), y=ballot(B,t), z=ballot(A,u)
  observe('anchored A / A signs',eligible(t,x,a),true)
  observe('anchored A / B signs',eligible(t,y,a),false)
  observe('no anchor / A signs',eligible(t,x,null),false)
  observe('no anchor / B signs',eligible(t,y,null),false)
  observe('self nominated / A',selfNominated(t,x),true)
  observe('self nominated / B',selfNominated(t,y),true)
  observe('optional / proof omitted',optional(t,null,a),true)
  observe('changed destination / stale approval',eligible(u,x,a),false)
  observe('changed destination / fresh approval',eligible(u,z,a),true)
  observe('anchor updated to B / A signs',eligible(t,x,b),false)
  observe('anchor updated to B / B signs',eligible(t,y,b),true)
}
console.log(JSON.stringify(result,null,2))
