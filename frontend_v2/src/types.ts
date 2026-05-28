export type Token =
  | {
      type: 'word'
      text: string
      id: number
      original: boolean
      marked: boolean
      replacement?: string
      deleted: boolean
    }
  | {
      type: 'punctuation'
      text: string
      id: number
      original: boolean
      marked: boolean
      replacement?: string
      deleted: boolean
    }

export type MarkedToken = {
  text: string
  index: number // position in original
}

export interface ASRSummary {
  originalText: string
  correctedText: string
  flaggedWords: MarkedToken[]
  flaggedCount: number
}

export type TokenDiff =
  | { type: 'correct'; text: string }
  | { type: 'just_flagged'; text: string } // wrong but user hasn't decided how yet
  | { type: 'substitution'; original: string; replacement: string } // wrong + replaced
  | { type: 'deletion'; text: string } // wrong + deleted
  | { type: 'insertion'; text: string } // new word added

export interface ASRDetailedComparison {
  meta: {
    createdAt: string
    originalText: string
    correctedText: string
    wordErrorRate: number
    totalWords: number
    counts: {
      correct: number
      just_flagged: number // unresolved — still wrong, action pending
      substitutions: number
      deletions: number
      insertions: number
    },
    correctedTextCount: number
  }
  diff: TokenDiff[]
}
