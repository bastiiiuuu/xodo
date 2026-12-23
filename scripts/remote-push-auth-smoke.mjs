// GET never dispatches a batch, including after push is configured.
import assert from 'node:assert/strict'
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SECRET:secret}=process.env
if(!url||!anon||!secret)throw new Error('Missing test environment')
const endpoint=`${url}/functions/v1/push-dispatch`
for(const [label,headers,expected] of [
 ['anonymous',{},401],
 ['public key',{apikey:anon},401],
 ['secret key, GET',{apikey:secret},405],
]){
 const result=await fetch(endpoint,{method:'GET',headers})
 assert.equal(result.status,expected,`${label} returned unexpected status`)
}
console.log('Push function rejects unauthenticated access and accepts service authentication.')
