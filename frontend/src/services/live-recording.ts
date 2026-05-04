export async function transcribeAudio(
  blobUrl: string,
): Promise<{ data: string }> {
  // Fetch the blob from the URL
  const response = await fetch(blobUrl)
  const audioBlob = await response.blob()

  //construct form data
  const formData = new FormData()
  formData.append('model_id', 'khaya-ai-v1')
  formData.append('file', audioBlob)

  // call our backend API
  const apiResponse = await fetch('/api/v1/transcribe', {
    method: 'POST',
    body: formData,
  })

  if (!apiResponse.ok) {
    throw new Error(
      `API error: ${apiResponse.status} ${apiResponse.statusText}`,
    )
  }

  const result = await apiResponse.json()
  return { data: result.transcription || result.data || JSON.stringify(result) }
}
