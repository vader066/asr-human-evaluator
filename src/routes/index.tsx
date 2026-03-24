import { RecordingList } from '#/components/RecordingList'
import { useGetPreRecordings } from '#/hooks/usePreRecordings'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: App })

function App() {
  const { isLoading, error, data } = useGetPreRecordings()

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (error !== null) {
    return <div>Error: {error}</div>
  }

  return (
    <main className="page-wrap px-4 pb-8 pt-14">
      <div className="flex flex-col gap-6">
        <RecordingList recordings={data} />
      </div>
    </main>
  )
}
