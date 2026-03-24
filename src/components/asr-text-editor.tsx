import { createPortal } from 'react-dom'
import { cn } from '#/lib/utils'
import { TEXT_CURSOR } from '#/lib/cursors'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown2, Back, Edit2, Trash } from 'iconsax-reactjs'

type Token =
  | {
      type: 'word'
      text: string
      id: number
      original: boolean
      replacement?: string
    }
  | {
      type: 'punctuation'
      text: string
      id: number
      original: boolean
      replacement?: string
    }

function tokenize(fullText: string): Token[] {
  let counter = 0
  return fullText.split(' ').flatMap((word) => {
    const match = word.match(/^(.*?)([.,!?;:]?)$/)
    if (!match)
      return [{ type: 'word', text: word, id: counter++, original: true }]
    const [, text, punctuation] = match
    const tokens: Token[] = []
    if (text) tokens.push({ type: 'word', text, id: counter++, original: true })
    if (punctuation)
      tokens.push({
        type: 'punctuation',
        text: punctuation,
        id: counter++,
        original: true,
      })
    return tokens
  })
}

const serializeTokens = (tokens: Token[]) =>
  tokens.map((t) => t.replacement ?? t.text).join(' ')

export function ASRTextEditor({
  fullText,
  onIsModifiedChange,
}: {
  fullText: string
  onIsModifiedChange?: (isModified: boolean) => void
}) {
  const originalTokensRef = useRef<Token[]>(tokenize(fullText))
  const [tokens, setTokens] = useState<Token[]>(originalTokensRef.current)

  const firstWordIndices = new Set<number>()
  firstWordIndices.add(0) // actual first word

  tokens.forEach((token, index) => {
    if (token.type === 'punctuation' && token.text === '.') {
      // find the next word token after this fullstop
      const nextWordIndex = tokens.findIndex(
        (t, i) => i > index && t.type === 'word',
      )
      if (nextWordIndex !== -1) firstWordIndices.add(nextWordIndex)
    }
  })

  const isModified = useMemo(() => {
    return (
      serializeTokens(tokens) !== serializeTokens(originalTokensRef.current)
    )
  }, [tokens])

  useEffect(() => {
    onIsModifiedChange?.(isModified)
  }, [isModified, onIsModifiedChange])

  const deleteWord = (index: number) => {
    setTokens((prev) => prev.filter((_, i) => i !== index))
  }
  const handleInsert = (
    index: number,
    newWord: string,
    position: 'left' | 'right' = 'right',
  ) => {
    if (newWord.trim() === '') return
    const newToken: Token = {
      type: 'word',
      text: newWord,
      id: Date.now(),
      original: false,
    }
    const insertIndex = position === 'left' ? index : index + 1
    setTokens((prev) => [
      ...prev.slice(0, insertIndex),
      newToken,
      ...prev.slice(insertIndex),
    ])
  }

  const handleEditSave = (id: number, replacement: string) => {
    setTokens((prev) => {
      return prev.map((token) =>
        token.id === id ? { ...token, replacement } : token,
      )
    })
  }
  const handleReset = (id: number) => {
    setTokens((prev) => {
      return prev.map((token) =>
        token.id === id ? { ...token, replacement: undefined } : token,
      )
    })
  }

  return (
    <div className="w-full border border-black/10 bg-gray-100/10 p-4 rounded-2xl flex flex-wrap gap-4 text-base text-black/70 font-medium">
      {tokens.map((token, index) => {
        if (token.type === 'punctuation') {
          return <PunctuationButton key={token.id} punctuation={token.text} />
        }

        return (
          <WordButton
            firstWord={firstWordIndices.has(index)}
            id={token.id}
            original={token.original}
            onReset={handleReset}
            onInsert={(newWord, position) =>
              handleInsert(index, newWord, position)
            }
            onEditSave={handleEditSave}
            onDelete={() => deleteWord(index)}
            key={token.id}
            word={token.text}
          />
        )
      })}
    </div>
  )
}
type wordButtonProps = {
  original: boolean
  firstWord?: boolean
  word: string
  id: number
  onEditSave: (id: number, replacement: string) => void
  onReset: (id: number) => void
  onDelete: () => void
  onInsert: (newWord: string, position?: 'left' | 'right') => void
}
function WordButton({
  original,
  firstWord = false,
  word,
  id,
  onEditSave,
  onReset,
  onDelete,
  onInsert,
}: wordButtonProps) {
  const [marked, setMarked] = useState(false)
  const [editing, setEditing] = useState(false)
  const [insertingPosition, setInsertingPosition] = useState<
    'left' | 'right' | null
  >(null)
  const [insertValue, setInsertValue] = useState('')
  const [replacementInput, setReplacementInput] = useState('')
  const [replacementSaved, setReplacementSaved] = useState('')
  const isEdited = replacementSaved !== ''
  const inserting = insertingPosition !== null

  const toggleMark = () => {
    if (!original) return
    if (isEdited) return
    setEditing(false)
    setMarked(!marked)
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
    onEditSave(id, replacementInput)
    setReplacementSaved(replacementInput)
  }

  const handleReset = () => {
    onReset(id)
    setReplacementInput('')
    setReplacementSaved('')
  }

  const handleInsertSave = () => {
    setInsertingPosition(null)
    onInsert(insertValue, insertingPosition || 'right')
    setInsertValue('')
    // add new word token after current word
  }

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing || inserting) {
      inputRef.current?.focus()
    }
  }, [editing, inserting])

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
      {inserting &&
        createPortal(
          <div
            onClick={() => setInsertingPosition(null)}
            className="fixed inset-0 bg-black/70 z-10"
          />,
          document.body,
        )}
      {firstWord && (
        <button
          onClick={() => setInsertingPosition('left')}
          style={{
            cursor: `${TEXT_CURSOR}, auto`,
          }}
          className={cn('group absolute left-0 -translate-x-full w-4 h-full', {
            'z-20': insertingPosition === 'left',
          })}
        >
          {insertingPosition === 'left' && (
            <input
              ref={inputRef}
              onClick={(e) => {
                e.stopPropagation()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleInsertSave()
                }
              }}
              value={insertValue}
              onChange={(e) => setInsertValue(e.target.value)}
              placeholder="Enter insertion"
              className="absolute -top-[30%] left-0 pr-0 max-w-37.5 border border-black/10 text-sm focus:outline-0 bg-white px-4 py-3 rounded-2xl -translate-y-full"
            />
          )}
          <span
            className={cn(
              'absolute top-[30%] -translate-y-full left-1/2 -translate-x-1/2 text-blue-900 opacity-0 group-hover:opacity-100',
              { 'opacity-100 text-blue-500': insertingPosition === 'left' },
            )}
          >
            <ArrowDown2 variant="Bold" className="" size={20} />
          </span>
        </button>
      )}
      <button
        onClick={toggleMark}
        className={cn(
          'group relative bg-white cursor-pointer h-9 shadow-sm border border-black/10 rounded-xl transition',
          { ' scale-75 mx-2': marked },
          { ' scale-75 mx-2': !original },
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
        {(marked || !original) && !editing && (
          <button
            onClick={handleEdit}
            className="absolute -top-[50%] -left-6.25 hover:scale-110 cursor-pointer transition bg-white size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Edit2 size={15} />
          </button>
        )}
        {(marked || !original) && !editing && !isEdited && (
          <button
            onClick={handleDelete}
            className="absolute -top-[50%] text-red-500 -right-6.25 hover:scale-110 cursor-pointer transition bg-white size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Trash size={15} />
          </button>
        )}
        {(marked || !original) && !editing && isEdited && (
          <button
            onClick={handleReset}
            className="absolute -top-[50%] text-red-500 -right-6.25 hover:scale-110 cursor-pointer transition bg-white size-8 flex items-center justify-center border border-black/10 rounded-full opacity-0 group-hover:opacity-100"
          >
            <Back size={15} />
          </button>
        )}
        <span
          className={cn(
            'h-full w-full hover:bg-gray-200/5 rounded-xl px-3 py-1.5 transition',
            { 'bg-red-500/10 hover:bg-red-500/10': marked },
            { 'bg-green-500/20 hover:bg-green-500/20': !original },
            { 'bg-yellow-500/10 hover:bg-yellow-500/10': isEdited },
          )}
        >
          {replacementSaved ? replacementSaved : word}
        </span>
      </button>
      <button
        onClick={() => setInsertingPosition('right')}
        style={{
          cursor: `${TEXT_CURSOR}, auto`,
        }}
        className={cn('group absolute right-0 translate-x-full w-4 h-full', {
          'z-20': insertingPosition === 'right',
        })}
      >
        {insertingPosition === 'right' && (
          <input
            ref={inputRef}
            onClick={(e) => {
              e.stopPropagation()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleInsertSave()
              }
            }}
            value={insertValue}
            onChange={(e) => setInsertValue(e.target.value)}
            placeholder="Enter insertion"
            className="absolute -top-[30%] left-0 max-w-37.5 -translate-x-1/2 border border-black/10 text-sm focus:outline-0 bg-white px-4 py-3 rounded-2xl -translate-y-full"
          />
        )}
        <span
          className={cn(
            'absolute top-[30%] -translate-y-full left-1/2 -translate-x-1/2 text-blue-900 opacity-0 group-hover:opacity-100',
            { 'opacity-100 text-blue-500': insertingPosition === 'right' },
          )}
        >
          <ArrowDown2 variant="Bold" className="" size={20} />
        </span>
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
