import { chromium } from 'playwright'
import { readFile, readdir, mkdir, copyFile } from 'node:fs/promises'
import { join } from 'node:path'

const output=process.argv[2]
if(!output)throw Error('Indica una carpeta para la revisión local')
const names=['welcome','pin','loading','pin-error','home','intro-0','intro-25','intro-50','intro-75','intro-100','collection','foil','back','flowers','secret-locked','secret-open','notices','appointment','album']
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:850,height:820}})
 for(const dir of await readdir('test-results')){
  const key=dir.match(/(webkit|chromium)-\d+(?:x\d+)?$/)?.[0]
  if(!key)continue
  const dest=join(output,key)
  await mkdir(dest,{recursive:true})
  const cells=[]
  for(const name of names){
   const path=join('test-results',dir,name+'.jpg')
   try{
    const data=await readFile(path)
    await copyFile(path,join(dest,name+'.jpg'))
    cells.push('<div>'+name+'<img src="data:image/jpeg;base64,'+data.toString('base64')+'"></div>')
   }catch(err){if(err.code!=='ENOENT')throw err;cells.push('<div>Falta '+name+'</div>')}
  }
  await page.setContent('<style>body{margin:0;background:#ddd;font:13px sans-serif;display:grid;grid-template-columns:repeat(5,1fr);text-align:center}img{display:block;width:100%;height:183px;object-fit:contain}</style>'+cells.join(''))
  await page.screenshot({path:join(output,key+'.jpg'),quality:92})
 }
}finally{await browser.close()}
