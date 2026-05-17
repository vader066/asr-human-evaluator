import api from './auth/client'

export interface PreTranscribedSample {
  id: number
  filename: string
  language: string
  transcription: string
  audio_url: string
  created_at: string
}

export interface TaskWithSample {
  task_id: number
  sample: PreTranscribedSample
}

export interface GetTasksResponse {
  tasks: TaskWithSample[]
}

export interface PreTranscriptionEvaluationItem {
  task_id: number
  reference_text: string
  reference_word_count: number
  substitution_count: number
  deletion_count: number
  insertion_count: number
}

export interface PreTranscriptionEvaluationRequest {
  evaluations: PreTranscriptionEvaluationItem[]
}

export interface PreTranscriptionEvaluation {
  id: number
  sample_id: number
  user_id: string
  reference_text: string
  reference_word_count: number
  substitution_count: number
  deletion_count: number
  insertion_count: number
  submitted_at: string
}

export const preTranscriptionService = {
  async getNextTask(): Promise<GetTasksResponse> {
    const response = await api.get<GetTasksResponse>(
      '/api/v1/pre-transcriptions/tasks',
    )
    return response.data
  },

  async submitEvaluation(
    evaluations: PreTranscriptionEvaluationItem[],
  ): Promise<PreTranscriptionEvaluation[]> {
    const response = await api.post<PreTranscriptionEvaluation[]>(
      '/api/v1/pre-transcriptions/evaluate',
      {
        evaluations,
      },
    )
    return response.data
  },
}
