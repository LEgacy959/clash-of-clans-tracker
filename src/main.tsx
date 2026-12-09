import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../style.css'
import App from './App'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Das Spielelement #root fehlt im HTML.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
