// Creates and deletes only its own disposable account; no email is sent.
import {createClient} from '@supabase/supabase-js'
import {randomUUID,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SERVICE:service}=process.env
if(!url||!anon||!service)throw new Error('Missing test environment')
const options={auth:{persistSession:false,autoRefreshToken:false}}
const privileged=createClient(url,service,options),client=createClient(url,anon,options)
const email=`xodo-password-${randomUUID()}@example.com`,first=randomBytes(24).toString('base64url'),second=randomBytes(24).toString('base64url')
let id=''
try{
 const created=await privileged.auth.admin.createUser({email,password:first,email_confirm:true})
 if(created.error)throw created.error
 id=created.data.user.id
 const login=await client.auth.signInWithPassword({email,password:first})
 if(login.error)throw login.error
 const changed=await client.auth.updateUser({password:second})
 if(changed.error)throw changed.error
 await client.auth.signOut()
 const newLogin=await client.auth.signInWithPassword({email,password:second})
 if(newLogin.error)throw newLogin.error
 assert.equal(newLogin.data.user.id,id)
 console.log('Password change and sign-in with the new password passed.')
}finally{
 if(id){const removed=await privileged.auth.admin.deleteUser(id);if(removed.error){console.error('Test account cleanup failed:',removed.error.message);process.exitCode=1}}
}
