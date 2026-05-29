import { createFileRoute, redirect } from '@tanstack/react-router'
// import { AnalyticsPage } from '#/pages/AnalyticsPage'

export const Route = createFileRoute('/app/analytics/')({
  beforeLoad: async ({ context }) => {
    if (!context.auth.authToken) {
      throw redirect({ to: '/login' })
    }

    if (context.auth.user?.role !== 'admin') {
      throw redirect({ to: '/app/samples' })
    }
  },
  component: Skeleton,
  // component: AnalyticsPage,
})

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4 p-4 pt-32">
      <div className="h-6 w-1/3 rounded bg-gray-300" />
      <div className="h-4 w-full rounded bg-gray-300" />
      <div className="h-4 w-full rounded bg-gray-300" />
      <div className="h-4 w-full rounded bg-gray-300" />
    </div>
  )
}