import { cn } from '#/lib/utils'
import type { PreRecording } from '#/services/pre-recorded'
import { ArrowDown2, Refresh2, VolumeMute } from 'iconsax-reactjs'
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
  const [listened, setListened] = useState(false)
  const fileName = preRecording.audioSrc.split('/').pop()
  const [resetKey, setResetKey] = useState<number>(0)
  return (
    <div className="w-full flex flex-col">
      <div
        role="button"
        onClick={() => setShowDropdown(!showDropdown)}
        className={cn(
          'flex items-center cursor-pointer hover:bg-purple-500/5 hover:border-purple-500/10 gap-5 py-4 px-3 border border-b-0 w-full border-black/10',
          { 'border-b': showDropdown || lastItem },
          { 'rounded-b-2xl': lastItem && !showDropdown },
          { 'rounded-t-2xl': index === 1 },
          {
            'bg-purple-500/5 border-purple-500/50 hover:border-purple-500/50':
              showDropdown,
          },
        )}
      >
        <span>{fileName!}</span>
        <VolumeMute
          variant="Bold"
          size={20}
          className={cn(
            { 'text-black/10': listened },
            { 'text-green-500': !listened },
          )}
        />
        <div className="h-8 flex items-center gap-3 cursor-pointer  ml-auto">
          {isModified && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                setResetKey((k) => k + 1)
              }}
              className="p-1 flex items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <Refresh2 variant="Broken" size={20} className="text-[#FF9500]" />
            </button>
          )}
          <ArrowDown2
            variant="Broken"
            className={cn(
              'transition-transform duration-200',
              showDropdown && 'rotate-180',
            )}
          />
        </div>
      </div>
      <div
        className={cn(
          'w-full flex overflow-hidden flex-col gap-4 border-purple-500/50 h-0',
          {
            'h-fit p-2 md:px-5 px-2 pt-8 pb-0 border border-t-0 rounded-b-2xl mb-5':
              showDropdown,
          },
        )}
      >
        <AudioPlayer
          onFirstListen={() => setListened(true)}
          src={preRecording.audioSrc}
        />
        <ASRTextEditor
          key={resetKey}
          fullText={preRecording.output}
          onIsModifiedChange={setIsModified}
        />

        <div className="h-9 mt-8 border-t bg-purple-500/5 border-purple-500/50 w-auto md:-mx-5 -mx-2"></div>
      </div>
    </div>
  )
}
