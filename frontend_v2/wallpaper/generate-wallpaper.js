import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const iconsDir = path.join(__dirname, 'public', 'icons')
const outputFile = path.join(__dirname, 'public', 'wallpaper.svg')

// SVG configuration — 2:1 width:height ratio
const CANVAS_WIDTH = 2000
const CANVAS_HEIGHT = 700
const ICON_SIZE = 30 // Icon cell size
const PADDING = 24 // Gap between icons
const STEP = ICON_SIZE + PADDING

// Namespace all IDs in SVG content to avoid collisions between icons
function namespaceIds(content, iconIndex) {
  const ids = [...content.matchAll(/id="([^"]+)"/g)].map((m) => m[1])

  let result = content
  for (const id of ids) {
    const newId = `icon${iconIndex}_${id}`
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    result = result.replace(
      new RegExp(`id="${escapedId}"`, 'g'),
      `id="${newId}"`,
    )
    result = result.replace(
      new RegExp(`url\\(#${escapedId}\\)`, 'g'),
      `url(#${newId})`,
    )
    result = result.replace(
      new RegExp(`href="#${escapedId}"`, 'g'),
      `href="#${newId}"`,
    )
    result = result.replace(
      new RegExp(`xlink:href="#${escapedId}"`, 'g'),
      `xlink:href="#${newId}"`,
    )
  }
  return result
}

// Extract defs content from SVG
function extractDefs(content) {
  const defsMatches = content.match(/<defs[^>]*>([\s\S]*?)<\/defs>/g) || []
  return defsMatches
    .map((block) => block.replace(/<defs[^>]*>|<\/defs>/g, '').trim())
    .filter(Boolean)
    .join('\n')
}

// Strip defs blocks from content
function stripDefs(content) {
  return content.replace(/<defs[^>]*>[\s\S]*?<\/defs>/g, '')
}

// Convert CSS class-based colors to inline attributes (handles multi-class and CDATA)
function convertCSSClassesToInline(content) {
  const styleMatches = content.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []
  const cssRules = {}

  for (const styleBlock of styleMatches) {
    let cssContent = styleBlock
      .replace(/<style[^>]*>/, '')
      .replace(/<\/style>/, '')
      .replace(/<!\[CDATA\[/, '')
      .replace(/\]\]>/, '')
      .trim()

    const classPattern = /\.([a-zA-Z0-9_-]+)\s*\{([^}]*)\}/g
    let match
    while ((match = classPattern.exec(cssContent)) !== null) {
      const className = match[1]
      const cssProps = match[2]
      const attrs = {}
      cssProps.split(';').forEach((prop) => {
        const colonIdx = prop.indexOf(':')
        if (colonIdx === -1) return
        const key = prop.slice(0, colonIdx).trim()
        const value = prop.slice(colonIdx + 1).trim()
        if (key && value) attrs[key] = value
      })
      cssRules[className] = attrs
    }
  }

  let result = content
  result = result.replace(
    /(<[a-zA-Z][^>]*)\sclass="([^"]+)"([^>]*>)/g,
    (match, before, classStr, after) => {
      const classes = classStr.trim().split(/\s+/)
      const mergedAttrs = {}
      for (const cls of classes) {
        if (cssRules[cls]) Object.assign(mergedAttrs, cssRules[cls])
      }
      if (Object.keys(mergedAttrs).length === 0) return match
      const attrString = Object.entries(mergedAttrs)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ')
      return `${before} ${attrString}${after}`
    },
  )

  return result
}

// Replace all color values with currentColor (preserves fill="none")
function replaceColorsWithCurrentColor(content) {
  let result = content

  // Ensure stroked elements without explicit fill keep fill="none"
  // Look for path/circle/etc with stroke but no fill, and insert fill="none"
  result = result.replace(
    /(<(?:path|circle|rect|ellipse|polygon|polyline)\b[^>]*?stroke[^>]*?)(\s*\/?>)/g,
    (match, element, closing) => {
      // Only add fill="none" if not already present
      if (!element.includes('fill=')) {
        return element + ' fill="none"' + closing
      }
      return match
    },
  )

  result = result.replace(/fill="#[0-9A-Fa-f]{3,8}"/gi, 'fill="currentColor"')
  result = result.replace(
    /stroke="#[0-9A-Fa-f]{3,8}"/gi,
    'stroke="currentColor"',
  )
  result = result.replace(/fill="rgba?\([^)]*\)"/gi, 'fill="currentColor"')
  result = result.replace(/stroke="rgba?\([^)]*\)"/gi, 'stroke="currentColor"')
  result = result.replace(
    /fill="(black|white|darkgray|darkgrey|gray|grey|slategray|slategrey)"/gi,
    'fill="currentColor"',
  )
  result = result.replace(
    /stroke="(black|white|darkgray|darkgrey|gray|grey|slategray|slategrey)"/gi,
    'stroke="currentColor"',
  )
  return result
}

