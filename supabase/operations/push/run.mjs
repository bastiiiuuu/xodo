import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {dispatchOnce} from './dispatch.mjs'

try{
 const key=await readFile(join(process.env.CREDENTIALS_DIRECTORY,'dispatcher'),'utf8')
 const count=await dispatchOnce(process.env.XODO_PROJECT_REF,key.trim())
 console.log('Lote procesado. Trabajos reservados',count)
}catch{
 console.error('Falló la ejecución de la cola. Revisa el estado de la función y la configuración del servicio.')
 process.exitCode=1
}
