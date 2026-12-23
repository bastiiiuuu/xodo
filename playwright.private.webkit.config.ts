import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'./tests/private',
 webServer:{command:'npm run dev -- --host 127.0.0.1 --port 5177 --strictPort',url:'http://127.0.0.1:5177',reuseExistingServer:false,env:{VITE_ENABLE_PRIVATE_BETA:'true',VITE_SUPABASE_URL:'https://xodo-test.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'test-publishable-key'}},
 use:{baseURL:'http://127.0.0.1:5177'},
 projects:[{name:'webkit',use:{...devices['Desktop Safari']}}],
})
