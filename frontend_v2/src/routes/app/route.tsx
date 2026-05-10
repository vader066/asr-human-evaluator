import { Navbar } from '#/components/Navbar'
import { useAuthData } from '#/hooks/auth'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app')({
  component: AppLayoutComponent,
})

function AppLayoutComponent() {
  const { user } = useAuthData()
  if (!user) {
    redirect({ to: '/login' })
  }
  return (
    <div>
        <Navbar />
        <Outlet />
    </div>
  )
}
