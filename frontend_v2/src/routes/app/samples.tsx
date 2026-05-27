import {
  RecordingList,
  type RecordingListRef,
} from '#/components/RecordingList'
import { InfinitySpinner } from '#/components/spinner'
import { WithWallpaper } from '#/components/WallpaperBackground'
import {
  useGetPreTranscriptionTask,
  useSubmitPreTranscriptionEvaluation,
} from '#/hooks/usePreTranscriptionTasks'
import { tokensToASRResult } from '#/services/asr'
import type { PreRecording } from '#/services/pre-recorded'
import { createFileRoute } from '@tanstack/react-router'
import { Send2, RotateRight, Trash } from 'iconsax-reactjs'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/app/samples')({
  component: RouteComponent,
})

function RouteComponent() {
  const {
    isLoading,
    error,
    data,
    refetch: refetchTask,
  } = useGetPreTranscriptionTask()
  const submitMutation = useSubmitPreTranscriptionEvaluation()
  const recordingListRef = useRef<RecordingListRef>(null)
  const [currentTaskId, setCurrentTaskId] = useState<number | null>(null)

  // Convert backend task data to PreRecording format
  const recordingData: PreRecording[] | undefined = data?.tasks
    ? data.tasks.map((task) => {
      const audioUrl = `/audio/${task.sample.filename}`
      return({
        audioSrc: audioUrl,
        output: task.sample.transcription,
      })})
    : undefined

  // Store task ID when data changes
  useEffect(() => {
    if (data?.tasks && data.tasks.length > 0) {
      setCurrentTaskId(data.tasks[0].task_id)
    }
  }, [data])

  const handleNextTask = async () => {
    try {
      recordingListRef.current = null
      await refetchTask()
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to load next task'
      toast.error(errorMsg)
    }
  }

  const handleSubmit = async () => {
    if (!recordingData || !recordingListRef.current || currentTaskId === null)
      return

    try {
      const tokensByRecording = recordingListRef.current.getTokensByRecording()

      if (tokensByRecording.length === 0) {
        toast.error('Please make some edits before submitting')
        return
      }

      // Extract tokens from the first recording (we only have one task at a time)
      const { tokens } = tokensByRecording[0]
      const result = tokensToASRResult(tokens, recordingData[0].output)

      // Prepare evaluation data
      const evaluation = {
        task_id: currentTaskId,
        reference_text: result.correctedText,
        reference_word_count: result.correctedWordCount,
        substitution_count: result.substitutionCount,
        deletion_count: result.deletionCount,
        insertion_count: result.insertionCount,
      }

      await submitMutation.mutateAsync([evaluation])
      toast.success('Evaluation submitted successfully!')

      // Load next task
      await refetchTask()
      setCurrentTaskId(null)
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to submit evaluation'
      toast.error(errorMsg)
    }
  }

  const handleClear = () => {
    recordingListRef.current = null
    setCurrentTaskId(null)
    // Reset by refetching
    refetchTask()
  }

  return (
    <main className="page-wrap flex flex-col gap-5 items-center w-full pb-20">
      <WithWallpaper
        color="black"
        opacity={0.05}
        className="w-full pt-20 rounded-b-[48px] mb-7 flex h-fit bg-[#e0cefd]/70 overflow-hidden flex-col pb-14 gap-6 border-b border-black/10 p-6"
      >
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
          <span className="text-sm text-black/50">Loading task...</span>
        </div>
      )}
      {error && (
        <div className="text-red-500 text-center">
          Error: {error instanceof Error ? error.message : String(error)}
        </div>
      )}

      {recordingData && (
        <div className="flex flex-col w-[90%] md:w-[80%] lg:w-[60%] max-w-212.5 gap-6">
          <RecordingList ref={recordingListRef} recordings={recordingData} />
          <div className="w-full flex items-center justify-between gap-3">
            <button
              onClick={handleClear}
              disabled={isLoading || submitMutation.isPending}
              className="px-5 py-2 rounded-xl flex items-center gap-2 border-b-black/30 border-b-3! w-fit bg-gray-400 font-bold cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
              <Trash variant="Broken" size={20} />
            </button>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSubmit}
                disabled={isLoading || submitMutation.isPending}
                className="px-5 py-2 rounded-xl flex items-center gap-2 border-b-black/30 border-b-3! w-fit bg-green-600 font-bold cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitMutation.isPending ? 'Submitting...' : 'Submit'}
                <Send2 variant="Broken" size={24} />
              </button>
              <button
                onClick={handleNextTask}
                disabled={isLoading || submitMutation.isPending}
                className="px-5 py-2 rounded-xl flex items-center gap-2 border-b-black/30 border-b-3! w-fit bg-blue-600 font-bold cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next Task
                <RotateRight variant="Broken" size={20} />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
