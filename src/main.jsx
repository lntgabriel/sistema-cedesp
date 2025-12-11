import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ADICIONE ESSA LINHA AQUI (Use o nome do arquivo que está na sua pasta styles)
import './styles/globals.css' 

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
