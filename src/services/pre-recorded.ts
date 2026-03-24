import Papa from 'papaparse'
import csvFile from '../assets/metadata.csv'

type AudioOutput = {
  file: string
  text: string
}

export type PreRecording = {
  audioSrc: string
  output: string
}

function mapPreRecordingOutput(data: AudioOutput[]): PreRecording[] {
  const mapped = data.map((item) => {
    const urlPrefix = '/voice-data/'
    return {
      audioSrc: urlPrefix + item.file,
      output: item.text,
    }
  })
  return mapped
}

export const preRecordingService = {
  getPreRecordings(): Promise<PreRecording[]> {
    return new Promise((resolve, reject) => {
      Papa.parse<AudioOutput>(csvFile, {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          resolve(mapPreRecordingOutput(results.data))
        },
        error: (error) => {
          reject(error)
        },
      })
    })
  },
}
