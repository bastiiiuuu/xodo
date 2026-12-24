import { defineConfig } from '@playwright/test'
import config from './playwright.private.config'
export default defineConfig({...config,webServer:{command:'npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',url:'http://127.0.0.1:5174',reuseExistingServer:false}})
