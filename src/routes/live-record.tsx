import { ASRTextEditor } from '#/components/asr-text-editor'
import { AudioRecorder } from '#/components/sound-recorder'
import { InfinitySpinner } from '#/components/spinner'
import { WithWallpaper } from '#/components/WallpaperBackground'
import { cn } from '#/lib/utils'
import { transcribeAudio } from '#/services/live-recording'
import { tokensToASRResult } from '#/services/asr'
import { createFileRoute } from '@tanstack/react-router'
import { Refresh2 } from 'iconsax-reactjs'
import { useState, useRef } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/live-record')({
  component: RouteComponent,
})

function RouteComponent() {
  const [fullText, setFullText] = useState<string | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const [isModified, setIsModified] = useState(false)
  const [resetKey, setResetKey] = useState<number>(0)
  const [recorderResetKey, setRecorderResetKey] = useState<number>(0)
  const editorRef = useRef<{ getTokens: () => any[] } | null>(null)

  const handleSend = async (blobUrl: string) => {
    try {
      setIsLoading(true)
      const apiData = await transcribeAudio(blobUrl)
      setFullText(apiData.data)
      setIsLoading(false)
    } catch (error) {
      console.error('Transcription error:', error)
      toast.error('Failed to transcribe audio. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (fullText && editorRef.current) {
      const tokens = editorRef.current.getTokens()
      const result = tokensToASRResult(tokens, fullText)
      console.log('ASR Result:', result)
    }
    // setRecorderResetKey((k) => k + 1)
    // setFullText(undefined)
  }

  return (
    <div className="flex flex-col gap-0 w-full">
      <WithWallpaper
        color="black"
        opacity={0.05}
        className="w-full pt-20 rounded-b-[48px] mb-7 flex h-fit bg-[#e0cefd]/70 overflow-hidden flex-col pb-14 gap-6 border-b border-black/10 p-6"
      >
        <h1 className="text-6xl mt-16 text-center font-uber text-black/70 font-bold">
          Live Transcription & Evaluation
        </h1>
        <p className="text-black/50 text-base text-center font-medium leading-widest tracking-wide">
          Record speech, generate a transcription using Khaya AI, and evaluate
          the results.
          <br /> This workflow lets you capture fresh audio
          <br />
          immediately assess recognition accuracy.
        </p>
      </WithWallpaper>
      <AudioRecorder
        key={recorderResetKey}
        disableDelete={!!fullText}
        disableSend={!!fullText}
        onSend={handleSend}
      />
      {isLoading && (
        <div className="w-full h-[40dvh] flex items-center flex-col justify-center">
          <InfinitySpinner className="text-black/50" size={120} />
          <span className="text-sm text-black/50">Loading...</span>
        </div>
      )}
      {fullText && (
        <div className="w-full flex items-center justify-center">
          <div className="flex flex-col gap-5 w-[90%] md:w-[80%] lg:w-[60%] max-w-212.5 bg-black/">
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
              ref={editorRef}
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
        </div>
      )}
    </div>
  )
}
