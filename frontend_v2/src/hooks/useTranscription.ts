import { useMutation, type UseMutationResult } from '@tanstack/react-query'
import {
  recordingService,
  type TranscriptionResponse,
  type TranscriptionEvaluation,
} from '#/services/live-recording'

export function useTranscribeAudio(): UseMutationResult<
  TranscriptionResponse,
  Error,
  string
> {
  return useMutation({
    mutationFn: (blobUrl: string) => recordingService.transcribeAudio(blobUrl),
  })
}

export function useSubmitTranscriptionEvaluation(): UseMutationResult<
  TranscriptionEvaluation,
  Error,
  {
    transcriptionId: string
    referenceText: string
    referenceWordCount: number
    substitutionCount: number
    deletionCount: number
    insertionCount: number
  }
> {
  return useMutation({
    mutationFn: ({
      transcriptionId,
      referenceText,
      referenceWordCount,
      substitutionCount,
      deletionCount,
      insertionCount,
    }) =>
      recordingService.submitTranscriptionEvaluation(
        transcriptionId,
        referenceText,
        referenceWordCount,
        substitutionCount,
        deletionCount,
        insertionCount,
      ),
  })
}
