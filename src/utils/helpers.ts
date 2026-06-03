import { FILMS } from '../data/films'
import { BOOKS } from '../data/books'
import { FILM_POPULARITY } from '../data/popularity-films'
import { BOOK_POPULARITY } from '../data/popularity-books'
import { Entry } from '../types'

const CUSTOM_KEY = 'romance-custom-entries'

export function getCustomEntries(): Entry[] {
  try {
    const stored = localStorage.getItem(CUSTOM_KEY)
    return stored ? JSON.parse(stored) : []
  } catch { return [] }
}

export function saveCustomEntry(entry: Entry): void {
  const existing = getCustomEntries()
  const updated = [...existing.filter(e => e.id !== entry.id), entry]
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(updated))
}

export function deleteCustomEntry(id: string): void {
  const existing = getCustomEntries()
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(existing.filter(e => e.id !== id)))
}

// Static base entries (no localStorage, no remote)
export const ALL_ENTRIES: Entry[] = [...FILMS, ...BOOKS] as Entry[]

export function getPopularity(id: string): string | null {
  if (FILM_POPULARITY[id as keyof typeof FILM_POPULARITY]) return FILM_POPULARITY[id as keyof typeof FILM_POPULARITY]
  if (BOOK_POPULARITY[id as keyof typeof BOOK_POPULARITY]) return BOOK_POPULARITY[id as keyof typeof BOOK_POPULARITY]
  return null
}

export function countByField(field: keyof Entry, entries: Entry[] = ALL_ENTRIES): Record<string, number> {
  const counts: Record<string, number> = {}
  entries.forEach(e => {
    const val = e[field] as string | undefined
    if (val) counts[val] = (counts[val] || 0) + 1
  })
  return counts
}

export function countTropes(entries: Entry[] = ALL_ENTRIES): Record<string, number> {
  const counts: Record<string, number> = {}
  entries.forEach(e => (e.tropes || []).forEach(t => counts[t] = (counts[t] || 0) + 1))
  return counts
}

export function getMatches(archetypeId: string, isHero: boolean, entries: Entry[] = ALL_ENTRIES): [string, number][] {
  const field: keyof Entry = isHero ? 'heroArchetype' : 'heroineArchetype'
  const matchField: keyof Entry = isHero ? 'heroineArchetype' : 'heroArchetype'
  const counts: Record<string, number> = {}
  entries.filter(e => e[field] === archetypeId).forEach(e => {
    const m = e[matchField] as string | undefined
    if (m) counts[m] = (counts[m] || 0) + 1
  })
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}

export function getSubclassCounts(archetypeId: string, isHero: boolean, entries: Entry[] = ALL_ENTRIES): Record<string, number> {
  const field: keyof Entry = isHero ? 'heroSubclass' : 'heroineSubclass'
  const archField: keyof Entry = isHero ? 'heroArchetype' : 'heroineArchetype'
  const counts: Record<string, number> = {}
  entries.filter(e => e[archField] === archetypeId).forEach(e => {
    const s = e[field] as string | undefined
    if (s) counts[s] = (counts[s] || 0) + 1
  })
  return counts
}

export function getEntriesForArchetype(archetypeId: string, isHero: boolean, entries: Entry[] = ALL_ENTRIES): Entry[] {
  const field: keyof Entry = isHero ? 'heroArchetype' : 'heroineArchetype'
  return entries.filter(e => e[field] === archetypeId)
}

export function getEntriesForSubclass(archetypeId: string, subclassId: string, isHero: boolean, entries: Entry[] = ALL_ENTRIES): Entry[] {
  const archField: keyof Entry = isHero ? 'heroArchetype' : 'heroineArchetype'
  const subField: keyof Entry = isHero ? 'heroSubclass' : 'heroineSubclass'
  return entries.filter(e => e[archField] === archetypeId && e[subField] === subclassId)
}

export function getEntriesForTrope(tropeId: string, entries: Entry[] = ALL_ENTRIES): Entry[] {
  return entries.filter(e => (e.tropes || []).includes(tropeId))
}

export function getMatchPercentage(heroId: string, heroineId: string, entries: Entry[] = ALL_ENTRIES): number {
  const heroEntries = entries.filter(e => e.heroArchetype === heroId)
  if (heroEntries.length === 0) return 0
  const matched = heroEntries.filter(e => e.heroineArchetype === heroineId).length
  return Math.round(matched / heroEntries.length * 100)
}
