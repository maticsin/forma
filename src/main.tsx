import { createRoot } from 'react-dom/client'
import './fonts.css'
import './styles.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => { void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js') })
}
