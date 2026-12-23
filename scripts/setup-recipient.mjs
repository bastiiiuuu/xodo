// Creates an unlinked account. The recipient still needs the private invitation.
import {createClient} from '@supabase/supabase-js'
import {readFileSync} from 'node:fs'
const {XODO_RECIPIENT_URL:url,XODO_RECIPIENT_SERVICE:key,XODO_RECIPIENT_EMAIL:email,XODO_RECIPIENT_PASSWORD:password}=process.env
if(!url||!key||!email||!password||password.length<8)throw new Error('Faltan datos o la contraseña tiene menos de ocho caracteres.')
const ref=readFileSync('supabase/.temp/project-ref','utf8').trim()
if(new URL(url).hostname!==`${ref}.supabase.co`)throw new Error('El proyecto vinculado no coincide con el proyecto de Auth.')
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
const {error}=await client.auth.admin.createUser({email,password,email_confirm:true})
if(error)throw new Error(`No se pudo crear la cuenta: ${error.message}`)
console.log('Cuenta creada. Aún debe vincularse con una invitación privada.')
