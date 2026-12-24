import {defineConfig} from '@playwright/test'
const baseURL='http://127.0.0.1:5179/xodo/'
export default defineConfig({
 testDir:'./tests/opening',workers:3,timeout:60000,
 webServer:{
  command:'npm run build && npm run preview -- --host 127.0.0.1 --port 5179 --strictPort',
  url:baseURL,reuseExistingServer:false,
  env:{VITE_NOCHEBUENA:'true',VITE_BASE_PATH:'/xodo/',VITE_ENABLE_PRIVATE_BETA:'true',VITE_ENABLE_PUSH_BETA:'false',
   VITE_SUPABASE_URL:'https://xodo-test.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'test-publishable-key'},
 },
 use:{baseURL},
 // WebKit bypasses page.route for requests controlled by the service worker. The PWA suite runs with it enabled.
 projects:[{name:'chromium',use:{browserName:'chromium'}},{name:'webkit',use:{browserName:'webkit',serviceWorkers:'block'}}],
})
