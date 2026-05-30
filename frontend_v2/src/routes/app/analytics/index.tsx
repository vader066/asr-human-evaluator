import { createFileRoute, redirect } from '@tanstack/react-router'
import { AnalyticsPage } from '#/pages/AnalyticsPage'


export const Route = createFileRoute('/app/analytics/')({
  beforeLoad: async ({ context }) => {
    if (!context.auth.authToken) {
      throw redirect({ to: '/login' })
    }

    if (context.auth.user?.role !== 'admin') {
      throw redirect({ to: '/app/samples' })
    }
  },
  component: AnalyticsPage,
})

