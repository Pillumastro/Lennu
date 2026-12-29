import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './presence.js'
import OpeningPage from './OpeningPage.jsx'

const opening = new URLSearchParams(window.location.search).get('opening')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {opening ? <OpeningPage line={opening} /> : <App />}
  </StrictMode>,
)
