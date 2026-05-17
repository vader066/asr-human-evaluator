import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import * as TanstackQuery from './integrations/tanstack-query/root-provider'
import { StrictMode } from 'react'
import { AuthProvider } from './providers/auth-provider'
import { useAuthData } from './hooks/auth'
import { getRouter } from './router'

const router = getRouter()

function App() {
  const auth = useAuthData()
  return <RouterProvider router={router} context={{ auth }} />
}

const rootElement = document.getElementById('app')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <TanstackQuery.Provider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </TanstackQuery.Provider>
    </StrictMode>,
  )
}
