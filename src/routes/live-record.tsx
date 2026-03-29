import { ASRTextEditor } from '#/components/asr-text-editor'
import { AudioRecorder } from '#/components/sound-recorder'
import { cn } from '#/lib/utils'
import { createFileRoute } from '@tanstack/react-router'
import { Refresh2 } from 'iconsax-reactjs'
import { useState } from 'react'

export const Route = createFileRoute('/live-record')({
  component: RouteComponent,
})

async function mockKhayaApiCall(): Promise<{ data: string }> {
  setTimeout(() => {
    console.log('Finished')
  }, 30000)
  return { data: 'the quick brown fox jumps over the lazy dog.' }
}

function RouteComponent() {
  const [fullText, setFullText] = useState<string | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const [isModified, setIsModified] = useState(false)
  const [resetKey, setResetKey] = useState<number>(0)
  const [recorderResetKey, setRecorderResetKey] = useState<number>(0)

  const handleSend = async () => {
    try {
      setIsLoading(true)
      const apiData = await mockKhayaApiCall()
      setFullText(apiData.data)
      setIsLoading(false)
    } catch (error) {
      console.log('An unknown Error occured')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    setRecorderResetKey((k) => k + 1)
    setFullText(undefined)
  }

  return (
    <div className="p-8 flex flex-col gap-7">
      <AudioRecorder
        key={recorderResetKey}
        disableDelete={!!fullText}
        disableSend={!!fullText}
        onSend={handleSend}
      />
      {isLoading && <div>Loading...</div>}
      {fullText && (
        <div className="flex flex-col gap-5">
          <button
            disabled={!isModified}
            onClick={(e) => {
              e.stopPropagation()
              setResetKey((k) => k + 1)
            }}
            className={cn(
              'p-1 flex items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer border border-black/10 w-fit',
              { 'opacity-15 cursor-not-allowed': !isModified },
            )}
          >
            <Refresh2 variant="Broken" size={20} className="text-[#FF9500]" />
          </button>
          <ASRTextEditor
            key={resetKey}
            onIsModifiedChange={setIsModified}
            fullText={fullText}
          />

          <div className="w-full flex justify-end">
            <button
              onClick={handleSubmit}
              className="px-5 py-2 rounded-xl border-b-black/30 border-b-3! w-fit bg-green-600 font-bold cursor-pointer text-white"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
