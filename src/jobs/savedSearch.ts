import { placesLabel, sanitizePlaces } from './places'

// A saved job search: the finite set of filters, named for reuse. Pure type.
// Lives outside the AF model (not report data) but is included in GDPR export.

export interface SavedSearch {
  id: string
  name: string
  q: string
  municipalityId: string
  worktimeExtentId: string
  // Part of the tag's identity: it is a server-side query parameter, so
  // "lokalvårdare" and "lokalvårdare · öppen för alla" return different
  // result sets and must be different tags. Absent (old tags) means false.
  openForAll?: boolean
  // Every ad id this tag has EVER surfaced (accumulated union, capped) —
  // never just the last run's page. See mergeSeenJobIds.
  seenJobIds?: string[]
  lastUsedAt?: number // epoch ms; absent on searches saved before auto-tagging
}

// The target group should never retype a search: every executed search becomes
// a tag automatically. The list must stay short and jump-free, so:
//   - same filters = same tag (touched in place, never duplicated)
//   - new tags append at the end (chips keep their positions)
//   - over the cap, the least recently USED tag is evicted — never the one
//     the participant taps every day just because it was created first.
export const MAX_SAVED_SEARCHES = 10

export interface SearchInput {
  q: string
  municipalityId: string
  worktimeExtentId: string
  openForAll?: boolean
}

// Identity of a search: what you typed (case/space-insensitive) plus the
// query filters sent to the API. "Diskare " and "diskare" are the same tag.
// The client-side display filters (enkel ansökan, går att ringa, nämner stöd)
// are deliberately NOT identity: they reshape the same result page, so they
// would split one search into many near-duplicate chips. openForAll IS
// identity — it is sent to the API and returns a different result set, so it
// must not be able to overwrite a plain tag's seen set.
export function searchKey(input: SearchInput): string {
  return [
    input.q.trim().toLowerCase(),
    // Flera orter lagras kommaseparerat i samma fält; ordningen normaliseras
    // och okända id:n saneras bort, så samma uppsättning och samma beteende
    // alltid är samma tagg. Ett enda (gammalt) id är
    // oförändrat.
    sanitizePlaces(input.municipalityId),
    input.worktimeExtentId,
    input.openForAll ? 'ofa' : '',
  ].join('\u0000')
}

export function findSavedSearch(list: SavedSearch[], input: SearchInput): SavedSearch | undefined {
  const key = searchKey(input)
  return list.find((s) => searchKey(s) === key)
}

// Evict least-recently-used entries until the list fits. Entries without a
// lastUsedAt (saved before auto-tagging) count as oldest. Ties evict the
// earliest-positioned entry, deterministically.
export function evictOverCap(list: SavedSearch[], max = MAX_SAVED_SEARCHES): SavedSearch[] {
  const next = [...list]
  while (next.length > max) {
    let lru = 0
    for (let i = 1; i < next.length; i++) {
      if ((next[i].lastUsedAt ?? 0) < (next[lru].lastUsedAt ?? 0)) lru = i
    }
    next.splice(lru, 1)
  }
  return next
}

// Add or touch one search. An existing tag keeps its id and position; a new
// one appends and the list is capped. `now` is injected so the logic stays
// deterministic and testable.
export function upsertSearch(
  list: SavedSearch[],
  candidate: SavedSearch,
  now: number,
  max = MAX_SAVED_SEARCHES,
): SavedSearch[] {
  const key = searchKey(candidate)
  const existing = list.find((s) => searchKey(s) === key)
  if (existing) {
    return list.map((s) =>
      s === existing ? { ...candidate, id: existing.id, lastUsedAt: now } : s,
    )
  }
  return evictOverCap([...list, { ...candidate, lastUsedAt: now }], max)
}

// Job ids present now that were not in the previously seen set. This is the
// local, backend-free "alert": how many new ads since you last ran the search.
export function newJobIds(currentIds: string[], seenIds: string[] = []): string[] {
  const seen = new Set(seenIds)
  return currentIds.filter((id) => !seen.has(id))
}

// The seen set ACCUMULATES across runs — union, never overwrite. Runs of the
// same tag differ in page size and display filter (simple-apply fetches 100
// raw ads, the unfiltered view 25), so "seen = last run's list" compared
// apples to oranges: toggling the filter reported dozens of "new" ads on an
// unchanged market. "New" means "never surfaced by this tag", so old ids stay.
// Capped so localStorage never grows unbounded; the oldest ids (long-expired
// ads) are dropped first.
export const MAX_SEEN_JOB_IDS = 1000

export function mergeSeenJobIds(
  seen: string[] | undefined,
  currentIds: string[],
  max = MAX_SEEN_JOB_IDS,
): string[] {
  const known = new Set(seen)
  const merged = [...(seen ?? [])]
  for (const id of currentIds) {
    if (known.has(id)) continue
    known.add(id)
    merged.push(id)
  }
  return merged.length > max ? merged.slice(merged.length - max) : merged
}

// Merge searches restored from a backup into the current list. Dedupe on id
// AND on filter identity (the same search re-created on this device has a new
// id but must not become a second chip), drop malformed entries, and cap the
// result.
export function mergeRestoredSearches(
  current: SavedSearch[],
  restored: unknown[],
  max = MAX_SAVED_SEARCHES,
): SavedSearch[] {
  const knownIds = new Set(current.map((s) => s.id))
  const knownKeys = new Set(current.map((s) => searchKey(s)))
  const added: SavedSearch[] = []
  for (const item of restored) {
    const s = item as SavedSearch
    if (
      !s ||
      typeof s.id !== 'string' ||
      typeof s.q !== 'string' ||
      typeof s.municipalityId !== 'string' ||
      typeof s.worktimeExtentId !== 'string'
    ) {
      continue
    }
    const key = searchKey(s)
    if (knownIds.has(s.id) || knownKeys.has(key)) continue
    knownIds.add(s.id)
    knownKeys.add(key)
    added.push(s)
  }
  if (added.length === 0) return current
  // Overflow evicts by lastUsedAt as usual — restored entries without one
  // count as oldest, so what is in use on this device survives first.
  return evictOverCap([...current, ...added], max)
}

// A short human label for a saved search, from its filters.
export function savedSearchSummary(
  search: Pick<SavedSearch, 'q' | 'municipalityId' | 'worktimeExtentId' | 'openForAll'>,
  municipalityName: (id: string) => string | undefined,
  worktimeName: (id: string) => string | undefined,
): string {
  const parts = [
    search.q,
    search.municipalityId ? placesLabel(search.municipalityId, municipalityName) : undefined,
    search.worktimeExtentId ? worktimeName(search.worktimeExtentId) : undefined,
    // AF's own mark, kept in Swedish like the municipality names — the tag's
    // name is written once, at creation, in the data's language.
    search.openForAll ? 'öppen för alla' : undefined,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Alla jobb'
}
