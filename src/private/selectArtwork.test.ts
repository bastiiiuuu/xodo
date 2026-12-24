import {it,expect} from 'vitest'
import {inLibrary,selectArtwork} from './selectArtwork'
it('recupera la ilustración original sin solicitar enlaces para versiones retiradas',()=>{
 const old={id:'old',section:'coupon',coupon_id:21,state:'published',position:100001}
 const photo={...old,id:'photo',section:'album'}
 const visible=[old,photo].filter(inLibrary)
 expect(visible).toEqual([photo])
 expect(selectArtwork(visible,{old:'original-replacement'}).coupons).toEqual({})
 expect(inLibrary({...old,position:100000})).toBe(true)
})
it('solo selecciona arte publicado, firmado y asociado al destino correcto',()=>{
 const base={id:'a',section:'coupon',coupon_id:1,state:'published'}
 const rows=[{...base,id:'draft',state:'pending'},{...base,id:'expired'},base,
  {...base,id:'other'},{...base,id:'album',section:'album',coupon_id:2},
  {...base,id:'secret',coupon_id:31},{...base,id:'face',section:'avatar',coupon_id:null}]
 expect(selectArtwork(rows,{draft:'draft',a:'first',other:'second',album:'photo',secret:'hidden',face:'portrait'}))
  .toEqual({avatar:'portrait',coupons:{1:'first'}})
})
