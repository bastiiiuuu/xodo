import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const base = process.env.VITE_BASE_PATH || '/'
if (!/^\/(?:[a-zA-Z0-9._~-]+\/)*$/.test(base) || base.split('/').some(part => part === '.' || part === '..')) {
  throw new Error('VITE_BASE_PATH must be an absolute path with a trailing slash and no dot segments')
}
export default defineConfig({
  base,
  plugins: [react()],
})
