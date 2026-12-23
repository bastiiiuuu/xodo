import webpush from 'npm:web-push@3.6.7'
Deno.test('web-push prepara una petición sin contenido personal',()=>{
 const keys=webpush.generateVAPIDKeys()
 const request=webpush.generateRequestDetails({endpoint:'https://fcm.googleapis.com/fcm/send/test'},undefined,{
  vapidDetails:{subject:'mailto:testing@example.invalid',publicKey:keys.publicKey,privateKey:keys.privateKey},TTL:300,timeout:5000,
 })
 if(request.method!=='POST'||request.body!==null&&request.body!==undefined||String(request.headers.TTL)!=='300')throw new Error('request shape unexpected')
})
