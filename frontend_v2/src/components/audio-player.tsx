import { cn } from '#/lib/utils'
import { Pause, Play } from 'iconsax-reactjs'
import { useState, useRef, useEffect } from 'react'

export default function AudioPlayer({
  src,
  onFirstListen,
}: {
  src: string
  onFirstListen: () => void
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [listened, setListened] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)

  const animationRef = useRef<number>(null)

  const startTracking = () => {
    const tick = () => {
      if (!audioRef.current) return
      setCurrentTime(audioRef.current.currentTime)
      animationRef.current = requestAnimationFrame(tick)
    }
    animationRef.current = requestAnimationFrame(tick)
  }

  const stopTracking = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }
  }

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      stopTracking()
    } else {
      audio.play()
      startTracking()
    }
    setIsPlaying(!isPlaying)
  }

  //get audio duration after metadata is loaded
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
    }

    const handleEnded = () => {
      setIsPlaying(false)
      stopTracking()
      setListened(true)
      onFirstListen()
    }

    // if metadata already loaded grab duration immediately
    if (audio.duration) {
      setDuration(audio.duration)
    }

    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [])

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = Number(e.target.value)
    if (!audioRef.current) return
    audioRef.current.currentTime = newTime
    setCurrentTime(newTime)
  }

  return (
    <div className="flex items-center gap-4 sm:w-auto w-1/2">
      <audio ref={audioRef} src={src} />

      <button
        className={cn(
          'cursor-pointer',
          { 'text-[#800080]': !listened },
          { 'text-black/70': listened },
        )}
        onClick={togglePlay}
      >
        {isPlaying ? <Pause variant="Bold" /> : <Play variant="Bold" />}
      </button>

      <input
        type="range"
        id="slider"
        className="w-56 "
        min={0}
        step={0.001}
        max={duration}
        value={currentTime}
        onChange={handleSeek}
        style={{
          background: `linear-gradient(to right, rgba(128, 0, 128, 0.527) ${(currentTime / duration) * 100}%, rgba(128, 0, 128, 0.14) ${(currentTime / duration) * 100}%)`,
        }}
      />

      <span className="flex items-center justify-between sm:w-20 w-0">
        <span className="w-fit text-nowrap">{formatTime(currentTime)}</span>
        <span>/</span>
        <span className="w-fit text-nowrap">{formatTime(duration)}</span>
      </span>
    </div>
  )
}

export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
