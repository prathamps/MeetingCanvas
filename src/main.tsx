import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { OutputWindow } from './components/OutputWindow/OutputWindow'
import { isOutputSurface } from './utils/outputChannel'
import { initAccent } from './utils/accentTheme'
import './index.css'

// Apply the operator's saved accent before first paint (no flash of default).
if (!isOutputSurface()) {
  initAccent()
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

root.render(
  <React.StrictMode>
    {isOutputSurface() ? <OutputWindow /> : <App />}
  </React.StrictMode>,
)
