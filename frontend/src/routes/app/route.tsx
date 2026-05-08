import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app')({
  beforeLoad: async ({ context }) => {
    if (!context.user) {
      throw redirect({ to: '/login' })
    }
    return {
      user: context.user,
    }
  },
  component: AppLayoutComponent,
})

function AppLayoutComponent() {
  return (
    <div>
      <Outlet />
    </div>
  )
}
