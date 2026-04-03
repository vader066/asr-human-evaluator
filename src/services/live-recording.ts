export async function transcribeAudio(blobUrl: string): Promise<{ data: string }> {
  // Fetch the blob from the URL
  const response = await fetch(blobUrl)
  const audioBlob = await response.blob()

  // Send to the transcription API
  const apiKey = import.meta.env.VITE_ASR_API_KEY
  
  const apiResponse = await fetch(
    'https://translation-api.ghananlp.org/asr/v1/transcribe?language=tw',
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': apiKey,
        'Content-Type': 'audio/mpeg',
      },
      body: audioBlob,
    },
  )

  if (!apiResponse.ok) {
    throw new Error(
      `API error: ${apiResponse.status} ${apiResponse.statusText}`,
    )
  }

  const result = await apiResponse.json()
  return { data: result.transcription || result.data || JSON.stringify(result) }
}
