import { InfinitySpinner } from '#/components/spinner'
import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: App,
  beforeLoad: () => {
    throw redirect({ to: '/app/samples' })
  },
})

function App() {
  return (
    <div className="flex flex-col items-center justify-center h-[80dvh]">
      <InfinitySpinner size={300} className="text-black/50" />
      <span className="text-2xl text-black/50">Loading...</span>
    </div>
  )
}
