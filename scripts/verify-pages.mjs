import {createHash} from 'node:crypto'
import {readFile,readdir,appendFile} from 'node:fs/promises'
import {join,sep} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'

const digest=content=>createHash('sha256').update(content).digest('hex')
async function snapshot(){
 const files={}
 for(const entry of await readdir('dist',{recursive:true,withFileTypes:true})){
  if(entry.isDirectory())continue
  const path=join(entry.parentPath,entry.name)
  const key=path.split(sep).slice(1).join('/')
  if(!entry.isFile()||!/^([\w-]+\/)*[\w.-]+\.(html|webmanifest|js|css|svg|png|webp|woff2|txt)$/.test(key))
   throw Error('Unexpected build entry: '+key)
  files[key]=digest(await readFile(path))
 }
 for(const name of ['index.html','manifest.webmanifest','offline.html','sw.js']){
  if(!files[name])throw Error('Missing '+name)
 }
 return files
}

async function compare(base,files,attempts){
 let pending=Object.keys(files)
 if(!pending.includes('index.html'))throw Error('Missing index digest')
 for(let attempt=0;attempt<attempts;attempt++){
  if(attempt)await wait(8000)
  const failed=[]
  for(let offset=0;offset<pending.length;offset+=5){
   await Promise.all(pending.slice(offset,offset+5).map(async name=>{
    const url=new URL(name==='index.html'?'./':name,base)
    if(!url.href.startsWith(base.href))throw Error('Unexpected asset path')
    url.searchParams.set('build',files[name].slice(0,12))
    try{
     const result=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
     if(!result.ok||digest(new Uint8Array(await result.arrayBuffer()))!==files[name])failed.push(name)
    }catch{failed.push(name)}
   }))
  }
  if(!failed.length){
   console.log('Verified '+Object.keys(files).length+' published files')
   return
  }
  pending=Object.keys(files)
  console.warn('Unavailable or stale: '+failed.join(', '))
 }
 throw Error('Published content differs from build')
}

switch(process.argv[2]){
 case 'record':
  await appendFile(process.env.GITHUB_OUTPUT,'files='+JSON.stringify(await snapshot())+'\n')
  break
 case 'published':{
  const base=new URL(process.env.PAGE_URL)
  if(base.protocol!=='https:'||!base.pathname.endsWith('/'))throw Error('Expected HTTPS Pages URL')
  await compare(base,JSON.parse(process.env.EXPECTED_FILES),6)
  break
 }
 case 'local':{
  const {preview}=await import('vite')
  const server=await preview({preview:{host:'127.0.0.1',port:4191,strictPort:true}})
  try{
   const base=new URL(server.resolvedUrls.local[0])
   const files=await snapshot()
   await compare(base,files,1)
   const wrong={...files,'index.html':'0'.repeat(64)}
   await (await import('node:assert/strict')).rejects(compare(base,wrong,1),/differs/)
   console.log('Rejected simulated stale index')
  }finally{await server.close()}
  break
 }
 default:throw Error('Expected local, record or published')
}
