/**
 * User-friendly descriptions for analytics statistics
 * Centralized location for easy maintenance and updates
 */

export const ANALYTICS_DESCRIPTIONS = {
  transcription: {
    periodAccuracy:
      'Overall transcription accuracy for the selected model and time period. Calculated as the average accuracy across all evaluated audio files.',
    accuracyTrend:
      'How transcription accuracy changes over time. Shows whether model performance is improving, degrading, or stable.',
    accuracyByDuration:
      'Accuracy grouped by audio file duration. Shows how model performance varies with longer or shorter audio inputs.',
    errorBreakdown:
      'Breakdown of transcription error types: substitutions (wrong words), deletions (missing words), and insertions (extra words).',
    accuracyDistribution:
      'Statistical distribution of accuracy scores across all evaluations, including median, quartiles, and outliers.',
  },
  sentiment: {
    periodAccuracy:
      'Overall sentiment classification accuracy for the selected model and time period. Also highlights the worst-performing sentiment class.',
    accuracyTrend:
      'How sentiment classification accuracy changes over time across different time periods.',
    perClassRecall:
      'Recall (sensitivity) for each sentiment class. Shows how well the model identifies each sentiment type.',
  },
} as const
