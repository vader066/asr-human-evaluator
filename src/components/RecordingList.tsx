import { cn } from '#/lib/utils'
import type { PreRecording } from '#/services/pre-recorded'
import { ArrowDown2, PathTool } from 'iconsax-reactjs'
import { useState } from 'react'
import { ASRTextEditor } from './asr-text-editor'
import AudioPlayer from './audio-player'

export function RecordingList({ recordings }: { recordings: PreRecording[] }) {
  return (
    <div className="w-full flex-flex-col">
      {recordings.map((item, index) => {
        return (
          <ListItem
            preRecording={item}
            index={index + 1}
            lastItem={index === recordings.length - 1}
          />
        )
      })}
    </div>
  )
}

function ListItem({
  preRecording,
  lastItem = false,
  index,
}: {
  preRecording: PreRecording
  lastItem: boolean
  index: number
}) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [isModified, setIsModified] = useState(false)
  const fileName = preRecording.audioSrc.split('/').pop()
  return (
    <div className="w-full flex flex-col">
      <div
        role="button"
        onClick={() => setShowDropdown(!showDropdown)}
        className={cn(
          'flex items-center cursor-pointer hover:bg-purple-500/5 hover:border-purple-500/10 gap-3 py-4 px-3 border border-b-0 w-full border-black/10',
          { 'border-b': showDropdown || lastItem },
          { 'rounded-b-2xl': lastItem && !showDropdown },
          { 'rounded-t-2xl': index === 1 },
        )}
      >
        <span>{fileName!}</span>
        <button className="p-1 flex items-center gap-3 cursor-pointer  ml-auto">
          {isModified && (
            <PathTool variant="Broken" size={20} className="text-[#FF9500]" />
          )}
          <ArrowDown2
            variant="Broken"
            className={cn(
              'transition-transform duration-200',
              showDropdown && 'rotate-180',
            )}
          />
        </button>
      </div>
      <div
        className={cn('w-full flex overflow-hidden flex-col gap-4 h-0', {
          'h-fit p-2 py-3': showDropdown,
        })}
      >
        <AudioPlayer src={preRecording.audioSrc} />
        <ASRTextEditor
          fullText={preRecording.output}
          onIsModifiedChange={setIsModified}
        />
      </div>
    </div>
  )
}
