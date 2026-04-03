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
      totalWords,
      counts: { correct, just_flagged, substitutions, deletions, insertions },
    },
    diff,
  }

  return { summary, detail }
}
