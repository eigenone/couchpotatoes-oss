import { createRoot } from 'react-dom/client'
import '@couchpotatoes/react/styles.css'
import './demo.css'
import { App } from './app.js'

createRoot(document.getElementById('root')!).render(<App />)
