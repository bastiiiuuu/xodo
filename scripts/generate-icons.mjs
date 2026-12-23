import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
const svg=await readFile('public/icons/icon.svg','utf8')
const browser=await chromium.launch({headless:true});const page=await browser.newPage()
for(const [size,name] of [[192,'icon-192.png'],[512,'icon-512.png'],[180,'apple-touch-icon.png']]){
 const bytes=await page.evaluate(async({svg,size})=>{const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;canvas.getContext('2d').drawImage(image,0,0,size,size);return canvas.toDataURL('image/png').split(',')[1]}, {svg,size})
 await writeFile(`public/icons/${name}`,Buffer.from(bytes,'base64'))
}
await browser.close()
