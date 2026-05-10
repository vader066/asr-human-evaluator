import { WithWallpaper } from '#/components/WallpaperBackground'
import { createFileRoute } from '@tanstack/react-router'
import { ASRTextEditor } from '#/components/asr-text-editor'
import { useRef, useState, useMemo, useEffect } from 'react'
import { ArrowLeft2, ArrowRight2, Refresh2 } from 'iconsax-reactjs'
import Confetti from 'react-confetti'
import { cn } from '#/lib/utils'
import type { Token } from '#/types'
export const Route = createFileRoute('/app/tutorial')({
  component: RouteComponent,
})

type Section = 'flag' | 'delete' | 'edit' | 'insert'

const SECTIONS: { id: Section; title: string; description: string }[] = [
  {
    id: 'flag',
    title: 'Flag Words',
    description: 'Flag words by clicking on them',
  },
  {
    id: 'delete',
    title: 'Delete Words',
    description: 'Delete extra words by hovering and clicking the trash icon',
  },
  {
    id: 'edit',
    title: 'Edit Words',
    description: 'Edit wrong or misspelled words by clicking the pencil icon',
  },
  {
    id: 'insert',
    title: 'Insert Words',
    description:
      'Insert missing words by hovering between words and clicking when cursor turns blue',
  },
]

const SAMPLE_TEXT = 'yɛfrɛ me Humphrey mmm'

