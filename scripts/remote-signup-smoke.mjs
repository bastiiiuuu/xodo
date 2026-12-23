// Checks public signup is disabled, then removes the disposable account if a regression creates it.
import {createClient} from '@supabase/supabase-js'
import {randomBytes,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SERVICE:service}=process.env
if(!url||!anon||!service)throw new Error('Missing test environment')
const options={auth:{persistSession:false,autoRefreshToken:false}}
const client=createClient(url,anon,options),admin=createClient(url,service,options)
const email=`xodo-signup-${randomUUID()}@example.com`,password=randomBytes(24).toString('base64url')
let createdId
try{
 const result=await client.auth.signUp({email,password})
 createdId=result.data.user?.id
 assert.ok(result.error,'Public signup unexpectedly succeeded')
 assert.equal(result.error.code,'signup_disabled','Unexpected signup failure')
 console.log('Public signup rejected with signup_disabled.')
}finally{
 if(createdId){
  const removed=await admin.auth.admin.deleteUser(createdId)
  if(removed.error){console.error('Test account cleanup failed:',removed.error.message);process.exitCode=1}
 }
}
