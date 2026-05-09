import { useMemo } from 'react'

interface UseWallpaperOptions {
  /** Primary color for the wallpaper */
  color?: string
  /** Opacity level (0-1) */
  opacity?: number
}

/**
 * Hook to generate wallpaper CSS values
 * Useful for inline styles or CSS-in-JS
 *
 * @example
 * const wallpaperStyle = useWallpaper({ color: '#6366f1', opacity: 0.15 })
 * return <div style={wallpaperStyle}>Content</div>
 */
export function useWallpaper({
  color = 'var(--color-primary, #6366f1)',
  opacity = 0.15,
}: UseWallpaperOptions = {}) {
  return useMemo(
    () => ({
      backgroundImage: "url('/wallpaper.svg')",
      backgroundRepeat: 'repeat',
      backgroundAttachment: 'fixed',
      WebkitBackgroundAttachment: 'fixed', // Safari support
      color,
      opacity,
    }),
    [color, opacity],
  )
}

/**
 * Predefined wallpaper themes
 */
export const wallpaperThemes = {
  purple: { color: '#a855f7', opacity: 0.15 },
  indigo: { color: '#6366f1', opacity: 0.15 },
  blue: { color: '#3b82f6', opacity: 0.15 },
  cyan: { color: '#06b6d4', opacity: 0.15 },
  teal: { color: '#14b8a6', opacity: 0.15 },
  green: { color: '#22c55e', opacity: 0.15 },
  amber: { color: '#f59e0b', opacity: 0.15 },
  red: { color: '#ef4444', opacity: 0.15 },
  pink: { color: '#ec4899', opacity: 0.15 },
  rose: { color: '#f43f5e', opacity: 0.15 },
  // Subtle variants
  purpleSubtle: { color: '#a855f7', opacity: 0.08 },
  indigoSubtle: { color: '#6366f1', opacity: 0.08 },
  blueSubtle: { color: '#3b82f6', opacity: 0.08 },
  // Bold variants
  purpleBold: { color: '#a855f7', opacity: 0.25 },
  indigoBold: { color: '#6366f1', opacity: 0.25 },
  blueBold: { color: '#3b82f6', opacity: 0.25 },
} as const

export type WallpaperTheme = keyof typeof wallpaperThemes

/**
 * Get wallpaper style from predefined theme
 *
 * @example
 * const wallpaperStyle = getWallpaperTheme('indigo')
 * return <div style={wallpaperStyle}>Content</div>
 */
export function getWallpaperTheme(theme: WallpaperTheme) {
  const themeConfig = wallpaperThemes[theme]
  return {
    backgroundImage: "url('/wallpaper.svg')",
    backgroundRepeat: 'repeat',
    backgroundAttachment: 'fixed',
    WebkitBackgroundAttachment: 'fixed',
    color: themeConfig.color,
    opacity: themeConfig.opacity,
  } as const
}
