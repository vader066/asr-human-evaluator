import { cn } from '#/lib/utils'
import type { PreRecording } from '#/services/pre-recorded'
import { ArrowDown } from 'iconsax-reactjs'
import { useState } from 'react'
import { ASRTextEditor } from './asr-text-editor'
import AudioPlayer from './audio-player'

export function RecordingList({ recordings }: { recordings: PreRecording[] }) {
  return (
    <div className="w-full flex-flex-col">
      {recordings.map((item, index) => {
        return <ListItem preRecording={item} index={index + 1} />
      })}
    </div>
  )
}

function ListItem({
  preRecording,
  index,
}: {
  preRecording: PreRecording
  index: number
}) {
  const [showDropdown, setShowDropdown] = useState(false)
  const fileName = preRecording.audioSrc.split('/').pop()
  return (
    <div className="w-full flex flex-col">
      <div className="flex items-center gap-3 p-2 py-4 border w-full border-black/10">
        <span className="font-medium">{index}.</span>
        {fileName!}
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="p-2 hover:bg-black/5 rounded-lg ml-auto"
        >
          <ArrowDown />
        </button>
      </div>
      <div
        className={cn('w-full flex flex-col gap-4 h-0', {
          'h-fit': showDropdown,
        })}
      >
        <AudioPlayer src={preRecording.audioSrc} />
        <ASRTextEditor fullText={preRecording.output} />
      </div>
    </div>
  )
}
