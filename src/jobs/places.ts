// Orter att söka i: län och kommuner, flera åt gången. Ren modul: inga
// imports från ui, render, services eller app.
//
// FORMAT (bakåtkompatibelt, ändra inte): flera val lagras som en
// kommaseparerad sträng i SAMMA fält som förut (`municipalityId`), sorterad på
// concept-id. Ett enda id är därmed byte för byte det gamla formatet — sparade
// söktaggar och "senaste sökningen" i deltagarnas localStorage och synkade data
// fungerar oförändrade, och samma uppsättning ger alltid samma sträng (samma
// searchKey ⇒ samma tagg, ingen dubblett). Kommunernas och länens concept-id:n
// är disjunkta och innehåller aldrig komma.
//
// M0-beslutet "Ort som kontroll, inte fritext" gäller fortfarande: det som kan
// väljas är de 21 länen och 290 kommunerna, aldrig påhittade regioner.

import { MUNICIPALITIES } from './municipalities'
import { REGIONS } from './regions'
import { foldName, matchMunicipalities } from './municipalitySearch'

export type PlaceKind = 'region' | 'municipality'

export interface Place {
  kind: PlaceKind
  id: string
  name: string
  code: string
}

// Samma tak som kommunsökningen: 8 rader à 44px.
export const MAX_PLACE_MATCHES = 8

const REGION_PLACES: Place[] = REGIONS.map((r) => ({ kind: 'region', ...r }))
const MUNICIPALITY_PLACES: Place[] = MUNICIPALITIES.map((m) => ({ kind: 'municipality', ...m }))
const REGION_IDS = new Set(REGIONS.map((r) => r.id))

export function placeById(id: string): Place | null {
  return (
    REGION_PLACES.find((p) => p.id === id) ??
    MUNICIPALITY_PLACES.find((p) => p.id === id) ??
    null
  )
}

export function parsePlaceIds(value: string): string[] {
  const ids: string[] = []
  for (const part of value.split(',')) {
    const id = part.trim()
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}

// Kanonisk form: unika id:n, sorterade. Samma uppsättning ⇒ samma sträng.
export function encodePlaceIds(ids: string[]): string {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].sort().join(',')
}

export function normalizePlaces(value: string): string {
  return encodePlaceIds(parsePlaceIds(value))
}

export function addPlace(value: string, id: string): string {
  return encodePlaceIds([...parsePlaceIds(value), id])
}

export function removePlace(value: string, id: string): string {
  return encodePlaceIds(parsePlaceIds(value).filter((x) => x !== id))
}

// Valda orter som objekt, ALFABETISKT på namn (svensk ordning) — samma ordning
// som i taggnamnet (placesLabel). Lagringsformatet är id-sorterat så
// searchKey är ordningsoberoende; visningsordningen är en annan sak. Okända
// id:n (ett gammalt id som försvunnit ur taxonomin) utelämnas.
export function selectedPlaces(value: string): Place[] {
  return parsePlaceIds(value)
    .map((id) => placeById(id))
    .filter((p): p is Place => p !== null)
    .sort((a, b) => a.name.localeCompare(b.name, 'sv'))
}

// Värdet utan okända id:n. Används när en sparad tagg eller en cachad sökning
// läses in, så chips, taggnamn och API-frågan alltid är överens om vilka orter
// som gäller.
export function sanitizePlaces(value: string): string {
  return encodePlaceIds(parsePlaceIds(value).filter((id) => placeById(id) !== null))
}

// Läsbart namn på valet, kort även när det är många: tre eller färre visas
// alla, annars de två första och "+N". Alfabetiskt (svensk ordning), så namnet
// inte beror på id-sorteringen.
export function placesLabel(value: string, nameOf: (id: string) => string | undefined): string {
  const names = parsePlaceIds(value)
    .map((id) => nameOf(id))
    .filter((n): n is string => Boolean(n))
    .sort((a, b) => a.localeCompare(b, 'sv'))
  if (names.length <= 3) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
}

