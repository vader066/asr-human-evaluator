# Wallpaper Background Usage Guide

Your beautiful handpicked SVG icons have been converted into a professional wallpaper with true transparency. All icons use `currentColor` so you can control their color programmatically.

## Features

✨ **25-32 Randomly Scattered Icons** - Each icon is placed without overlapping
🔄 **Random Rotations** - Icons are rotated between 0-360 degrees
🎨 **Programmable Colors** - All icons use `currentColor` for easy theming
🌓 **Light/Dark Mode Support** - Built-in styles for both themes
📱 **Responsive** - Works on all screen sizes
💎 **True Transparency** - Transparent background, icons only

## File Generated

📄 **`public/wallpaper.svg`**

- Canvas: 2400x3200px
- 35 unique icons (32 placed to avoid overlap)
- Runs at ~140px per icon
- ~160KB file size (can be optimized further with gzip)

## Usage in React

### Method 1: WallpaperBackground Component (Recommended)

```tsx
import { WallpaperBackground } from '#/components/WallpaperBackground'

export function MyPage() {
  return (
    <div className="relative w-full min-h-screen">
      {/* Background wallpaper */}
      <WallpaperBackground
        color="#6366f1" // Your brand color
        opacity={0.15}
      />

      {/* Your content on top */}
      <div className="relative z-10 p-8">
        <h1>Your Content Here</h1>
      </div>
    </div>
  )
}
```

### Method 2: WithWallpaper Wrapper

```tsx
import { WithWallpaper } from '#/components/WallpaperBackground'

export function HeroSection() {
  return (
    <WithWallpaper color="#8b5cf6" opacity={0.2}>
      <div className="py-20 text-center">
        <h1>Amazing Heading</h1>
        <p>Your content is on top of the wallpaper</p>
      </div>
    </WithWallpaper>
  )
}
```

### Method 3: Raw CSS

```css
.wallpaper-bg {
  background: url('/wallpaper.svg') repeat;
  background-attachment: fixed;
  color: #6366f1; /* Icon color */
  opacity: 0.15; /* Transparency */
}
```

```html
<div class="wallpaper-bg">Your content here</div>
```

## Customization

### Change Icon Color

```tsx
// Your brand color
<WallpaperBackground color="#your-brand-color" />

// RGB
<WallpaperBackground color="rgb(99, 102, 241)" />

// CSS Variable (recommended for themability)
<WallpaperBackground color="var(--primary-color)" />
```

### Adjust Opacity

```tsx
// Very subtle (5%)
<WallpaperBackground opacity={0.05} />

// Medium (15%)
<WallpaperBackground opacity={0.15} />

// Strong (30%)
<WallpaperBackground opacity={0.3} />
```

### Dark Mode Support

The component already includes dark mode styles:

```tsx
// Automatically adapts to light/dark mode
<WallpaperBackground />

// Or override with custom colors
<WallpaperBackground color={isDark ? '#fff' : '#000'} />
```

## Font/Size Examples

- **Small screens**: opacity={0.1}
- **Medium screens**: opacity={0.15}
- **Large screens**: opacity={0.2}

## Icons Included

Your wallpaper contains these icons repeated throughout:

- Badge/Discount labels
- Books & Bookmarks
- Calendar & Dates
- Clipboard & Documents
- Email & Letters
- Headphones & Audio
- Languages & Localization
- Links & Web
- Maps & Locations
- Microphones
- Notes & Writing
- Profiles & Users
- Search
- Sound & Volume
- Speech Bubbles
- And more!

## Performance Tips

1. **Use fixed background attachment** - Keeps the wallpaper stationary while scrolling
2. **Set opacity < 0.2** - Keeps text readable over the pattern
3. **Combine with proper contrast** - Ensure your text has sufficient contrast
4. **Cache the SVG** - Modern browsers cache SVG files efficiently
5. **Use CSS filters** if needed for additional effects:

```tsx
<div
  style={{
    filter: 'brightness(1.1) contrast(1.05)',
  }}
>
  <WallpaperBackground color="#6366f1" opacity={0.12} />
</div>
```

## Regenerating the Wallpaper

If you modify or add icons to `public/icons/`, regenerate with:

```bash
node generate-wallpaper.js
```

This will:

1. Read all SVG files from `public/icons/`
2. Replace all colors with `currentColor`
3. Generate new random positions and rotations
4. Create `public/wallpaper.svg`

## Browser Support

- ✅ All modern browsers (Chrome, Firefox, Safari, Edge)
- ✅ Mobile browsers
- ✅ SVG support required (which is standard)

## Accessibility

The wallpaper is marked with `aria-hidden="true"` so screen readers ignore it. Your main content remains fully accessible.

## Tips for Your Hackathon

1. **Use consistent colors** - Pick 2-3 colors from your brand
2. **Test contrast** - Ensure text is readable over the pattern
3. **Adjust opacity** - Lower opacity for busy pages, higher for subtle backgrounds
4. **Mobile performance** - The wallpaper is fixed, so it's efficient on mobile
5. **Print friendly** - Won't print unless specifically styled (good for web!)

Good luck with your hackathon! You've got this! 🚀
