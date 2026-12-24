import {defineConfig} from '@playwright/test'
import privateConfig from './playwright.private.config'
const sizes=[[428,926],[428,821],[390,844],[360,800],[880,1307],[1408,779],[800,1280],[1280,800],[1920,1080]]
export default defineConfig({
 ...privateConfig,
 testMatch:'**/story.spec.ts',workers:3,timeout:120000,
 projects:(['chromium','webkit'] as const).flatMap(browserName=>sizes.map(([width,height])=>({
   name:browserName+'-'+width+(height===821?'x821':''), metadata:{audit:true},use:{browserName,viewport:{width,height},deviceScaleFactor:1}
 })))
})
