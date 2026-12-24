import {defineConfig} from '@playwright/test'
import privateConfig from './playwright.private.config'
const sizes=[[428,926],[390,844],[360,800],[800,1280],[1280,800],[1920,1080]]
export default defineConfig({
 ...privateConfig,
 testMatch:'**/story.spec.ts',workers:3,timeout:120000,
 projects:(['chromium','webkit'] as const).flatMap(browserName=>sizes.map(([width,height])=>({
   name:browserName+'-'+width, metadata:{audit:true},use:{browserName,viewport:{width,height},deviceScaleFactor:1}
 })))
})
