import { createPortal } from 'react-dom'
import { cn } from '#/lib/utils'
import { TEXT_CURSOR } from '#/lib/cursors'
import { useEffect, useRef, useState } from 'react'
import { Arrow, ArrowDown3, Back, Edit2, Trash } from 'iconsax-reactjs'

type Token =
  | { type: 'word'; text: string; id: number }
  | { type: 'punctuation'; text: string; id: number }

function tokenize(fullText: string): Token[] {
  let counter = 0
  return fullText.split(' ').flatMap((word) => {
    const match = word.match(/^(.*?)([.,!?;:]?)$/)
    if (!match) return [{ type: 'word', text: word, id: counter++ }]
    const [, text, punctuation] = match
    const tokens: Token[] = []
    if (text) tokens.push({ type: 'word', text, id: counter++ })
    if (punctuation)
      tokens.push({ type: 'punctuation', text: punctuation, id: counter++ })
    return tokens
  })
}

export function ASRTextEditor() {
  const sampleText = `Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.`
  const [tokens, setTokens] = useState<Token[]>(() => tokenize(sampleText))

  const deleteWord = (index: number) => {
    setTokens((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="w-full border border-black/10 bg-gray-100 p-4 rounded-lg flex flex-wrap gap-4 text-base text-primary-foreground font-medium">
      {tokens.map((token, index) => {
        if (token.type === 'punctuation') {
          return <PunctuationButton key={token.id} punctuation={token.text} />
        }

        return (
          <WordButton
            onDelete={() => deleteWord(index)}
            key={token.id}
            word={token.text}
          />
        )
      })}
    </div>
  )
}

function WordButton({
  word,
  onDelete,
}: {
  word: string
  onDelete: () => void
}) {
  const [marked, setMarkekd] = useState(false)
  const [editing, setEditing] = useState(false)
  const [replacementInput, setReplacementInput] = useState('')
  const [replacementSaved, setReplacementSaved] = useState('')
  const isEdited = replacementSaved !== ''

  const toggleMark = () => {
    if (isEdited) return
    setEditing(false)
    setMarkekd(!marked)
  }

  const handleDelete = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation()
    onDelete()
  }

  const handleEdit = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation()
    setEditing(true)
  }

  const handleSave = () => {
    setEditing(false)
    setReplacementSaved(replacementInput)
  }

  const handleReset = () => {
    setReplacementInput('')
    setReplacementSaved('')
  }

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
    }
  }, [editing])

  return (
    <div className={cn('flex relative')}>
      {editing &&
        createPortal(
          <div
            onClick={() => setEditing(false)}
            className="fixed inset-0 bg-black/70 z-10"
          />,
          document.body,
        )}
      <button
        onClick={toggleMark}
        className={cn(
          'group relative bg-primary cursor-pointer shadow-sm rounded-xl transition',
          { ' scale-75 mx-2': marked },
          { 'z-20 bg-white': editing },
        )}
      >
        {editing && (
          <input
            ref={inputRef}
            onClick={(e) => {
              e.stopPropagation()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSave()
              }
            }}
            value={replacementInput}
            onChange={(e) => setReplacementInput(e.target.value)}
            placeholder="Enter replacement"
            className="absolute -top-[30%] bg-white px-4 py-3 rounded-2xl -translate-y-full"
          />
        )}
        {marked && !editing && (
          <button
            onClick={handleEdit}
            className="absolute -top-[50%] -left-6.25 hover:scale-110 cursor-pointer transition bg-primary size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Edit2 size={15} />
          </button>
        )}
        {marked && !editing && !isEdited && (
          <button
            onClick={handleDelete}
            className="absolute -top-[50%] text-red-500 -right-6.25 hover:scale-110 cursor-pointer transition bg-primary size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Trash size={15} />
          </button>
        )}
        {marked && !editing && isEdited && (
          <button
            onClick={handleReset}
            className="absolute -top-[50%] text-red-500 -right-6.25 hover:scale-110 cursor-pointer transition bg-primary size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Back size={15} />
          </button>
        )}
        <span
          className={cn(
            'h-full w-full hover:bg-gray-200/5 rounded-xl px-3 py-1.5 transition',
            { 'bg-red-500/10 hover:bg-red-500/10': marked },
            { 'bg-yellow-500/10 hover:bg-yellow-500/10': isEdited },
          )}
        >
          {replacementSaved ? replacementSaved : word}
        </span>
      </button>
      <button
        style={{
          cursor: `${TEXT_CURSOR}, auto`,
        }}
        className="absolute right-0 translate-x-full w-4 h-full"
      >
        {/* <span className="absolute top-1/3 -translate-y-full left-1/2 -translate-x-1/2 opacity-0 hover:opacity-100">
          <ArrowDown3 variant="Bold" size={20} />
        </span> */}
      </button>
    </div>
  )
}

function PunctuationButton({ punctuation }: { punctuation: string }) {
  const isFullstop = punctuation === '.'
  // const isComma = punctuation === ','
  return (
    <>
      <span className={cn('text-3xl -ml-2')}>{punctuation}</span>
      {isFullstop && <div className="min-w-full" />}
    </>
  )
}
