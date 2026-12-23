import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'./tests/e2e',
 webServer:{command:'npm run dev -- --host 127.0.0.1 --port 5176 --strictPort',url:'http://127.0.0.1:5176',reuseExistingServer:false},
 use:{baseURL:'http://127.0.0.1:5176'},
 projects:[{name:'webkit',use:{...devices['Desktop Safari']}}],
})
