import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {Nochebuena} from './Nochebuena'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.VITE_NOCHEBUENA==='true'?<Nochebuena><App /></Nochebuena>:<App />}
  </StrictMode>,
)

if (import.meta.env.VITE_DEVICE_CHECK === 'true' && import.meta.env.VITE_ENABLE_PRIVATE_BETA === 'false') {
  void import('./deviceCheck').then(module=>module.installFrameCheck())
} else if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {scope: import.meta.env.BASE_URL}).catch(() => {
      // The application remains usable online when registration is unavailable.
    })
  })
}
