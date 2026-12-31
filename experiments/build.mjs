import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
const read=p=>readFileSync(p,'utf8')
const lib=['curves','hashes','post-quantum'].map(n=>'@noble/'+n+'\n'+read('node_modules/@noble/'+n+'/LICENSE')).join('\n')
const code=(await build({entryPoints:['app.mjs'],write:false,bundle:true,minify:true,format:'iife',target:'es2022',legalComments:'none'})).outputFiles[0].text
const svg=Array.from({length:20},(_,i)=>'<ellipse cx="102" cy="72" rx="'+(35+i*1.55)+'" ry="'+(37+i*1.7)+'" transform="rotate(-30 102 72) translate(0 '+i*1.5+')"/>').join('')
const page=read('lab.html').replace('>ART<','>'+svg+'<').replace('JSBUNDLE',()=>('/*\n'+lib+'\n*/\n'+code).replace(/<\/script/gi,'<\\/script'))
writeFileSync('P033-Payment-Lab.html',page)
