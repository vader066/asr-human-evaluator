import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import '../styles.css'
import { AuthProvider } from '#/providers/auth-provider'
import { Toaster } from 'sonner'

export const Route = createRootRoute({
  component: RootComponent,
})

// Where does sonner go??!!!

function RootComponent() {
  return (
    <>
      <AuthProvider>
        <Outlet />
      </AuthProvider>
      <Toaster />

      <TanStackDevtools
        config={{
          position: 'bottom-right',
        }}
        plugins={[
          {
            name: 'TanStack Router',
            render: <TanStackRouterDevtoolsPanel />,
          },
        ]}
      />
    </>
  )
}
