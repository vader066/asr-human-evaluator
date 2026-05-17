import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import {
  preTranscriptionService,
  type GetTasksResponse,
  type PreTranscriptionEvaluationItem,
  type PreTranscriptionEvaluation,
} from '#/services/pre-transcription'

export function useGetPreTranscriptionTask(): UseQueryResult<GetTasksResponse> {
  return useQuery({
    queryKey: ['preTranscriptionTasks'],
    queryFn: () => preTranscriptionService.getNextTask(),
    staleTime: 30000, // 30 seconds
  })
}

export function useSubmitPreTranscriptionEvaluation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (evaluations: PreTranscriptionEvaluationItem[]) =>
      preTranscriptionService.submitEvaluation(evaluations),
    onSuccess: () => {
      // Invalidate the tasks query so next fetch gets new tasks
      queryClient.invalidateQueries({ queryKey: ['preTranscriptionTasks'] })
    },
  })
}
