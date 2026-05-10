import { type CSSProperties } from 'react'
import wallpaper from '/wallpaper.svg?raw'

interface WallpaperBackgroundProps {
  /** Background color for the icons (hex, rgb, or any CSS color) */
  color?: string
  /** Opacity of the wallpaper (0-1) */
  opacity?: number
  /** CSS classes to apply */
  className?: string
  /** Inline styles to apply */
  style?: CSSProperties
}

export function WallpaperBackground({
  color = '#6366f1',
  opacity = 0,
  className = '',
  style = {},
}: WallpaperBackgroundProps) {
  const coloredSvg = wallpaper
    .replace(/currentColor/g, color)
    .replace(/opacity:\s*[\d.]+/g, `opacity: ${opacity}`)

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
      style={{
        ...style,
        backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(coloredSvg)}")`,
        backgroundRepeat: 'repeat',
      }}
      aria-hidden="true"
    />
  )
}

export function WithWallpaper({
  children,
  color = '#6366f1',
  opacity = 0.1,
  className = '',
}: {
  children: React.ReactNode
  color?: string
  opacity?: number
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      <WallpaperBackground color={color} opacity={opacity} />
      <div className="relative z-10 flex-col gap-6 flex">{children}</div>
    </div>
  )
}
