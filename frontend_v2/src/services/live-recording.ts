import api from './auth/client'
import { AuthError } from '#/types/auth'

export interface TranscriptionResponse {
  id: string
  model: string
  transcription: string
  duration_seconds: number
  audio_file_id: string
}

export interface TranscriptionEvaluation {
  id: string
  transcription_id: string
  evaluator_id: string
  reference_text: string
  reference_word_count: number
  substitution_count: number
  deletion_count: number
  insertion_count: number
  evaluated_at: string
}

export const recordingService = {
  async transcribeAudio(blobUrl: string): Promise<TranscriptionResponse> {
    try {
      // Fetch the blob from the URL
      const response = await fetch(blobUrl)
      const audioBlob = await response.blob()

      // Construct form data
      const formData = new FormData()
      formData.append('file', audioBlob)

      // Call backend API using axios
      const apiResponse = await api.post<TranscriptionResponse>(
        '/api/v1/transcribe',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      )

      return apiResponse.data
    } catch (error) {
      throw new AuthError('Failed to transcribe audio', 500, error)
    }
  },

  async submitTranscriptionEvaluation(
    transcriptionId: string,
    referenceText: string,
    referenceWordCount: number,
    substitutionCount: number,
    deletionCount: number,
    insertionCount: number,
  ): Promise<TranscriptionEvaluation> {
    try {
      const response = await api.post<TranscriptionEvaluation>(
        '/api/v1/transcription/evaluate',
        {
          transcription_id: transcriptionId,
          reference_text: referenceText,
          reference_word_count: referenceWordCount,
          substitution_count: substitutionCount,
          deletion_count: deletionCount,
          insertion_count: insertionCount,
        },
      )

      return response.data
    } catch (error) {
      throw new AuthError(
        'Failed to submit transcription evaluation',
        500,
        error,
      )
    }
  },
}
