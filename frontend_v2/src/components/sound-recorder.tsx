import { useReactMediaRecorder } from 'react-media-recorder'
import AudioPlayer, { formatTime } from './audio-player'
import { Microphone, Send, Stop, Trash } from 'iconsax-reactjs'
import { useRef, useState } from 'react'

export function AudioRecorder({
  onSend,
  disableDelete,
  disableSend,
}: {
  disableDelete: boolean
  disableSend: boolean
  onSend: (blobUrl: string) => void
}) {
  const {
    status,
    startRecording,
    stopRecording,
    mediaBlobUrl,
    clearBlobUrl,
    error,
  } = useReactMediaRecorder({
    audio: true,
    video: false,
    blobPropertyBag: { type: 'audio/mpeg' },
  })

  let errMsg = ''
  if (error) {
    if (error.includes('permission_denied')) {
      errMsg =
        'Microphone access is blocked. Please allow microphone access in your browser settings and refresh the page.'
    } else {
      errMsg = `Error: ${error}`
    }
  }

  const [seconds, setSeconds] = useState(0)
  const timerRef = useRef<NodeJS.Timeout>(undefined)
  const start = () => {
    try {
      setSeconds(0)
      startRecording()
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        alert(
          'Microphone is blocked. Go to your browser settings and allow microphone access for this site, then refresh.',
        )
      }
    }
  }

  const stop = () => {
    stopRecording()
    clearInterval(timerRef.current)
  }
  const handleSubmit = () => {
    if (!mediaBlobUrl) return
    onSend(mediaBlobUrl)
  }

  const isIdle = status === 'acquiring_media' || status === 'idle'
  return (
    <div className="flex flex-col gap-5">
      {errMsg && <div className="text-red-500">Error: {errMsg}</div>}
      <div className="flex flex-col items-center  gap-4">
        {!disableDelete && (
          <div className="flex items-center w-full justify-center py-6">
            {isIdle && (
              <div className="flex flex-col gap-3 items-center">
                <button
                  disabled={status === 'acquiring_media'}
                  className="cursor-pointer size-32 hover:scale-95 transition rounded-full shadow-lg flex items-center justify-center bg-[#ffd6ff] text-[#800080]"
                  onClick={start}
                >
                  <Microphone variant="Bold" size={30} />
                </button>
                <span className="text-sm text-black/30 italic">
                  Click to start recording
                </span>
              </div>
            )}
            {status === 'recording' && (
              <button
                className="cursor-pointer size-32 rounded-full shadow-lg flex items-center justify-center bg-[#ffd6ff] text-[#800080]"
                onClick={stop}
              >
                <Stop variant="Bold" size={25} />
              </button>
            )}
          </div>
        )}
        <div className="flex sm:gap-8 gap-5 w-fit items-center">
          {!disableDelete && status === 'stopped' && mediaBlobUrl && (
            <Trash
              role="button"
              onClick={() => {
                clearBlobUrl()
              }}
              variant="Bulk"
              size={20}
              className="text-red-500 cursor-pointer hover:scale-110"
            />
          )}
          {mediaBlobUrl && (
            <div className="flex items-center gap-4 ">
              <AudioPlayer src={mediaBlobUrl} onFirstListen={() => {}} />
            </div>
          )}
          {status === 'recording' && (
            <div className="flex items-center text-red-500 gap-4">
              {formatTime(seconds)}
            </div>
          )}
          {mediaBlobUrl && !disableSend && (
            <div className="flex items-center sm:ml-5 ml-2 transition-all">
              <Send
                role="button"
                onClick={handleSubmit}
                variant="Bold"
                className="text-green-600 cursor-pointer hover:scale-110"
                size={28}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
