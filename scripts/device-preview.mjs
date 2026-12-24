import {build,preview} from 'vite'
import {networkInterfaces,tmpdir} from 'node:os'
import {isIPv4} from 'node:net'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'

const host=process.argv[2]??'127.0.0.1'
if(!isIPv4(host)||!Object.values(networkInterfaces()).flat().some(i=>i?.address===host)||
 !/^(127\.0\.0\.1$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)){
 throw Error('Indica la IPv4 privada de una interfaz de este equipo.')
}
Object.assign(process.env,{VITE_BASE_PATH:'/xodo/',VITE_ENABLE_PRIVATE_BETA:'false',VITE_ENABLE_PUSH_BETA:'false',
 VITE_SUPABASE_URL:'',VITE_SUPABASE_PUBLISHABLE_KEY:'',VITE_VAPID_PUBLIC_KEY:'',VITE_DEVICE_CHECK:'true'})
const outDir=await mkdtemp(join(tmpdir(),'xodo-device-'))
const config={envFile:false,logLevel:'warn',build:{outDir,emptyOutDir:false}}
let server
try{
 await build(config)
 server=await preview({...config,preview:{host,port:4189,strictPort:true,cors:false,headers:{'Cache-Control':'no-store'}}})
 console.log('Prueba visual pública sin acceso privado: http://'+host+':4189/xodo/')
 await new Promise(resolve=>{
  process.once('SIGINT',resolve)
  process.once('SIGTERM',resolve)
 })
}finally{
 await server?.close()
 await rm(outDir,{recursive:true,force:true})
}