function RouteComponent() {
  const editorRef = useRef<{ getTokens: () => Token[] }>(null)
  const [currentSection, setCurrentSection] = useState<Section>('flag')
  const [completed, setCompleted] = useState(false)
  const [tokens, setTokens] = useState<Token[]>([])
  const [resetKey, setResetKey] = useState<number>(0)

  const sectionIndex = SECTIONS.findIndex((s) => s.id === currentSection)
  const currentSectionData = SECTIONS[sectionIndex]

  // Poll editor state for changes
  useEffect(() => {
    const interval = setInterval(() => {
      const currentTokens = editorRef.current?.getTokens() ?? []
      setTokens(currentTokens)
    }, 100)
    return () => clearInterval(interval)
  }, [])

  const isNextEnabled = useMemo(() => {
    if (!tokens.length) return false

    if (currentSection === 'flag') {
      // Check if "mmm" is marked
      return tokens.some((t) => t.text === 'mmm' && t.marked)
    }
    if (currentSection === 'delete') {
      // Check if "mmm" is deleted
      return tokens.find((t) => t.text === 'mmm')?.deleted ?? false
    }
    if (currentSection === 'edit') {
      // Check if "Humphrey" has a replacement
      return tokens.some((t) => t.text === 'Humphrey' && t.replacement)
    }
    if (currentSection === 'insert') {
      // Check if an inserted word exists (original: false)
      return tokens.some((t) => !t.original && t.type === 'word')
    }
    return false
  }, [tokens, currentSection])

  const handleNext = () => {
    if (sectionIndex < SECTIONS.length - 1) {
      setCurrentSection(SECTIONS[sectionIndex + 1].id)
    } else {
      setCompleted(true)
    }
  }

  const handlePrevious = () => {
    if (sectionIndex > 0) {
      setCurrentSection(SECTIONS[sectionIndex - 1].id)
    }
  }

  const handleReset = () => {
    setCurrentSection('flag')
    setCompleted(false)
  }

  if (completed) {
    return (
      <div className="w-full min-h-screen flex flex-col bg-linear-to-br from-[#f3faf5] to-[#e7f0e8]">
        <Confetti
          width={typeof window !== 'undefined' ? window.innerWidth : 0}
          height={typeof window !== 'undefined' ? window.innerHeight : 0}
          numberOfPieces={200}
          gravity={0.4}
          initialVelocityY={12}
          initialVelocityX={6}
          recycle={false}
        />
        <WithWallpaper
          color="black"
          opacity={0.03}
          className="w-full h-89 rounded-b-[48px] mb-8 flex justify-end bg-linear-to-r from-[#4fb8b2]/20 to-[#2f6a4a]/20 overflow-hidden flex-col pb-12 gap-8 border-b border-[#173a40]/14 p-8"
        >
          <h1 className="text-6xl text-center font-uber text-[#173a40] font-bold">
            🎉 Tutorial Complete!
          </h1>
          <p className="text-[#416166] text-lg text-center font-medium">
            You've mastered all the editing features.
            <br />
            You're ready to evaluate ASR transcriptions!
          </p>
        </WithWallpaper>

        <div className="flex justify-center gap-4 flex-wrap px-6 mb-8">
          <button
            onClick={() => (window.location.href = '/app/live-record')}
            className="px-8 py-3 bg-[#4fb8b2] hover:bg-[#328f97] text-white font-semibold rounded-2xl transition-all shadow-lg hover:shadow-xl"
          >
            Start Evaluating
          </button>
          <button
            onClick={handleReset}
            className="px-8 py-3 bg-white border-2 border-[#173a40] text-[#173a40] font-semibold rounded-2xl hover:bg-[#f3faf5] transition-all"
          >
            Restart Tutorial
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full min-h-screen flex flex-col bg-linear-to-br from-[#f3faf5] to-[#e7f0e8]">
      {/* Header */}
      <WithWallpaper
        color="black"
        opacity={0.03}
        className="w-full h-89 rounded-b-[48px] mb-8 flex justify-end bg-linear-to-r from-[#4fb8b2]/20 to-[#2f6a4a]/20 overflow-hidden flex-col pb-12 gap-8 border-b border-[#173a40]/14 p-8"
      >
        <h1 className="text-5xl text-center font-uber text-[#173a40] font-bold">
          How to Use the Editor
        </h1>

        {/* Progress Bars */}
        <div className="flex gap-3 max-w-2xl mx-auto w-full">
          {SECTIONS.map((section, index) => (
            <div
              key={section.id}
              className="flex-1 flex flex-col gap-2 items-center"
            >
              <div className="w-full h-1.5 rounded-full bg-white/40 overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all duration-300',
                    index < sectionIndex
                      ? 'w-full bg-[#2f6a4a]'
                      : index === sectionIndex
                        ? 'w-full bg-[#4fb8b2]'
                        : 'w-0 bg-gray-300',
                  )}
                />
              </div>
              <span className="text-xs font-semibold text-[#416166]">
                {section.title}
              </span>
            </div>
          ))}
        </div>
      </WithWallpaper>

      {/* Main Content */}
      <div className="flex-1 px-8 pb-12">
        <div className="max-w-3xl mx-auto">
          {/* Section Content */}
          <div className="bg-white rounded-3xl shadow-lg p-8 border border-[#173a40]/14">
            {/* Section Number & Title */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-sm font-bold text-white bg-[#4fb8b2] px-3 py-1 rounded-full">
                  Step {sectionIndex + 1} of {SECTIONS.length}
                </span>
              </div>
              <h2 className="text-4xl font-bold text-[#173a40] mb-2">
                {currentSectionData.title}
              </h2>
              <p className="text-lg text-[#416166] font-medium">
                {currentSectionData.description}
              </p>
            </div>

            {/* Instructions */}
            <div className="bg-linear-to-r from-[#4fb8b2]/10 to-[#2f6a4a]/10 rounded-2xl p-6 mb-8 border border-[#4fb8b2]/20">
              <h3 className="font-semibold text-[#173a40] mb-2">
                📋 Instructions:
              </h3>
              <p className="text-[#416166] font-medium mb-3">
                {currentSection === 'flag' &&
                  'Click on the word "mmm" to flag it'}
                {currentSection === 'delete' &&
                  'Hover over "mmm" and click the trash icon to delete it'}
                {currentSection === 'edit' &&
                  'First flag the word "Humphrey" and then hover over it and click the pencil icon. Replace by typing your first name in the input field and hitting the enter key'}
                {currentSection === 'insert' &&
                  'Hover between words and click when the cursor turns blue. Insert your surname as the last word'}
              </p>
              <p className="text-xs text-[#416166]/70">
                💡 Tip: Click the refresh icon to reset the editor and start
                over
              </p>
            </div>

            {/* Editor */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-semibold text-[#173a40]">
                  Sample Text:
                </label>
                <button
                  onClick={() => setResetKey((k) => k + 1)}
                  className="p-1.5 flex items-center justify-center rounded-lg hover:bg-gray-200 transition-colors"
                  title="Reset editor"
                >
                  <Refresh2
                    variant="Broken"
                    size={18}
                    className="text-[#4fb8b2]"
                  />
                </button>
              </div>
              <ASRTextEditor
                key={resetKey}
                ref={editorRef}
                fullText={SAMPLE_TEXT}
              />
            </div>

            {/* Success Message */}
            {isNextEnabled && (
              <div className="bg-[#2f6a4a]/10 border border-[#2f6a4a]/50 rounded-2xl p-4 mb-8">
                <p className="text-[#2f6a4a] font-semibold flex items-center gap-2">
                  ✓ Great! You're ready to proceed
                </p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 gap-4">
            <button
              onClick={handlePrevious}
              disabled={sectionIndex === 0}
              className={cn(
                'flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold transition-all',
                sectionIndex === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border-2 border-[#173a40] text-[#173a40] hover:bg-[#f3faf5]',
              )}
            >
              <ArrowLeft2 size={20} />
              Previous
            </button>

            <div className="flex-1 text-center text-sm text-[#416166] font-medium">
              {sectionIndex + 1} / {SECTIONS.length}
            </div>

            <button
              onClick={handleNext}
              disabled={!isNextEnabled}
              className={cn(
                'flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold transition-all',
                isNextEnabled
                  ? 'bg-[#4fb8b2] hover:bg-[#328f97] text-white shadow-lg hover:shadow-xl'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed',
              )}
            >
              {sectionIndex === SECTIONS.length - 1 ? 'Complete' : 'Next'}
              <ArrowRight2 size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
