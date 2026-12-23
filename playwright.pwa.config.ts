import {defineConfig,devices} from '@playwright/test'
export default defineConfig({testDir:'./tests/pwa',webServer:{command:'npm run preview -- --host 127.0.0.1 --port 5175 --strictPort',url:'http://127.0.0.1:5175/xodo/',reuseExistingServer:false,env:{VITE_BASE_PATH:'/xodo/'}},use:{baseURL:'http://127.0.0.1:5175/xodo/'},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}]})
