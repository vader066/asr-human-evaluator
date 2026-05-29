import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app/analytics/')({
  beforeLoad: async ({ context }) => {
    if (!context.auth.authToken) {
      throw redirect({ to: '/login' })
    }

    if (context.auth.user?.role !== 'admin') {
      throw redirect({ to: '/app/samples' })
    }
  },
  component: AnalyticsPageComponent,
})

function AnalyticsPageComponent() {
  return (
    <div className="pt-32 px-6 pb-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-[#230c33] mb-4">
          Analytics Dashboard
        </h1>
        <div className="bg-white rounded-lg border border-[#b2c9ff] p-8 text-center">
          <p className="text-[#230c33]/70">
            Coming soon
          </p>
        </div>
      </div>
    </div>
  )
}
