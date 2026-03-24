import { ASRTextEditor } from '#/components/asr-text-editor'
import AudioPlayer from '#/components/audio-player'
import { preRecordings } from '#/services/pre-recorded'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: App })

function App() {
  return (
    <main className="page-wrap px-4 pb-8 pt-14">
      <div className="flex flex-col gap-6">
        <AudioPlayer src={preRecordings[0].audioSrc} />
        <ASRTextEditor />
      </div>
    </main>
  )
}
