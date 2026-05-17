import {
  useMutation,
  useQuery,
  type UseQueryResult,
  type UseMutationResult,
} from '@tanstack/react-query'
import {
  sentimentService,
  type SentimentLabel,
  type SentimentPrediction,
  type SentimentEval,
} from '#/services/sentiment'

export function useGetSentimentLabels(): UseQueryResult<SentimentLabel[]> {
  return useQuery({
    queryKey: ['sentimentLabels'],
    queryFn: () => sentimentService.getSentimentLabels(),
    staleTime: 60000, // 60 seconds - labels don't change often
  })
}

export function usePredictSentiment(): UseMutationResult<
  SentimentPrediction,
  Error,
  { audioBlob: Blob; language: string }
> {
  return useMutation({
    mutationFn: ({ audioBlob, language }) =>
      sentimentService.predictSentiment(audioBlob, language),
  })
}

export function useEvaluateSentiment(): UseMutationResult<
  SentimentEval,
  Error,
  {
    predictionId: string
    isCorrect: boolean
    actualSentimentId?: string
  }
> {
  return useMutation({
    mutationFn: ({ predictionId, isCorrect, actualSentimentId }) =>
      sentimentService.evaluateSentiment(
        predictionId,
        isCorrect,
        actualSentimentId,
      ),
  })
}
