type ModuleType = 'transcription' | 'sentiment' | 'both'

interface ModuleToggleProps {
  value: ModuleType
  onChange: (value: ModuleType) => void
}

export function ModuleToggle({ value, onChange }: ModuleToggleProps) {
  return (
    <div className="flex gap-2 bg-white rounded-lg border border-[#b2c9ff] p-1">
      <button
        onClick={() => onChange('transcription')}
        className={`px-4 py-2 rounded font-medium transition-colors ${
          value === 'transcription'
            ? 'bg-[#6366f1] text-white'
            : 'bg-white text-[#230c33] hover:bg-gray-100'
        }`}
      >
        Transcription
      </button>
      <button
        onClick={() => onChange('sentiment')}
        className={`px-4 py-2 rounded font-medium transition-colors ${
          value === 'sentiment'
            ? 'bg-[#6366f1] text-white'
            : 'bg-white text-[#230c33] hover:bg-gray-100'
        }`}
      >
        Sentiment
      </button>
      <button
        onClick={() => onChange('both')}
        className={`px-4 py-2 rounded font-medium transition-colors ${
          value === 'both'
            ? 'bg-[#6366f1] text-white'
            : 'bg-white text-[#230c33] hover:bg-gray-100'
        }`}
      >
        Both
      </button>
    </div>
  )
}
