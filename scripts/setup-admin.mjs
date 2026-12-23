// Called locally by setup-admin.ps1. Secrets are passed only in the process environment.
import {createClient} from '@supabase/supabase-js'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const {XODO_ADMIN_URL:url,XODO_ADMIN_SERVICE:key,XODO_ADMIN_EMAIL:email,XODO_ADMIN_PASSWORD:password}=process.env
if(!url||!key||!email||!password)throw new Error('Faltan datos para crear la cuenta.')
const linkedRef=readFileSync('supabase/.temp/project-ref','utf8').trim()
if(new URL(url).hostname!==`${linkedRef}.supabase.co`)throw new Error('El proyecto vinculado no coincide con el proyecto de Auth.')
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
const {data,error}=await client.auth.admin.createUser({email,password,email_confirm:true})
if(error)throw new Error(`No se pudo crear la cuenta: ${error.message}`)
const id=data.user.id,dir=mkdtempSync(join(tmpdir(),'xodo-admin-'))
try{
 const file=join(dir,'role.sql')
 writeFileSync(file,`insert into public.user_roles(user_id,role) values ('${id}','admin');`)
 execFileSync('cmd.exe',['/c','npx.cmd','--yes','supabase','db','query','--remote','--file',file,'--yes'],{stdio:'ignore'})
 console.log('Cuenta administradora creada y autorizada.')
}catch(error){
 const removed=await client.auth.admin.deleteUser(id)
 if(removed.error)console.error('No se pudo retirar la cuenta incompleta; revisa Auth en Supabase.')
 throw error
}finally{rmSync(dir,{recursive:true,force:true})}