// "region"/"regionen" viks bort när man söker län: "västra region" och
// "västra götalandsregionen" ska båda träffa Västra Götalands län, och bara
// "region" visar länen. Deterministiskt, ingen gissning: tom rest ⇒ alla län.
// Returnerar null när frågan inte nämner region alls.
function regionQuery(wanted: string): string | null {
  const stripped = wanted
    .replace(/(^|\s)region(en)?(?=\s|$)/g, ' ')
    .replace(/region(en)?$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return stripped === wanted ? null : stripped
}

// Rankning: alla matchande LÄN först (exakt > prefix > substräng), sedan
// kommunerna med kommunsökningens egen rankning. Redan valda orter utelämnas.
export function matchPlaces(
  query: string,
  exclude: string[] = [],
  limit = MAX_PLACE_MATCHES,
): Place[] {
  const wanted = foldName(query)
  if (!wanted) return []
  const skip = new Set(exclude)
  const exact: Place[] = []
  const prefix: Place[] = []
  const substring: Place[] = []
  const viaRegionWord = regionQuery(wanted)
  const regionWanted = viaRegionWord ?? wanted
  for (const region of REGION_PLACES) {
    if (skip.has(region.id)) continue
    const folded = foldName(region.name)
    if (regionWanted === '') prefix.push(region) // bara "region": alla län
    else if (folded === regionWanted) exact.push(region)
    else if (folded.startsWith(regionWanted)) prefix.push(region)
    else if (folded.includes(regionWanted)) substring.push(region)
  }
  const municipalities = matchMunicipalities(query, MUNICIPALITIES.length)
    .filter((m) => !skip.has(m.id))
    .map((m): Place => ({ kind: 'municipality', ...m }))
  return [...exact, ...prefix, ...substring, ...municipalities].slice(0, limit)
}

// Det ort-val texten entydigt betyder, eller null. Först bokstavstro match mot
// hela namnet (kommun eller län). Annars länets kortnamn utan "län"
// ("halland" ⇒ Hallands län, "skane" ⇒ Skåne län). Entydigt krävs, och "Habo"
// mot "Håbo" avgörs som i kommunsökningen av den bokstavstrogna skrivningen.
export function resolvePlace(query: string): Place | null {
  const wanted = foldName(query)
  if (!wanted) return null
  const literal = query.trim().toLowerCase()
  const full = [...REGION_PLACES, ...MUNICIPALITY_PLACES].filter(
    (p) => foldName(p.name) === wanted,
  )
  if (full.length === 1) return full[0]
  if (full.length > 1) return full.find((p) => p.name.toLowerCase() === literal) ?? null
  const shortWanted = regionQuery(wanted) ?? wanted
  const short = REGION_PLACES.filter((r) => {
    const folded = foldName(r.name)
    return (
      folded.replace(/ lan$/, '') === shortWanted ||
      folded.replace(/s lan$/, '') === shortWanted
    )
  })
  if (short.length === 1) return short[0]
  if (short.length > 1) return null
  // Med ordet "region" i frågan ("västra region"): entydigt PREFIX räcker,
  // annars ingen gissning ("väst region" träffar fyra län ⇒ null; "söder
  // region" ger Södermanlands län, det enda länet som börjar så).
  if (regionQuery(wanted)) {
    const byPrefix = REGION_PLACES.filter((r) => foldName(r.name).startsWith(shortWanted))
    return byPrefix.length === 1 ? byPrefix[0] : null
  }
  return null
}

// Frågeparametrar för API:t: kommuner ⇒ upprepade municipality, län ⇒
// upprepade region (upprepade parametrar är ELLER, mätt mot live-API:t).
// Levande annonser tar concept-id; ARKIVET tar koder (concept-id ger 500).
// Okända id:n (försvunna ur taxonomin) filtreras bort konsekvent, live och i
// arkivet — samma regel som för chips och taggnamn.
export function placeQueryParams(
  value: string,
  archive: boolean,
): { municipality: string[]; region: string[] } {
  const municipality: string[] = []
  const region: string[] = []
  for (const id of parsePlaceIds(value)) {
    if (REGION_IDS.has(id)) {
      const code = archive ? REGIONS.find((r) => r.id === id)?.code : id
      if (code) region.push(code)
    } else {
      const known = MUNICIPALITIES.find((m) => m.id === id)
      const code = archive ? known?.code : known?.id
      if (code) municipality.push(code)
    }
  }
  return { municipality, region }
}

// Lägger parametrarna på en URL. Delad av JobSearch och JobAd Links så
// parameternamnen bara finns på ett ställe (API:erna ignorerar okända
// parametrar TYST, så namnen testlåses).
export function applyPlaceParams(url: URL, value: string, archive = false): void {
  const { municipality, region } = placeQueryParams(value, archive)
  for (const m of municipality) url.searchParams.append('municipality', m)
  for (const r of region) url.searchParams.append('region', r)
}
