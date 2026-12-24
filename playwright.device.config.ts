import {defineConfig} from '@playwright/test'
const baseURL='http://127.0.0.1:4189/xodo/'
export default defineConfig({
 testDir:'./tests/device',
 webServer:{command:'node scripts/device-preview.mjs',url:baseURL,reuseExistingServer:false},
 use:{baseURL,viewport:{width:390,height:844}},
 projects:[{name:'chromium',use:{browserName:'chromium'}},{name:'webkit',use:{browserName:'webkit'}}],
})
