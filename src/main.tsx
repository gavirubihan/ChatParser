import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { syncAnalyticsForRoute } from './lib/consent'

// Sync consent-gated analytics (never loads Clarity on /chat or /thanks)
syncAnalyticsForRoute(window.location.pathname)

// Register Service Worker
registerSW({
  immediate: true 
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
