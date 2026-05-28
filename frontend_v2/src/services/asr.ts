import type { ASRDetailedComparison, ASRSummary, MarkedToken, Token, TokenDiff } from '#/types';
import jsPDF from 'jspdf'

export function tokensToASRResult(
  tokens: Token[],
  originalText: string,
): { summary: ASRSummary; detail: ASRDetailedComparison } {
  const diff: TokenDiff[] = []
  const flaggedWords: MarkedToken[] = []

  let originalIndex = 0
  let correct = 0
  let just_flagged = 0
  let substitutions = 0
  let deletions = 0
  let insertions = 0

  for (const token of tokens) {
    if (token.type === 'punctuation') continue

    if (!token.original) {
      diff.push({ type: 'insertion', text: token.text })
      insertions++
      continue
    }

    if (token.deleted) {
      diff.push({ type: 'deletion', text: token.text })
      flaggedWords.push({ text: token.text, index: originalIndex })
      deletions++
      originalIndex++
      continue
    }

    if (token.replacement) {
      diff.push({
        type: 'substitution',
        original: token.text,
        replacement: token.replacement,
      })
      flaggedWords.push({ text: token.text, index: originalIndex })
      substitutions++
      originalIndex++
      continue
    }

    if (token.marked) {
      diff.push({ type: 'just_flagged', text: token.text })
      flaggedWords.push({ text: token.text, index: originalIndex })
      just_flagged++
      originalIndex++
      continue
    }

    diff.push({ type: 'correct', text: token.text })
    correct++
    originalIndex++
  }

  const totalWords = correct + just_flagged + substitutions + deletions
  const wordErrorRate =
    totalWords === 0
      ? 0
      : parseFloat(
          (
            (substitutions + deletions + insertions + just_flagged) /
            totalWords
          ).toFixed(3),
        )

  const correctedText = tokens
    .filter((t) => t.type === 'word' && !t.deleted)
    .map((t) => t.replacement ?? t.text)
    .join(' ')

  const summary: ASRSummary = {
    originalText,
    correctedText,
    flaggedWords,
    flaggedCount: flaggedWords.length,
  }

  const detail: ASRDetailedComparison = {
    meta: {
      createdAt: new Date().toISOString(),
      originalText,
      correctedText,
      wordErrorRate,
      totalWords, // number of words in original text
      counts: { correct, just_flagged, substitutions, deletions, insertions },
      correctedTextCount: correct + just_flagged + substitutions + insertions - deletions, // number of words in corrected text 
    },
    diff,
  }

  return { summary, detail }
}

export function downloadResultAsPDF(result: {
  summary: ASRSummary
  detail: ASRDetailedComparison
}) {
  const doc = new jsPDF()
  const json = JSON.stringify(result, null, 2)
  const lines = doc.splitTextToSize(json, 180)
  doc.setFont('courier')
  doc.setFontSize(8)
  doc.text(lines, 10, 10)
  doc.save('asr-result.pdf')
}

export function downloadResultAsJSON(result: object) {
  const blob = new Blob([JSON.stringify(result, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'asr-result.json'
  a.click()
  URL.revokeObjectURL(url)
}
