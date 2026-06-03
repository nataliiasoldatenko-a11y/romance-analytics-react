#!/usr/bin/env node
/**
 * Fetch book covers (Open Library) and film posters (Wikipedia REST API)
 * Downloads images to public/covers/{id}.jpg
 * Generates src/data/covers.ts
 *
 * Usage:
 *   node scripts/fetch-covers.mjs              # all, skip existing
 *   node scripts/fetch-covers.mjs --force      # re-download all
 *   node scripts/fetch-covers.mjs --type=films
 *   node scripts/fetch-covers.mjs --type=books
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const COVERS_DIR = join(ROOT, 'public/covers')
const DATA_DIR = join(ROOT, 'src/data')

const args = process.argv.slice(2)
const FORCE = args.includes('--force')
const TYPE_ARG = args.find(a => a.startsWith('--type='))?.split('=')[1] ?? 'all'

mkdirSync(COVERS_DIR, { recursive: true })

const UA = 'RomanceAnalyticsBot/1.0 (educational project)'

// ─── Parse TS data files ──────────────────────────────────────────────────────

function parseEntries(filePath, type) {
  const content = readFileSync(filePath, 'utf-8')
  const entries = []
  const pattern = /id:\s*["']([^"']+)["'][\s\S]*?title:\s*["']([^"']+)["']/g
  let match
  while ((match = pattern.exec(content)) !== null) {
    const chunk = content.slice(match.index, match.index + 400)
    const yearM = chunk.match(/year:\s*(\d{4})/)
    entries.push({
      id: match[1],
      title: match[2],
      year: yearM ? parseInt(yearM[1]) : undefined,
      type
    })
  }
  return entries
}

// ─── Fetch helpers ────────────────────────────────────────────────────────────

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function apiFetch(url) {
  const resp = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept': 'application/json' },
    signal: AbortSignal.timeout(20000),
  })
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
  return resp.json()
}

async function downloadBinary(url, destPath) {
  const resp = await fetch(url.startsWith('//') ? `https:${url}` : url, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(30000),
  })
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
  const buf = await resp.arrayBuffer()
  if (buf.byteLength < 2000) throw new Error('file too small')
  writeFileSync(destPath, Buffer.from(buf))
}

// ─── Open Library (books) ────────────────────────────────────────────────────

async function getBookCoverUrl(title) {
  const data = await apiFetch(
    `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=1&fields=cover_i,cover_edition_key`
  )
  const doc = data?.docs?.[0]
  if (!doc) return null
  if (doc.cover_i) return `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
  if (doc.cover_edition_key) return `https://covers.openlibrary.org/b/olid/${doc.cover_edition_key}-M.jpg`
  return null
}

// ─── Wikipedia REST API (films) ───────────────────────────────────────────────
// Two-step: search → get exact page key → summary → thumbnail

async function apiFetchWithRetry(url, retries = 3) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const resp = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept': 'application/json' },
      signal: AbortSignal.timeout(20000),
    })
    if (resp.status === 429) {
      const wait = (attempt + 1) * 3000
      process.stdout.write(`[429, retry in ${wait / 1000}s] `)
      await sleep(wait)
      continue
    }
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    return resp.json()
  }
  throw new Error('HTTP 429 (too many retries)')
}

async function getFilmPosterUrl(title, year) {
  const q = year ? `${title} ${year} film` : `${title} film`

  // Step 1: find the Wikipedia page key
  const search = await apiFetchWithRetry(
    `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=3`
  )
  const pages = search?.pages ?? []
  if (!pages.length) return null

  // Try pages in order until we find one with a thumbnail
  for (const page of pages) {
    const key = page.key
    if (!key) continue
    await sleep(800)
    const summary = await apiFetchWithRetry(`https://en.wikipedia.org/api/rest_v1/page/summary/${key}`)
    const src = summary?.thumbnail?.source
    if (src) return src
  }
  return null
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function processAll(entries) {
  const covers = {}
  let ok = 0, skipped = 0, failed = 0

  for (let i = 0; i < entries.length; i++) {
    const { id, title, year, type } = entries[i]
    const destPath = join(COVERS_DIR, `${id}.jpg`)

    process.stdout.write(`[${i + 1}/${entries.length}] ${type.padEnd(4)} "${title}" ... `)

    if (!FORCE && existsSync(destPath)) {
      console.log('skip')
      covers[id] = `/covers/${id}.jpg`
      skipped++
      continue
    }

    try {
      const imgUrl = type === 'book'
        ? await getBookCoverUrl(title)
        : await getFilmPosterUrl(title, year)

      if (!imgUrl) throw new Error('not found')
      await downloadBinary(imgUrl, destPath)
      covers[id] = `/covers/${id}.jpg`
      console.log('OK')
      ok++
    } catch (e) {
      console.log(`FAIL (${e.message})`)
      failed++
    }

    await sleep(1200)
  }

  return { covers, ok, skipped, failed }
}

async function main() {
  const films = TYPE_ARG !== 'books' ? parseEntries(join(DATA_DIR, 'films.ts'), 'film') : []
  const books = TYPE_ARG !== 'films' ? parseEntries(join(DATA_DIR, 'books.ts'), 'book') : []
  const all = [...films, ...books]

  console.log(`Entries: ${films.length} films + ${books.length} books = ${all.length} total`)
  console.log(`Output:  ${COVERS_DIR}\n`)

  const { covers, ok, skipped, failed } = await processAll(all)

  // Merge with existing covers.ts if present
  let existing = {}
  const coversPath = join(DATA_DIR, 'covers.ts')
  if (existsSync(coversPath)) {
    const src = readFileSync(coversPath, 'utf-8')
    for (const m of src.matchAll(/'([^']+)':\s*'([^']+)'/g)) {
      existing[m[1]] = m[2]
    }
  }
  const merged = { ...existing, ...covers }

  const lines = Object.entries(merged)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, p]) => `  '${id}': '${p}'`)
    .join(',\n')

  writeFileSync(coversPath, `// Auto-generated by scripts/fetch-covers.mjs — ${new Date().toISOString()}\nexport const COVERS: Record<string, string> = {\n${lines}\n}\n`)

  console.log(`\nResult: ✓ ${ok} downloaded, ⟳ ${skipped} skipped, ✗ ${failed} failed`)
  console.log(`Written: src/data/covers.ts (${Object.keys(merged).length} entries)`)
}

main().catch(e => { console.error(e); process.exit(1) })
