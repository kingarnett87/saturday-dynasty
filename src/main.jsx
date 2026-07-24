import './firebase.js'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/components.css'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { logSquareConfigAudit } from './utils/squareConfigAudit.js'

if (import.meta.env.DEV) {
  logSquareConfigAudit('app startup (main.jsx)')
}

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
)
