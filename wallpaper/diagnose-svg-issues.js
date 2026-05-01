import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const iconsDir = path.join(__dirname, 'public', 'icons')

const files = fs.readdirSync(iconsDir).filter((f) => f.endsWith('.svg'))

console.log('\n📊 SVG DIAGNOSTIC REPORT\n')
console.log('='.repeat(80))

const issues = {
  hasGradients: [],
  hasFilters: [],
  hasCSS: [],
  hasText: [],
  hasMasks: [],
  complexNested: [],
  noViewBox: [],
}

for (const file of files) {
  const filePath = path.join(iconsDir, file)
  const content = fs.readFileSync(filePath, 'utf-8')

  // Check for potential issues
  if (/<linearGradient|<radialGradient/.test(content)) {
    issues.hasGradients.push(file)
  }
  if (/<filter|<feGaussianBlur|<feDropShadow/.test(content)) {
    issues.hasFilters.push(file)
  }
  if (/<style>/.test(content)) {
    issues.hasCSS.push(file)
  }
  if (/<text|<tspan/.test(content)) {
    issues.hasText.push(file)
  }
  if (/<mask|<clipPath/.test(content)) {
    issues.hasMasks.push(file)
  }
  if ((content.match(/<svg/g) || []).length > 1) {
    issues.complexNested.push(file)
  }
  if (!content.includes('viewBox')) {
    issues.noViewBox.push(file)
  }
}

console.log(`✅ Total SVGs: ${files.length}\n`)

console.log('⚠️  POTENTIAL ISSUES:\n')

if (issues.hasGradients.length > 0) {
  console.log(
    `🎨 Has Gradients (may not colorize): ${issues.hasGradients.length}`,
  )
  console.log(`   ${issues.hasGradients.join(', ')}\n`)
}

if (issues.hasFilters.length > 0) {
  console.log(
    `✨ Has Filters/Effects (may be lost): ${issues.hasFilters.length}`,
  )
  console.log(`   ${issues.hasFilters.join(', ')}\n`)
}

if (issues.hasCSS.length > 0) {
  console.log(`📝 Has CSS Styles (may break): ${issues.hasCSS.length}`)
  console.log(`   ${issues.hasCSS.join(', ')}\n`)
}

if (issues.hasText.length > 0) {
  console.log(
    `🔤 Has Text Elements (may render oddly): ${issues.hasText.length}`,
  )
  console.log(`   ${issues.hasText.join(', ')}\n`)
}

if (issues.hasMasks.length > 0) {
  console.log(`🎭 Has Masks/Clips (may break): ${issues.hasMasks.length}`)
  console.log(`   ${issues.hasMasks.join(', ')}\n`)
}

if (issues.complexNested.length > 0) {
  console.log(
    `🔗 Has Nested SVGs (extraction may fail): ${issues.complexNested.length}`,
  )
  console.log(`   ${issues.complexNested.join(', ')}\n`)
}

if (issues.noViewBox.length > 0) {
  console.log(`❌ Missing ViewBox (will break): ${issues.noViewBox.length}`)
  console.log(`   ${issues.noViewBox.join(', ')}\n`)
}

const totalIssues = Object.values(issues).reduce(
  (sum, arr) => sum + arr.length,
  0,
)
console.log('='.repeat(80))

if (totalIssues === 0) {
  console.log('✨ All SVGs look good!\n')
} else {
  console.log(`\n⚠️  Found ${totalIssues} potential issue(s)\n`)
  console.log('RECOMMENDATION:')
  console.log(
    '1. SVGs with gradients/filters are fine (they colorize automatically)',
  )
  console.log('2. SVGs with CSS styles may need inline attributes instead')
  console.log('3. SVGs without viewBox MUST be fixed before use')
  console.log('4. Nested SVGs may render incorrectly\n')
}
