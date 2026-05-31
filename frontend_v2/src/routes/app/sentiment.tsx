import { InfinitySpinner } from '#/components/spinner'
import { WithWallpaper } from '#/components/WallpaperBackground'
import { AudioRecorder } from '#/components/sound-recorder'
import { FormSelect } from '#/components/form-select'
import {
  useGetSentimentLabels,
  usePredictSentiment,
  useEvaluateSentiment,
} from '#/hooks/useSentiment'
import { createFileRoute } from '@tanstack/react-router'
import { Verify, CloseCircle } from 'iconsax-reactjs'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/app/sentiment')({
  component: RouteComponent,
})

interface PredictionState {
  predictionId: string
  predictedSentimentId: string
}

function RouteComponent() {
  const { data: sentimentLabels, isLoading: labelsLoading } =
    useGetSentimentLabels()
  const predictMutation = usePredictSentiment()
  const evaluateMutation = useEvaluateSentiment()

  const [recordingKey, setRecordingKey] = useState(0)
  const [prediction, setPrediction] = useState<PredictionState | null>(null)
  const [selectedLabel, setSelectedLabel] = useState<string>('')
  const [isWrong, setIsWrong] = useState(false)

  // Fetch sentiment labels on mount
  useEffect(() => {
    // Labels are auto-fetched by the hook
  }, [])

  const handleRecordingSubmit = async (blobUrl: string) => {
    try {
      // Fetch the blob from the URL
      const response = await fetch(blobUrl)
      const audioBlob = await response.blob()

      // For now, use a default language - could be extended to support language selection
      const language = 'Twi' // Default language

      // Predict sentiment
      await predictMutation.mutateAsync(
        { audioBlob, language },
        {
          onSuccess: (data) => {
            setPrediction({
              predictionId: data.id,
              predictedSentimentId: data.predicted_sentiment_id,
            })
            setIsWrong(false)
            setSelectedLabel('')
          },
          onError: (error) => {
            const errorMsg =
              error instanceof Error
                ? error.message
                : 'Failed to predict sentiment'
            toast.error(errorMsg)
          },
        },
      )
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : 'Failed to process audio recording'
      toast.error(errorMsg)
    }
  }

  const handleCorrect = async () => {
    if (!prediction) return

    try {
      await evaluateMutation.mutateAsync(
        {
          predictionId: prediction.predictionId,
          isCorrect: true,
          actualSentimentId: prediction.predictedSentimentId, // Actual sentiment is same as predicted since it's correct
        },
        {
          onSuccess: () => {
            toast.success('Evaluation submitted successfully!')
            // Reset form
            setPrediction(null)
            setSelectedLabel('')
            setIsWrong(false)
            setRecordingKey((prev) => prev + 1)
          },
          onError: (error) => {
            const errorMsg =
              error instanceof Error
                ? error.message
                : 'Failed to submit evaluation'
            toast.error(errorMsg)
          },
        },
      )
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : 'An error occurred'
      toast.error(errorMsg)
    }
  }

  const handleWrong = () => {
    setIsWrong(true)
  }

  const handleSubmitCorrection = async () => {
    if (!prediction || !selectedLabel) {
      toast.error('Please select the correct sentiment label')
      return
    }

    try {
      await evaluateMutation.mutateAsync(
        {
          predictionId: prediction.predictionId,
          isCorrect: false,
          actualSentimentId: selectedLabel,
        },
        {
          onSuccess: () => {
            toast.success('Correction submitted successfully!')
            // Reset form
            setPrediction(null)
            setSelectedLabel('')
            setIsWrong(false)
            setRecordingKey((prev) => prev + 1)
          },
          onError: (error) => {
            const errorMsg =
              error instanceof Error
                ? error.message
                : 'Failed to submit correction'
            toast.error(errorMsg)
          },
        },
      )
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : 'An error occurred'
      toast.error(errorMsg)
    }
  }

  const getPredictedSentimentName = (): string => {
    if (!prediction || !sentimentLabels) return 'Unknown'
    const label = sentimentLabels.find(
      (l) => l.id === prediction.predictedSentimentId,
    )
    return label?.name || 'Unknown'
  }

  const isLoading = labelsLoading || predictMutation.isPending
  const isSubmitting = evaluateMutation.isPending

  return (
    <main className="page-wrap flex flex-col gap-5 bg-[#fcf8dd]/50 min-h-screen items-center w-full pb-20">
      <WithWallpaper
        color="black"
        opacity={0.05}
        className="w-full pt-20 rounded-b-[48px] mb-7 flex h-fit bg-[#fcf8dd] overflow-hidden flex-col pb-14 gap-6 border-b border-black/10 p-6"
      >
        <h1 className="lg:text-6xl md:text-5xl sm:text-4xl text-3xl mt-16 text-center font-uber text-black/70 font-bold">
          Sentiment Analysis Evaluation
        </h1>
        <p className="text-black/50 lg:text-base sm:text-sm text-xs text-center font-medium leading-widest tracking-wide">
          Record audio and evaluate the accuracy of{' '}
          <span className="font-bold">sentiment predictions</span>.
          <br />
          Mark predictions as correct or select the correct sentiment label if
          incorrect.
        </p>
      </WithWallpaper>

      {isLoading && !prediction && (
        <div className="w-full h-[40dvh] flex items-center flex-col justify-center">
          <InfinitySpinner className="text-black/50" size={120} />
          <span className="text-sm text-black/50">Loading...</span>
        </div>
      )}

      <div className="flex flex-col w-[90%] md:w-[80%] lg:w-[60%] max-w-2xl gap-8">
        {/* Recording Section */}
        {!prediction && (
          <div className="flex flex-col gap-4 p-6 bg-white/50 rounded-2xl border border-black/10">
            <h2 className="text-xl font-bold text-black/70">Record Audio</h2>
            <AudioRecorder
              key={recordingKey}
              onSend={handleRecordingSubmit}
              disableDelete={false}
              disableSend={isLoading}
            />
          </div>
        )}

        {/* Prediction Result Section */}
        {prediction && !isWrong && (
          <div className="flex flex-col gap-4 p-6 bg-green-50 rounded-2xl border-2 border-green-200">
            <h2 className="text-xl font-bold text-green-800">
              Sentiment Prediction
            </h2>
            <div className="text-lg font-semibold text-green-700">
              Predicted:{' '}
              <span className="text-green-600">
                {getPredictedSentimentName()}
              </span>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCorrect}
                disabled={isSubmitting}
                className="flex-1 px-4 py-3 rounded-lg flex items-center justify-center gap-2 bg-green-600 font-semibold text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Verify size={20} />
                {isSubmitting ? 'Submitting...' : 'Correct'}
              </button>
              <button
                onClick={handleWrong}
                disabled={isSubmitting}
                className="flex-1 px-4 py-3 rounded-lg flex items-center justify-center gap-2 bg-red-600 font-semibold text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <CloseCircle size={20} />
                Wrong
              </button>
            </div>
          </div>
        )}

        {/* Correction Selection Section */}
        {prediction && isWrong && (
          <div className="flex flex-col gap-4 p-6 bg-orange-50 rounded-2xl border-2 border-orange-200">
            <h2 className="text-xl font-bold text-orange-800">
              Select Correct Sentiment
            </h2>
            <div className="text-sm text-orange-700 mb-2">
              The model predicted:{' '}
              <span className="font-semibold">
                {getPredictedSentimentName()}
              </span>
            </div>
            {sentimentLabels && (
              <FormSelect
                label="Correct Sentiment Label"
                options={sentimentLabels.map((label) => ({
                  value: label.id,
                  label: label.name,
                }))}
                placeholder="Select the correct sentiment"
                value={selectedLabel}
                onChange={(label) => setSelectedLabel(label)}
              />
            )}

            <div className="flex gap-3">
              <button
                onClick={handleSubmitCorrection}
                disabled={isSubmitting || !selectedLabel}
                className="flex-1 px-4 py-3 rounded-lg bg-orange-600 font-semibold text-white hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Correction'}
              </button>
              <button
                onClick={() => {
                  setIsWrong(false)
                  setSelectedLabel('')
                }}
                disabled={isSubmitting}
                className="flex-1 px-4 py-3 rounded-lg border-2 border-orange-600 font-semibold text-orange-600 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
