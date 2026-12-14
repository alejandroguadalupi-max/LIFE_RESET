import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/caveat'
import './index.css'
import './lib/install'
import App from './App'
import { ConfettiProvider } from './components/Confetti'
import { ConfirmProvider, ToastProvider } from './components/ui'
import { AppProvider } from './state/AppContext'
import { CloudProvider } from './state/CloudContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <ConfettiProvider>
        <ToastProvider>
          <ConfirmProvider>
            <CloudProvider>
              <App />
            </CloudProvider>
          </ConfirmProvider>
        </ToastProvider>
      </ConfettiProvider>
    </AppProvider>
  </StrictMode>,
)
