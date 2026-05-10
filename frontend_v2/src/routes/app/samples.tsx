import {
  RecordingList,
  type RecordingListRef,
} from '#/components/RecordingList'
import { InfinitySpinner } from '#/components/spinner'
import { WithWallpaper } from '#/components/WallpaperBackground'
import { useAuthData } from '#/hooks/auth'
import { useGetPreRecordings } from '#/hooks/usePreRecordings'
import { downloadResultAsJSON, tokensToASRResult } from '#/services/asr'
import { createFileRoute } from '@tanstack/react-router'
import { Send2 } from 'iconsax-reactjs'
import { useRef } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/app/samples')({
  component: RouteComponent,
})

function RouteComponent() {
  const { isLoading, error, data } = useGetPreRecordings()
  const { user } = useAuthData()
  const recordingListRef = useRef<RecordingListRef>(null)

  const handleSubmit = () => {
    if (!data || !recordingListRef.current) return

    const tokensByRecording = recordingListRef.current.getTokensByRecording()

    const results = tokensByRecording.map(({ audioSrc, tokens }) => {
      const recording = data.find((r) => r.audioSrc === audioSrc)
      if (!recording) return null

      const fileName = audioSrc.split('/').pop() || 'unknown'
      const result = tokensToASRResult(tokens, recording.output)

      return {
        file: fileName,
        result,
      }
    })

    downloadResultAsJSON(results.filter(Boolean))
    toast.success('Results downloaded successfully!')
  }

  return (
    <main className="page-wrap flex flex-col gap-5 items-center w-full pb-20">
      <WithWallpaper
        color="black"
        opacity={0.05}
        className="w-full pt-20 rounded-b-[48px] mb-7 flex h-fit bg-[#e0cefd]/70 overflow-hidden flex-col pb-14 gap-6 border-b border-black/10 p-6"
      >
        {' '}
        <h1 className="lg:text-6xl md:text-5xl sm:text-4xl text-3xl mt-16 text-center font-uber text-black/70 font-bold">
          Pre-Transcribed Samples
        </h1>
        <p className="text-black/50 lg:text-base sm:text-sm text-xs text-center font-medium leading-widest tracking-wide">
          Here you can review and refine{' '}
          <span className="font-bold">Khaya AI ASR</span> outputs with
          precision.
          <br />
          This workspace allows you to listen to prerecorded audio, inspect its
          transcription,
          <br /> and make detailed corrections at the word level.
        </p>
      </WithWallpaper>
      {isLoading && (
        <div className="w-full h-[40dvh] flex items-center flex-col justify-center">
          <InfinitySpinner className="text-black/50" size={120} />
          <span className="text-sm text-black/50">Loading...</span>
        </div>
      )}
      {error && <div className="text-red-500">Error: {error}</div>}

      <div>{user?.first_name}</div>

      {data && (
        <div className="flex flex-col w-[90%] md:w-[80%] lg:w-[60%] max-w-212.5 gap-6">
          <RecordingList ref={recordingListRef} recordings={data} />
          <div className="w-full flex items-center justify-end">
            <button
              onClick={handleSubmit}
              className="px-5 py-2 rounded-xl flex items-center gap-2 border-b-black/30 border-b-3! w-fit bg-green-600 font-bold cursor-pointer text-white"
            >
              Submit
              <Send2 variant="Broken" size={24} />
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
