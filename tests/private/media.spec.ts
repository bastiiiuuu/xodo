import {test,expect} from '@playwright/test'
test('la conversión descarta metadatos del archivo antes de subirlo',async({page})=>{
 await page.addInitScript(()=>{
  const original=window.fetch.bind(window)
  window.fetch=async (input,init)=>{
   if(init?.body instanceof FormData){
    const blob=Array.from(init.body.values()).find(value=>value instanceof Blob)
    if(blob instanceof Blob)(window as unknown as {testUpload:number[]}).testUpload=Array.from(new Uint8Array(await blob.arrayBuffer()))
   }
   return original(input,init)
  }
 })
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${encode({alg:'none'})}.${encode({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 const destinations:unknown[]=[]
 const asset={id:'00000000-0000-4000-8000-000000000011',owner_id:user.id,object_path:`${user.id}/photo`,section:'intro',state:'pending'}
 await page.route('https://xodo-test.invalid/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  const json=(body:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/coupons')return json([{id:7,name:'Nuestro picnic',category:'Aventuras',notice_hours:72,experience:'Picnic',unlimited:false,revision:1}])
  if(path==='/rest/v1/rpc/reserve_media'){
   const data=request.postDataJSON()
   destinations.push([data.p_section,data.p_coupon_id])
   if(destinations.length===4)return json({code:'23505',message:'duplicate'},409)
   return json(asset)
  }
  if(path==='/rest/v1/rpc/publish_media')return json(null)
  if(path.startsWith('/storage/v1/object/xodo-private/'))return json({Key:asset.object_path})
  if(['/rest/v1/media_assets','/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/coupon_completions'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 const base64=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=2;canvas.height=2;return canvas.toDataURL('image/jpeg').split(',')[1]})
 const jpeg=Buffer.from(base64,'base64'),marker=Buffer.from('XODO_PRIVATE_METADATA')
 // Little-endian TIFF with one ASCII ImageDescription entry, including its terminator.
 const tiff=Buffer.from('49492a000800000001000e010200000000001a00000000000000','hex')
 tiff.writeUInt32LE(marker.length+1,14)
 const exif=Buffer.concat([Buffer.from('Exif\0\0'),tiff,marker,Buffer.alloc(1)])
 const app1=Buffer.alloc(4);app1[0]=255;app1[1]=225;app1.writeUInt16BE(exif.length+2,2)
 const source=Buffer.concat([jpeg.subarray(0,2),app1,exif,jpeg.subarray(2)])
 await page.getByLabel('Seleccionar imágenes').setInputFiles({name:'prueba.jpg',mimeType:'image/jpeg',buffer:source})
 await expect(page.getByText('1 imagen publicada.')).toBeVisible({timeout:15000})
 const uploaded=Buffer.from(await page.evaluate(()=>(window as unknown as {testUpload:number[]}).testUpload))
 expect(uploaded.includes(marker)).toBe(false)
 expect(uploaded.includes(Buffer.from('Exif\0\0'))).toBe(false)
 expect(uploaded.subarray(0,2)).toEqual(Buffer.from([255,216]))
 const section=page.getByRole('combobox',{name:'Sección',exact:true})
 const input=page.getByLabel('Seleccionar imágenes')
 const image={name:'prueba.jpg',mimeType:'image/jpeg',buffer:source}
 await section.selectOption('coupon')
 await input.setInputFiles(image)
 await expect(page.getByText('Elige el cupón que quieres ilustrar.')).toBeVisible()
 expect(destinations).toEqual([['intro',null]])
 await page.getByRole('combobox',{name:'Cupón para ilustrar'}).selectOption('7')
 await input.setInputFiles(image)
 await expect(page.getByText('1 imagen publicada.')).toBeVisible({timeout:15000})
 await section.selectOption('avatar')
 await expect(page.getByRole('combobox',{name:'Cupón para ilustrar'})).toHaveCount(0)
 await input.setInputFiles(image)
 await expect.poll(()=>destinations).toEqual([['intro',null],['coupon',7],['avatar',null]])
 await expect(input).toBeEnabled()
 await input.setInputFiles([image,{...image,name:'repetida.jpg'}])
 await expect(page.getByText('0 imágenes publicadas. Se omitieron 2 imágenes repetidas.')).toBeVisible({timeout:15000})
 expect(destinations).toHaveLength(4)
 await input.setInputFiles([image,{...image,name:'otra-copia.jpg'},{name:'dañada.jpg',mimeType:'image/jpeg',buffer:Buffer.from('invalid')}])
 await expect(page.getByText(/1 imagen publicada.*una imagen repetida.*no pudo abrir/)).toBeVisible({timeout:15000})
 expect(destinations).toHaveLength(5)
})
test('recupera una carga pendiente y edita sus datos con Storage simulado',async({page})=>{
 await page.clock.install()
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${encode({alg:'none'})}.${encode({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let asset={id:'00000000-0000-4000-8000-000000000011',owner_id:user.id,object_path:`${user.id}/photo`,section:'intro',coupon_id:null,state:'pending',caption:'',position:0,revision:1,created_at:'2026-12-01T12:00:00Z'}
 const batches:{paths:string[];expiresIn:number}[]=[]
 let denyPhoto=false,largeAlbum=false
 let edit:Record<string,unknown>|null=null,publicationAttempts=0,signs=0,albumCover=false
 await page.route('https://xodo-test.invalid/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  const json=(body:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/media_assets'&&largeAlbum)return json(Array.from({length:51},(_,index)=>({
   ...asset,id:'sample-'+index,object_path:user.id+'/sample-'+index,caption:'Foto '+index,section:'album',coupon_id:1,state:'published'
  })))
  if(path==='/rest/v1/media_assets')return json([asset,{...asset,id:'00000000-0000-4000-8000-000000000012',owner_id:'00000000-0000-4000-8000-000000000002',object_path:`${user.id}/album`,section:'album',coupon_id:1,state:'published',caption:'Álbum de prueba',created_at:'2026-12-02T12:00:00Z',is_cover:albumCover}])
  if(['/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/coupon_completions'].includes(path))return json([])
  if(path==='/rest/v1/rpc/publish_media'){publicationAttempts++;if(publicationAttempts===1)return route.abort('failed');asset={...asset,state:'published'};return json(null)}
  if(path==='/rest/v1/rpc/edit_media'){edit=request.postDataJSON() as Record<string,unknown>;asset={...asset,caption:String(edit.p_caption),position:Number(edit.p_position),revision:2};return json(asset)}
  if(path==='/rest/v1/rpc/set_album_cover'){albumCover=true;return json(null)}
  if(path==='/storage/v1/object/sign/xodo-private'){
   const batch=request.postDataJSON()
   batches.push(batch)
   signs++
   return json([...batch.paths].reverse().map(path=>denyPhoto&&path===asset.object_path
    ?{path,error:'denied',signedURL:null}
    :{path,signedURL:'/object/sign/xodo-private/'+path+'?token='+signs}))
  }
  if(path.startsWith('/storage/v1/object/sign/'))return route.fulfill({contentType:'image/webp',path:'src/art/present.webp'})
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await page.getByLabel('Ver recuerdos').selectOption('1')
 await expect(page.getByText('Álbum de prueba',{exact:false})).toBeVisible()
 await expect(page.locator('.media-grid article')).toContainText('por la otra persona')
 await page.getByRole('button',{name:'Elegir como portada'}).click()
 await expect(page.getByText('Portada actualizada.')).toBeVisible()
 await expect(page.locator('.media-grid article')).toContainText('Portada')
 await page.getByLabel('Ver recuerdos').selectOption('all')
 await page.getByRole('button',{name:'Momento 001'}).click()
 await expect(page.getByLabel('Ver recuerdos')).toHaveValue('1')
 await expect(page.getByRole('button',{name:'Reintentar publicación'})).toHaveCount(0)
 await page.getByLabel('Ver recuerdos').selectOption('all')
 await page.getByLabel('Ordenar recuerdos').selectOption('newest')
 await expect(page.locator('.media-grid article').first()).toContainText('Álbum de prueba')
 await page.getByLabel('Ordenar recuerdos').selectOption('oldest')
 await expect(page.locator('.media-grid article').first()).toContainText('Introducción')
 await page.getByLabel('Ordenar recuerdos').selectOption('manual')
 await page.getByLabel('Seleccionar imágenes').setInputFiles({name:'foto.heic',mimeType:'image/heic',buffer:Buffer.from('archivo no decodificable')})
 await expect(page.getByText('El dispositivo no pudo abrir esta imagen.',{exact:false})).toBeVisible()
 await page.getByRole('button',{name:'Reintentar publicación'}).click()
 await expect(page.getByText('No se pudo publicar.',{exact:false})).toBeVisible()
 await expect(page.getByRole('button',{name:'Reintentar publicación'})).toBeEnabled()
 await page.getByRole('button',{name:'Reintentar publicación'}).click()
 await expect(page.getByText('Imagen publicada.')).toBeVisible()
 const previousSigns=signs
 await page.clock.fastForward(51000)
 await expect.poll(()=>signs).toBeGreaterThan(previousSigns)
 const beforeResume=signs
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await expect.poll(()=>signs).toBeGreaterThan(beforeResume)
 const introCard=page.locator('.media-grid article').filter({hasText:'Introducción'})
 await introCard.getByText('Editar información').click();await introCard.getByLabel('Descripción',{exact:true}).fill('Nuestro recuerdo')
 await introCard.getByLabel('Orden',{exact:true}).fill('3');await introCard.getByRole('button',{name:'Guardar',exact:true}).click()
 await expect(page.getByText('Información guardada.')).toBeVisible()
 expect(edit).toMatchObject({p_asset_id:asset.id,p_expected_revision:1,p_caption:'Nuestro recuerdo',p_position:3})
 const preview=page.getByRole('button',{name:'Ampliar Nuestro recuerdo'})
 await preview.focus();await page.keyboard.press('Enter')
 const dialog=page.getByRole('dialog',{name:'Fotografía ampliada'})
 await expect(dialog).toBeVisible();await expect(dialog.getByRole('button',{name:'Cerrar'})).toBeFocused()
 await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.activeElement===document.body||!!document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(true)
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(preview).toBeFocused()
 expect(batches.at(-1)?.expiresIn).toBe(60)
 expect(batches.at(-1)?.paths.sort()).toEqual([user.id+'/album',asset.object_path])
 await expect(preview.locator('img')).toHaveAttribute('src',/photo\?token=/)
 await preview.click()
 await expect(dialog).toBeVisible()
 denyPhoto=true
 await page.clock.fastForward(51000)
 await expect(dialog).toHaveCount(0)
 await expect(preview).toHaveCount(0)
 await expect(page.locator('.media-preview img')).toHaveAttribute('src',/album\?token=/)
 largeAlbum=true
 const previous=batches.length
 await page.getByRole('button',{name:'Actualizar biblioteca'}).click()
 await expect(page.locator('.media-preview')).toHaveCount(51)
 expect(batches.slice(previous).map(batch=>batch.paths.length)).toEqual([50,1])
 await expect(page.getByRole('button',{name:'Ampliar Foto 50',exact:true}).locator('img')).toHaveAttribute('src',/sample-50\?token=/)
})
