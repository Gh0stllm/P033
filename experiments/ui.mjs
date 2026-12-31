import {chromium} from 'playwright-core'
import {strict as ok} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {readFileSync,existsSync} from 'node:fs'
import {validate} from './verify.mjs'
const executablePath=process.env.CHROME||process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const browser=await chromium.launch({executablePath,args:['--disable-background-networking']})
try{
for(const width of [1330,390]){
 const page=await browser.newPage({viewport:{width,height:width===390?840:980},offline:true,acceptDownloads:true})
 page.setDefaultTimeout(5000)
 const err=[],requests=[]
 page.on('pageerror',e=>{err.push(e.message);console.error(e.message)})
 page.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())})
 await page.goto(pathToFileURL(process.cwd()+'/P033-Payment-Lab.html').href)
 await page.screenshot({path:'screen-'+width+'.png',fullPage:true})
 const get=id=>page.locator('#'+id),label=id=>get(id).innerText()
 console.log(width,await label('summary'),await label('status'))
 ok.equal(await page.locator('.yes').count(),9)
 ok.equal(await page.locator('.no').count(),3)
 ok.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await get('dest').selectOption('Orchard')
 await get('amount').fill('50')
 ok.ok(await get('run').isDisabled())
 await get('amount').fill('0.00000001')
 await get('run').click()
 ok.equal(await label('caption'),'0.00000001 BTC to Orchard')
 ok.equal(await label('change'),'49.99998999 BTC')
 await page.locator('#test summary').click()
 await get('challenge').click()
 ok.match(await label('replayResult'),/approval rejected/)
 await get('fresh').click()
 ok.match(await label('replayResult'),/Accepted/)
 const original=await label('id')
 await get('new').click()
 ok.notEqual(original,await label('id'))
 await page.locator('#evidence summary').click()
 await get('file').setInputFiles({name:'different.pdf',mimeType:'application/pdf',buffer:Buffer.from('different')})
 await get('fileStatus').filter({hasText:'Different bytes'}).waitFor()
 const pdf=process.env.P033_PDF
 if(pdf&&existsSync(pdf)){
  await get('file').setInputFiles(pdf)
  await get('fileStatus').filter({hasText:'Exact match'}).waitFor()
  console.log('Reference PDF verified')
 }
 await page.locator('#receipt summary').click()
 const fileEvent=page.waitForEvent('download')
 await get('export2').click()
 const dl=await fileEvent
 const rec=JSON.parse(readFileSync(await dl.path(),'utf8'))
 ok.ok(validate(rec))
 ok.equal(rec.tx.amount,1)
 ok.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 ok.deepEqual(err,[])
 ok.deepEqual(requests,[])
 console.log('Interactive checks passed. Browser export verified in Node. Zero network requests.')
 await page.close()
}
}finally{await browser.close()}
