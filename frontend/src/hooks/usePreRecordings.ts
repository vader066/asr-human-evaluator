import { preRecordingService, type PreRecording } from '#/services/pre-recorded'
import { useEffect, useState } from 'react'

type UseGetPreRecordingsResult =
  | { isLoading: true; error: null; data: undefined }
  | { isLoading: false; error: string; data: undefined }
  | { isLoading: false; error: null; data: PreRecording[] }

export function useGetPreRecordings(): UseGetPreRecordingsResult {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<PreRecording[] | undefined>(undefined)

  useEffect(() => {
    const fetch = async () => {
      try {
        setIsLoading(true)
        const data = await preRecordingService.getPreRecordings()
        setData(data)
        setError(null)
      } catch (error: any) {
        setError(error.message)
        setData(undefined)
      } finally {
        setIsLoading(false)
      }
    }

    fetch()
  }, [])

  return isLoading
    ? { isLoading: true, error: null, data: undefined }
    : error
      ? { isLoading: false, error, data: undefined }
      : { isLoading: false, error: null, data: data! }
}
