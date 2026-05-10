import { Navbar } from '#/components/Navbar'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app')({
  beforeLoad: async ({ context }) => {
    if (!context.auth.authToken) {
      throw redirect({ to: '/login' })
    }

    return {
      user: context.auth.user,
    }
  },
  component: AppLayoutComponent,
})

function AppLayoutComponent() {
  return (
    <div>
      <Navbar />
      <Outlet />
    </div>
  )
}
