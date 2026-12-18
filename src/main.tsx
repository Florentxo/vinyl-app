import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { registerServiceWorker } from './shared/offline/registerServiceWorker'
import { applyThemeVariables } from './theme'

applyThemeVariables()
registerServiceWorker()

// ✅ Assertion non-null avec !
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)