// Strip tool-specific attributes and style tags
function stripToolAttributes(content) {
  let result = content
  result = result.replace(/\s+sketch:[a-zA-Z-]+="[^"]*"/g, '')
  result = result.replace(/\s+(xmlns:(?!xlink)[a-z]+)="[^"]*"/g, '')
  result = result.replace(/\s+[a-z]+:type="[^"]*"/g, '')
  result = result.replace(/<desc>[^<]*<\/desc>/g, '')
  result = result.replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
  result = result.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '')
  result = result.replace(/\s+class="[^"]*"/g, '')
  return result
}

// Full pipeline to clean an SVG file's inner content
function processIconContent(svgContent) {
  let content = svgContent
  content = content.replace(/<\?xml[^?]*\?>/g, '')
  content = content.replace(/<!--[\s\S]*?-->/g, '')
  content = convertCSSClassesToInline(content)
  content = stripToolAttributes(content)

  const viewBoxMatch = content.match(/viewBox="([^"]*)"/)
  const viewBox = viewBoxMatch
    ? viewBoxMatch[1].split(/[\s,]+/).map(Number)
    : [0, 0, 100, 100]

  const innerMatch = content.match(/<svg[^>]*>([\s\S]*?)<\/svg>/)
  const innerContent = innerMatch ? innerMatch[1] : content

  return { viewBox, innerContent }
}

async function generateWallpaper() {
  try {
    console.log('🎨 Generating wallpaper...')

    const files = fs.readdirSync(iconsDir).filter((f) => f.endsWith('.svg'))
    console.log(`📁 Found ${files.length} SVG icons`)

    const icons = []

    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      const file = files[fileIndex]
      const filePath = path.join(iconsDir, file)
      const svgContent = fs.readFileSync(filePath, 'utf-8')

      let { viewBox, innerContent } = processIconContent(svgContent)
      const namespacedContent = namespaceIds(innerContent, fileIndex)
      const colorizedContent = replaceColorsWithCurrentColor(namespacedContent)

      icons.push({
        name: file,
        defs: extractDefs(colorizedContent),
        body: stripDefs(colorizedContent),
        viewBox,
      })
    }

    console.log(`✅ Parsed ${icons.length} icons`)

    // Grid-based placement for full canvas coverage
    // Offset every other row by half a step for a staggered/honeycomb feel
    const cols = Math.ceil(CANVAS_WIDTH / STEP) + 1
    const rows = Math.ceil(CANVAS_HEIGHT / STEP) + 1

    const placements = []
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const offsetX = row % 2 === 0 ? 0 : STEP / 2
        const x = col * STEP + offsetX - STEP / 2
        const y = row * STEP - STEP / 2
        // Small jitter so it doesn't look like a rigid grid
        const jitterX = (Math.random() - 0.5) * PADDING
        const jitterY = (Math.random() - 0.5) * PADDING
        placements.push({ x: x + jitterX, y: y + jitterY })
      }
    }

    console.log(`✨ Placing ${placements.length} icons across canvas`)

    // Collect all defs hoisted from icons, namespaced per icon file
    const allDefs = icons
      .map((icon) => icon.defs)
      .filter(Boolean)
      .join('\n')

    let svgOutput = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" viewBox="0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>
    ${allDefs}
    <style>
      .wallpaper-icon { color: #1C274C; opacity: 0.85; }
      @media (prefers-color-scheme: dark) {
        .wallpaper-icon { color: #ffffff; opacity: 0.7; }
      }
    </style>
  </defs>
  <rect width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" fill="transparent"/>
`

    console.log('🎯 Adding icons to wallpaper...')
    for (let i = 0; i < placements.length; i++) {
      const pos = placements[i]
      const iconIndex = i % icons.length
      const icon = icons[iconIndex]

      const [vx, vy, vw, vh] = icon.viewBox
      const scaleX = ICON_SIZE / vw
      const scaleY = ICON_SIZE / vh
      const cx = vx + vw / 2
      const cy = vy + vh / 2
      // Subtle rotation — small angles look better for wallpapers than full 360
      const rotation = (Math.random() - 0.5) * 30

      svgOutput += `
  <g class="wallpaper-icon" transform="translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(${rotation.toFixed(2)}, ${cx.toFixed(2)}, ${cy.toFixed(2)}) translate(${(-vx).toFixed(2)}, ${(-vy).toFixed(2)})">
${icon.body}
  </g>`
    }

    svgOutput += `\n</svg>`

    fs.writeFileSync(outputFile, svgOutput, 'utf-8')

    console.log(`\n✅ Wallpaper generated successfully!`)
    console.log(`📄 File: ${outputFile}`)
    console.log(`📊 Canvas: ${CANVAS_WIDTH}x${CANVAS_HEIGHT}px (2:1 ratio)`)
    console.log(`🎨 Icons placed: ${placements.length}`)
    console.log(`🔄 Icon size: ${ICON_SIZE}px with ${PADDING}px padding`)
  } catch (error) {
    console.error('❌ Error generating wallpaper:', error)
    process.exit(1)
  }
}

generateWallpaper()
