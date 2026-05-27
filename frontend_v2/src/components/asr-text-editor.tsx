import { createPortal } from 'react-dom'
import { cn } from '#/lib/utils'
import { TEXT_CURSOR } from '#/lib/cursors'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react'
import { ArrowDown2, Back, Edit2, Trash } from 'iconsax-reactjs'
import type { Token } from '#/types'

function tokenize(fullText: string): Token[] {
  let counter = 0
  return fullText.split(' ').flatMap((word) => {
    const match = word.match(/^(.*?)([.,!?;:]?)$/)
    if (!match)
      return [
        {
          type: 'word',
          text: word,
          id: counter++,
          original: true,
          marked: false,
          deleted: false,
        },
      ]
    const [, text, punctuation] = match
    const tokens: Token[] = []
    if (text)
      tokens.push({
        type: 'word',
        text,
        id: counter++,
        original: true,
        marked: false,
        deleted: false,
      })
    if (punctuation)
      tokens.push({
        type: 'punctuation',
        text: punctuation,
        id: counter++,
        original: true,
        marked: false,
        deleted: false,
      })
    return tokens
  })
}

const serializeTokens = (tokens: Token[]) =>
  tokens
    .map((t) => `${t.replacement ?? t.text}${t.marked ? '✓' : ''}`)
    .join(' ')

export const ASRTextEditor = forwardRef<
  { getTokens: () => Token[] },
  {
    fullText: string
    onIsModifiedChange?: (isModified: boolean) => void
  }
>(function ASRTextEditor({ fullText, onIsModifiedChange }, ref) {
  const originalTokensRef = useRef<Token[]>(tokenize(fullText))
  const [tokens, setTokens] = useState<Token[]>(originalTokensRef.current)

  useEffect(() => {
    const newTokens = tokenize(fullText)
    originalTokensRef.current = newTokens
    setTokens(newTokens)
  }, [fullText])

  const firstWordIndices = new Set<number>()

  // find the first non-deleted word token
  const firstWordIndex = tokens.findIndex(
    (t) => t.type === 'word' && !t.deleted,
  )
  if (firstWordIndex !== -1) firstWordIndices.add(firstWordIndex)

  tokens.forEach((token, index) => {
    if (token.type === 'punctuation' && token.text === '.') {
      // find the next word token after this fullstop
      const nextWordIndex = tokens.findIndex(
        (t, i) => i > index && t.type === 'word' && !t.deleted,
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

  useImperativeHandle(ref, () => ({
    getTokens: () => tokens,
  }))

  const deleteWord = (index: number) => {
    const tokenToDelete = tokens[index]

    if (!tokenToDelete.original) {
      // for inserted words, remove from array entirely
      setTokens((prev) => prev.filter((token) => token.id !== tokenToDelete.id))
    } else {
      // for original words, just mark as deleted
      setTokens((prev) =>
        prev.map((token) => {
          if (token.id === tokenToDelete.id) {
            return { ...token, deleted: true }
          }
          return token
        }),
      )
    }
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
      marked: false,
      deleted: false,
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

  const handleToggleMark = (id: number) => {
    setTokens((prev) => {
      return prev.map((token) =>
        token.id === id ? { ...token, marked: !token.marked } : token,
      )
    })
  }

  return (
    <div className="w-full border min-h-16 border-black/10 bg-gray-100/10 p-4 rounded-2xl flex flex-wrap gap-4 text-base text-black/70 font-medium">
      {tokens.map((token, index) => {
        if (token.type === 'punctuation') {
          return <PunctuationButton key={token.id} punctuation={token.text} />
        }

        if (token.deleted) {
          return null
        }

        return (
          <WordButton
            firstWord={firstWordIndices.has(index)}
            id={token.id}
            original={token.original}
            marked={token.marked}
            onToggleMark={handleToggleMark}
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
})

type wordButtonProps = {
  original: boolean
  firstWord?: boolean
  word: string
  id: number
  marked: boolean
  onEditSave: (id: number, replacement: string) => void
  onReset: (id: number) => void
  onDelete: () => void
  onToggleMark: (id: number) => void
  onInsert: (newWord: string, position?: 'left' | 'right') => void
}
function WordButton({
  original,
  firstWord = false,
  word,
  id,
  marked,
  onEditSave,
  onReset,
  onDelete,
  onToggleMark,
  onInsert,
}: wordButtonProps) {
  const [editing, setEditing] = useState(false)
  const [insertingPosition, setInsertingPosition] = useState<
    'left' | 'right' | null
  >(null)
  const [insertValue, setInsertValue] = useState('')
  const [replacementInput, setReplacementInput] = useState(word)
  const [replacementSaved, setReplacementSaved] = useState('')
  const isEdited = replacementSaved !== ''
  const inserting = insertingPosition !== null

  const toggleMark = () => {
    if (!original) return
    if (isEdited) return
    setEditing(false)
    onToggleMark(id)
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
          { ' scale-90 mx-2': marked },
          { ' scale-90 mx-2': !original },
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
            className="absolute -top-[40%] text-black/50 hover:text-black/80 -left-2.5 hover:scale-125 cursor-pointer transition flex items-center justify-center opacity-0 group-hover:opacity-100"
          >
            <Edit2 size={20} variant="Bold" />
          </button>
        )}
        {(marked || !original) && !editing && !isEdited && (
          <button
            onClick={handleDelete}
            className="absolute -top-[40%] text-red-500/50 hover:text-red-500 -right-2.5 hover:scale-125 cursor-pointer transition flex items-center justify-center opacity-0 group-hover:opacity-100"
          >
            <Trash size={20} variant="Bold" />
          </button>
        )}
        {(marked || !original) && !editing && isEdited && (
          <button
            onClick={handleReset}
            className="absolute -top-[40%] text-red-500/50 hover:text-red-500 -right-2.25 hover:scale-125 cursor-pointer transition flex items-center justify-center opacity-0 group-hover:opacity-100"
          >
            <Back size={20} variant="Bold" />
          </button>
        )}
        <span
          className={cn(
            'h-full w-full hover:bg-gray-200/5 rounded-xl px-3 py-1.5 transition',
            { 'bg-[#ff4d6d] hover:bg-[#ff4d6d] text-white': marked },
            { 'bg-[#a5be00] hover:bg-[#a5be00] text-white': !original },
            { 'bg-[#FF9500] hover:bg-[#FF9500] text-white': isEdited },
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
