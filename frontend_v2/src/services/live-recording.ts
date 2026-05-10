import api from './auth/client'
import { AuthError } from '#/types/auth'

type TranscribeResponse = {
  transcription?: string
  data?: string
}

export const recordingService = {
  async transcribeAudio(blobUrl: string): Promise<{ data: string }> {
    try {
      // Fetch the blob from the URL
      const response = await fetch(blobUrl)
      const audioBlob = await response.blob()

      // Construct form data
      const formData = new FormData()
      formData.append('model_id', 'khaya-ai-v1')
      formData.append('file', audioBlob)

      // Call backend API using axios
      const apiResponse = await api.post<TranscribeResponse>(
        '/transcribe',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      )

      return {
        data:
          apiResponse.data.transcription ||
          apiResponse.data.data ||
          JSON.stringify(apiResponse.data),
      }
    } catch (error) {
      throw new AuthError('Failed to transcribe audio', 500, error)
    }
  },
}
