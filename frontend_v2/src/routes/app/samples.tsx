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
import { useUpdateLanguagePreference } from '#/hooks/useUpdateLanguagePreference'
import { tokensToASRResult } from '#/services/asr'
import type { PreRecording } from '#/services/pre-recorded'
import { useAuth } from '#/providers/auth-provider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { createFileRoute } from '@tanstack/react-router'
import { Send2, Trash } from 'iconsax-reactjs'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/app/samples')({
  component: RouteComponent,
})

const LANGUAGE_OPTIONS = [
  { label: 'Twi', value: 'twi' },
  { label: 'Ewe', value: 'ewe' },
  { label: 'Dagbani', value: 'dagbani' },
] as const

type LanguageValue = (typeof LANGUAGE_OPTIONS)[number]['value']

function RouteComponent() {
  const { user } = useAuth() as any
  const {
    isLoading,
    error,
    data,
    refetch: refetchTask,
  } = useGetPreTranscriptionTask()
  const submitMutation = useSubmitPreTranscriptionEvaluation()
  const languageMutation = useUpdateLanguagePreference()
  const recordingListRef = useRef<RecordingListRef>(null)

  const [selectedLanguage, setSelectedLanguage] = useState<LanguageValue | ''>(
    (user?.preferred_language as LanguageValue) || '',
  )

  const taskRecordings = data?.tasks
    ? data.tasks.map((task) => {
        const audioUrl = `/audio/${task.sample.filename}`
        return {
          taskId: task.task_id,
          audioSrc: audioUrl,
          output: task.sample.transcription,
        }
      })
    : undefined

  // Convert backend task data to PreRecording format
  const recordingData: PreRecording[] | undefined = taskRecordings
    ? taskRecordings.map((task) => ({
        audioSrc: task.audioSrc,
        output: task.output,
      }))
    : undefined

  const handleLanguageSave = async () => {
    if (!selectedLanguage) {
      toast.error('Please select a language')
      return
    }

    try {
      await languageMutation.mutateAsync(selectedLanguage)
      toast.success('Language preference updated successfully!')
      window.location.reload()
    } catch (err) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : 'Failed to update language preference'
      toast.error(errorMsg)
    }
  }

  const handleSubmit = async () => {
    if (!recordingData || !taskRecordings || !recordingListRef.current) return

    try {
      const tokensByRecording = recordingListRef.current.getTokensByRecording()

      if (tokensByRecording.length === 0) {
        toast.error('Please make some edits before submitting')
        return
      }

      const evaluations = tokensByRecording
        .map(({ audioSrc, tokens }) => {
          const task = taskRecordings.find((item) => item.audioSrc === audioSrc)
          if (!task) return null

          const result = tokensToASRResult(tokens, task.output)
          const correctedText = result.summary.correctedText
          const referenceWordCount = result.detail.meta.correctedTextCount
          const counts = result.detail.meta.counts

          return {
            task_id: task.taskId,
            reference_text: correctedText,
            reference_word_count: referenceWordCount,
            // For this endpoint, both marked and replaced words are treated as substitutions.
            substitution_count: counts.substitutions + counts.just_flagged,
            deletion_count: counts.deletions,
            insertion_count: counts.insertions,
          }
        })
        .filter(
          (evaluation): evaluation is NonNullable<typeof evaluation> =>
            !!evaluation,
        )

      if (evaluations.length === 0) {
        toast.error('No valid evaluations to submit')
        return
      }

      await submitMutation.mutateAsync(evaluations)
      toast.success('Evaluation submitted successfully!')

      // Load next task
      await refetchTask()
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to submit evaluation'
      toast.error(errorMsg)
    }
  }

  const handleClear = () => {
    recordingListRef.current = null
    // Reset by refetching
    refetchTask()
  }

  return (
    <main className="page-wrap min-h-screen flex bg-[#e8ddfc]/20 flex-col gap-5 items-center w-full pb-20">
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

      {/* Language Preference Section */}
      <div className="w-full ml-16 -mt-6 flex items-center">
        <div className="w-[90%] md:w-[80%] lg:w-[60%] max-w-[400px] flex bg-red-300s flex-col gap-3  p-4">
          <label className="text-sm font-semibold text-black/70">
            Language Preference
          </label>
          <div className="flex items-center gap-3">
            <Select
              value={selectedLanguage}
              onValueChange={(value) =>
                setSelectedLanguage(value as LanguageValue)
              }
            >
              <SelectTrigger className="flex-1 h-10">
                <SelectValue placeholder="Select a language..." />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              onClick={handleLanguageSave}
              disabled={languageMutation.isPending || !selectedLanguage}
              className="px-4 py-2 rounded-lg bg-blue-400 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
            >
              {languageMutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
          {languageMutation.isError && (
            <p className="text-sm text-red-500">
              {languageMutation.error instanceof Error
                ? languageMutation.error.message
                : 'Failed to update language preference'}
            </p>
          )}
        </div>
      </div>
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
                {submitMutation.isPending ? 'Saving...' : 'Save & Next'}
                <Send2 variant="Broken" size={24} />
              </button>
              {/* <button
                onClick={handleNextTask}
                disabled={isLoading || submitMutation.isPending}
                className="px-5 py-2 rounded-xl flex items-center gap-2 border-b-black/30 border-b-3! w-fit bg-blue-600 font-bold cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next Task
                <RotateRight variant="Broken" size={20} />
              </button> */}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
