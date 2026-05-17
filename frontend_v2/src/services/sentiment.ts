import api from './auth/client'

export interface SentimentLabel {
  id: string
  name: string
  description: string
}

export interface SentimentPrediction {
  id: string
  transcription_id: string
  model_id: string
  predicted_sentiment_id: string
  created_at: string
}

export interface SentimentEval {
  id: string
  prediction_id: string
  evaluator_id: string
  is_correct: boolean
  actual_sentiment_id: string
  evaluated_at: string
}

export const sentimentService = {
  async predictSentiment(
    audioBlob: Blob,
    language: string,
  ): Promise<SentimentPrediction> {
    const formData = new FormData()
    formData.append('file', audioBlob)
    formData.append('language', language)

    const response = await api.post<SentimentPrediction>(
      '/api/v1/sentiment/predict',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    )
    return response.data
  },

  async getSentimentLabels(): Promise<SentimentLabel[]> {
    const response = await api.get<SentimentLabel[]>('/api/v1/sentiment/labels')
    return response.data
  },

  async evaluateSentiment(
    predictionId: string,
    isCorrect: boolean,
    actualSentimentId?: string,
  ): Promise<SentimentEval> {
    const response = await api.post<SentimentEval>(
      '/api/v1/sentiment/evaluate',
      {
        prediction_id: predictionId,
        is_correct: isCorrect,
        actual_sentiment_id: actualSentimentId,
      },
    )
    return response.data
  },
}
