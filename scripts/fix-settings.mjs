#!/usr/bin/env node
/**
 * Critically refines settings tags:
 * - Removes "city" when a more specific tag (corporate, showbiz, elite,
 *   dark-romance, sci-fi, fantasy, campus, wartime, historical) already
 *   captures the vibe. Keeps "city" when it's the only tag or meaningfully
 *   paired with "adventure" (specific location matters).
 * - Removes "small-town" when campus is the primary vibe and the town
 *   itself has no narrative identity.
 */

import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA = join(__dirname, '../src/data')

// Explicit overrides: id → final settings array
const OVERRIDES = {
  // ── Films: remove "city" ───────────────────────────────────────────────────
  'the-bodyguard':                        ['showbiz'],
  'a-star-is-born-2018':                  ['showbiz'],
  'la-la-land':                           ['showbiz'],
  'fifty-shades-trilogy':                 ['corporate', 'dark-romance'],
  'it-ends-with-us-film':                 ['dark-romance'],
  'love-rosie':                           ['campus'],
  'the-time-travelers-wife-film':         ['sci-fi'],
  'the-age-of-adaline':                   ['sci-fi'],
  'purple-hearts':                        ['wartime'],
  'the-lake-house':                       ['sci-fi'],
  'about-time':                           ['sci-fi'],
  'bridget-jones-series':                 ['corporate'],
  'how-to-lose-a-guy-in-10-days':         ['corporate'],
  'crazy-rich-asians':                    ['elite'],
  'maid-in-manhattan':                    ['elite'],
  'youve-got-mail':                       ['corporate'],
  'friends-with-benefits':                ['showbiz'],
  'the-other-woman':                      ['elite'],
  'the-ugly-truth':                       ['corporate'],
  'the-perfect-date':                     ['campus'],
  'indecent-proposal':                    ['elite'],
  'red-white-and-royal-blue-film':        ['elite'],
  'just-like-heaven':                     ['fantasy'],
  'enchanted':                            ['fantasy'],
  'eternal-sunshine-of-the-spotless-mind':['sci-fi'],
  'her':                                  ['sci-fi'],
  'kate-and-leopold':                     ['city', 'sci-fi'],   // NYC vibe IS meaningful here
  'the-curious-case-of-benjamin-button':  ['historical'],
  'the-adjustment-bureau':                ['sci-fi'],
  'casablanca':                           ['wartime'],
  'west-side-story':                      ['historical'],
  'the-way-we-were':                      ['historical', 'showbiz'],
  'the-apartment':                        ['corporate'],
  'sabrina':                              ['elite'],
  'brooklyn':                             ['historical'],
  'the-greatest-showman':                 ['historical', 'showbiz'],
  'burlesque':                            ['showbiz'],
  'weathering-with-you':                  ['fantasy'],
  'josee-the-tiger-and-the-fish':         ['campus'],
  '20th-century-girl':                    ['campus'],
  'love-and-leashes':                     ['corporate'],
  'architecture-101':                     ['campus'],
  'my-sassy-girl':                        ['campus'],
  'the-classic':                          ['historical'],
  'on-your-wedding-day':                  ['campus'],
  'drawing-closer':                       ['campus'],
  'challengers':                          ['showbiz'],

  // ── Films: remove "small-town" (campus is the real vibe) ──────────────────
  'to-all-the-boys-series-film':          ['campus'],
  'the-kissing-booth-series':             ['campus'],
  'love-simon':                           ['campus'],
  'the-spectacular-now':                  ['campus'],
  'tall-girl-series':                     ['campus'],

  // ── Books: remove "city" ──────────────────────────────────────────────────
  'attachments':                          ['corporate'],
  'the-seven-husbands-of-evelyn-hugo':    ['historical', 'showbiz'],
  'part-of-your-world':                   ['elite'],
  'yours-truly':                          ['corporate'],
  'the-hating-game':                      ['corporate'],
  'love-on-the-brain':                    ['corporate'],
  'the-kiss-quotient':                    ['corporate'],
  'it-ends-with-us-book':                 ['dark-romance'],
  'it-starts-with-us':                    ['dark-romance'],
  'ugly-love':                            ['dark-romance'],
  'crossfire-series':                     ['corporate', 'dark-romance'],
  'this-man-series':                      ['elite', 'dark-romance'],
  'driven-series':                        ['elite', 'dark-romance'],
  'fixed-trilogy':                        ['elite', 'dark-romance'],
  'stark-series':                         ['elite', 'dark-romance'],
  'fifty-shades-series':                  ['corporate', 'dark-romance'],
  'divergent-series':                     ['sci-fi'],
  'the-mortal-instruments-series':        ['fantasy'],
  'crescent-city-series':                 ['fantasy'],
  'red-white-and-royal-blue-book':        ['elite'],
  'boyfriend-material':                   ['corporate'],
  'the-charm-offensive':                  ['showbiz'],
  'aristotle-and-dante':                  ['campus'],
  'confess':                              ['campus'],
  'check-and-mate':                       ['campus'],
  'the-last-letter-from-your-lover':      ['historical'],
  'the-light-we-lost':                    ['wartime', 'adventure'],
  'they-both-die-at-the-end':             ['sci-fi'],
  'the-rosie-project':                    ['campus'],

  // ── Books: remove "small-town" (campus is the real vibe) ─────────────────
  'eleanor-and-park':                     ['campus'],
  'to-all-the-boys-series-book':          ['campus'],
  'heartstopper':                         ['campus'],
  'losing-hope':                          ['campus'],
  'the-thorn-birds':                      ['historical', 'adventure'],
  'uprooted':                             ['fantasy', 'dark-romance'],
  'reminders-of-him':                     ['small-town'],   // remove "city"
}

function patchFile(path) {
  let src = readFileSync(path, 'utf-8')
  let changed = 0

  src = src.replace(
    /(id:\s*["']([^"']+)["'][\s\S]*?settings:\s*)(\[[^\]]+\])/g,
    (match, before, id, oldArr) => {
      if (!OVERRIDES[id]) return match
      const newArr = JSON.stringify(OVERRIDES[id])
      if (newArr === oldArr) return match
      changed++
      return `${before}${newArr}`
    }
  )

  writeFileSync(path, src, 'utf-8')
  return changed
}

const f = patchFile(join(DATA, 'films.ts'))
const b = patchFile(join(DATA, 'books.ts'))
console.log(`films.ts: ${f} updated`)
console.log(`books.ts: ${b} updated`)
console.log('Done.')
