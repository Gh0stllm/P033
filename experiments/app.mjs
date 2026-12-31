import {fixture,inspect,prefix,recipient,fileID,digest} from './engine.mjs'
const $=id=>document.getElementById(id)
const say=(id,t)=>$(id).textContent=t
let wallet,latest,step=0,alternate
const titles=[
 ['Legacy signature','ECDSA on the demo payment'],
 ['Legacy + exhibit P-033','Match the public record identifiers'],
 ['Legacy + signed inventory','A fictional certificate names the reward'],
 ['Optional second signature','Either party can omit this extra proof'],
 ['Required · prior key on record','A separate key must approve this payment'],
 ['Required · no prior key on record','Same rule, but no trusted link to this output']
]
function value(){
 const v=$('amount').value.trim()
 if(!/^\d{1,2}(\.\d{1,8})?$/.test(v))return null
 const [a,b='']=v.split('.'),n=Number(a)*1e8+Number(b.padEnd(8,'0'))
 return n>0&&n<=4999999000?n:null
}
function settings(){
 const n=value()
 say('change',n?((4999999000-n)/1e8).toFixed(8)+' BTC':'—')
 $('run').disabled=!n||!wallet
 const dirty=latest&&(n!==latest.tx.amount||$('dest').value!==latest.tx.destination)
 say('status',!n?'Enter 0.00000001 to 49.99999000 BTC.':dirty?'Payment edited. Run again to update results.':'')
}
function result(v){return '<span class="tag '+(v?'yes':'no')+'"><i aria-hidden="true">'+(v?'✓':'×')+'</i>'+(v?'Accept':'Reject')+'</span>'}
function run(){
 const n=value()
 if(!n||!wallet)return settings()
 latest=wallet.trial($('dest').value,n)
 const {tx,signed,approved,other,output}=latest
 if(approved.packetHash!==other.packetHash||!approved.accept.every(Boolean)||latest.withoutBinding.some(Boolean)||other.accept.join()!=='true,true,true,true,false')throw Error('Signature self-check failed')
 say('round','Test '+String(++step).padStart(2,'0')+'   /   6 cases')
 say('caption',(n/1e8).toFixed(8).replace(/0+$/,'').replace(/\.$/,'')+' BTC to '+tx.destination)
 say('id','Output  '+output.outpoint.slice(5,16)+'… / 0')
 $('rows').innerHTML=titles.map(([title,subtitle],i)=>'<tr><th scope="row">'+title+'<small>'+subtitle+'</small></th><td>'+result(i===5?latest.withoutBinding[0]:approved.accept[i])+'</td><td>'+result(i===5?latest.withoutBinding[1]:other.accept[i])+'</td></tr>').join('')
 say('summary','Only a required signature with a prior key on record works here.')
 say('explanation','P-033 supplies no verified link between an independent key and the reward. Without that link, requiring the new signature locks out the owner too.')
 say('sizes','Legacy signature '+signed.legacySig.length/2+' bytes · ML-DSA-65 approval '+signed.approval.length/2+' bytes · ML-DSA-65 public key '+signed.credential.length/2+' bytes')
 say('hashes','Owner     '+approved.packetHash+'\nClaimant  '+other.packetHash)
 $('hashes').style.whiteSpace='pre-wrap'
 say('commit',output.priorCommitment)
 say('replayResult','')
 $('fresh').hidden=true
 alternate=null
 $('export').disabled=false
 settings()
}
function safe(fn){return ()=>{try{fn()}catch(err){$('rows').replaceChildren();latest=null;say('summary','Verification could not complete.');say('explanation','Open a local copy in a current browser and try again.');say('status',err.message);$('export').disabled=true;console.error(err)}}}
function reset(){wallet=fixture();run()}
$('amount').oninput=settings
$('amount').onkeydown=e=>{if(e.key==='Enter')safe(run)()}
$('dest').onchange=settings
$('run').onclick=safe(run)
$('new').onclick=safe(reset)
$('challenge').onclick=safe(()=>{
 const {tx,output,signed}=latest
 const name=tx.destination==='Orchard'?'Ridge':'Orchard'
 alternate=wallet.trial(name,tx.amount)
 const v=inspect(output,alternate.tx,{...alternate.signed,approval:signed.approval})
 if(!v.legacy||v.approval||v.accept[4])throw Error('Change test failed')
 say('replayResult',tx.destination+' → '+name+'  ·  Legacy signature valid. Original ML-DSA approval rejected. The required rule blocks the changed payment.')
 $('fresh').hidden=false
 say('fresh','Test a fresh approval for '+name)
})
$('fresh').onclick=safe(()=>{
 if(!alternate)return
 const {tx,signed,output}=alternate
 const v=inspect(output,tx,signed)
 say('replayResult','Fresh approval for '+tx.destination+'  ·  '+(v.accept[4]?'Accepted. The independent signature covers the new destination.':'Rejected.'))
 $('fresh').hidden=true
})
function save(){
 if(!latest)return
 const url=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='P033-test-'+step+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
$('export').onclick=$('export2').onclick=save
say('prefix',prefix+'  →  Recipient ID '+recipient)
say('pdfhash','Exhibit SHA-256 · '+fileID)
$('file').onchange=async()=>{
 const f=$('file').files[0]
 if(!f)return
 if(f.size>5000000){say('fileStatus','Different file size. Select only the public two-page PDF.');return}
 try{const h=digest(new Uint8Array(await f.arrayBuffer()))
 if($('file').files[0]===f)say('fileStatus',h===fileID?'Exact match to the reference PDF. This does not verify the encrypted contents.':'Different bytes. This file does not match the archived PDF.')
 }catch{say('fileStatus','File could not be read.')}
}
safe(reset)()
