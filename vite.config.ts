import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const base = process.env.VITE_BASE_PATH || '/'
if (!/^\/(?:[a-zA-Z0-9._~-]+\/)*$/.test(base) || base.split('/').some(part => part === '.' || part === '..')) {
  throw new Error('VITE_BASE_PATH must be an absolute path with a trailing slash and no dot segments')
}
function privacyPolicy():Plugin {
  let policy=''
  return {
    name:'xodo-browser-privacy',
    apply:'build',
    configResolved(config){
      const env=loadEnv(config.mode,config.envDir,'VITE_')
      let api=''
      if(env.VITE_ENABLE_PRIVATE_BETA==='true'){
        const url=new URL(env.VITE_SUPABASE_URL)
        if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)
          throw Error('Se requiere un origen HTTPS de Supabase sin credenciales ni rutas')
        api=' '+url.origin
      }
      policy=[
        "default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
        "script-src 'self'", "style-src 'self' 'unsafe-inline'", "font-src 'self'",
        "manifest-src 'self'", "worker-src 'self'", "connect-src 'self'"+api,
        "img-src 'self' data: blob:"+api, "media-src 'self' blob:"+api,
      ].join('; ')
    },
    transformIndexHtml(html){
      return html.replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="${policy}"/>`)
    }
  }
}

export default defineConfig({
  base,
  plugins: [react(),privacyPolicy()],
})
