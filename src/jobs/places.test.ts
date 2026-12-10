import { describe, expect, it } from 'vitest'
import {
  addPlace,
  applyPlaceParams,
  encodePlaceIds,
  matchPlaces,
  normalizePlaces,
  parsePlaceIds,
  placeById,
  placeQueryParams,
  placesLabel,
  removePlace,
  resolvePlace,
  sanitizePlaces,
  selectedPlaces,
} from './places'
import { REGIONS } from './regions'
import { MUNICIPALITIES } from './municipalities'

const GOTEBORG = MUNICIPALITIES.find((m) => m.name === 'Göteborg')!
const MOLNDAL = MUNICIPALITIES.find((m) => m.name === 'Mölndal')!
const VG = REGIONS.find((r) => r.name === 'Västra Götalands län')!
const HALLAND = REGIONS.find((r) => r.name === 'Hallands län')!

describe('regions-datat', () => {
  it('21 län med unika id och koder (facit: NUTS3)', () => {
    expect(REGIONS).toHaveLength(21)
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(21)
    expect(new Set(REGIONS.map((r) => r.code)).size).toBe(21)
    expect(VG).toMatchObject({ id: 'zdoY_6u5_Krt', code: '14' })
    expect(HALLAND).toMatchObject({ id: 'wjee_qH2_yb6', code: '13' })
  })

  it('län- och kommun-id:n är disjunkta och saknar komma (annars går formatet sönder)', () => {
    const all = [...REGIONS.map((r) => r.id), ...MUNICIPALITIES.map((m) => m.id)]
    expect(new Set(all).size).toBe(all.length)
    expect(all.some((id) => id.includes(','))).toBe(false)
  })
})

describe('kodning: bakåtkompatibel och ordningsnormaliserad', () => {
  it('ett enda gammalt kommun-id är oförändrat (gamla taggar fungerar exakt som förut)', () => {
    expect(normalizePlaces(GOTEBORG.id)).toBe(GOTEBORG.id)
    expect(normalizePlaces('')).toBe('')
  })

  it('samma uppsättning ger samma sträng oavsett ordning och dubbletter', () => {
    const a = encodePlaceIds([GOTEBORG.id, MOLNDAL.id])
    expect(encodePlaceIds([MOLNDAL.id, GOTEBORG.id, GOTEBORG.id])).toBe(a)
    expect(normalizePlaces(` ${MOLNDAL.id}, ${GOTEBORG.id} ,,`)).toBe(a)
    expect(parsePlaceIds(a).sort()).toEqual([GOTEBORG.id, MOLNDAL.id].sort())
  })

  it('addPlace/removePlace', () => {
    const two = addPlace(addPlace('', GOTEBORG.id), MOLNDAL.id)
    expect(parsePlaceIds(two)).toHaveLength(2)
    expect(addPlace(two, GOTEBORG.id)).toBe(two)
    expect(removePlace(two, MOLNDAL.id)).toBe(GOTEBORG.id)
    expect(removePlace(GOTEBORG.id, GOTEBORG.id)).toBe('')
  })

  it('selectedPlaces är alfabetisk (samma ordning som taggnamnet) oavsett id-ordning', () => {
    const ids = encodePlaceIds([VG.id, MOLNDAL.id, GOTEBORG.id])
    expect(selectedPlaces(ids).map((p) => p.name)).toEqual(['Göteborg', 'Mölndal', 'Västra Götalands län'])
    expect(placesLabel(ids, (id) => placeById(id)?.name)).toBe('Göteborg, Mölndal, Västra Götalands län')
  })

  it('sanitizePlaces tar bort okända id:n och bevarar kända (ordningsnormaliserat)', () => {
    expect(sanitizePlaces(`okand,${GOTEBORG.id}`)).toBe(GOTEBORG.id)
    expect(sanitizePlaces('okand')).toBe('')
  })

  it('selectedPlaces utelämnar okända id:n', () => {
    expect(selectedPlaces(`${VG.id},finnsinte`).map((p) => p.name)).toEqual([VG.name])
  })
})

describe('matchPlaces', () => {
  it('"väst" ger Västra Götalands län före kommuner, och länen är märkta som län', () => {
    const result = matchPlaces('väst')
    expect(result[0]).toMatchObject({ kind: 'region', name: 'Västerbottens län' })
    const names = result.map((p) => p.name)
    expect(names).toContain('Västra Götalands län')
    // Alla län kommer före första kommunen.
    const firstMunicipality = result.findIndex((p) => p.kind === 'municipality')
    expect(firstMunicipality).toBeGreaterThan(0)
    expect(result.slice(0, firstMunicipality).every((p) => p.kind === 'region')).toBe(true)
    expect(result.slice(firstMunicipality).map((p) => p.name)).toContain('Västerås')
  })

  it('diakritvikning: "vastra" träffar Västra Götalands län', () => {
    expect(matchPlaces('vastra').map((p) => p.name)).toContain('Västra Götalands län')
  })

  it('"göte" ger Göteborg (kommun) — inget län börjar på göte', () => {
    expect(matchPlaces('göte').map((p) => p.name)).toEqual(['Göteborg', 'Götene'])
  })

  it('"västra region" (Mahads eget ord) ger Västra Götalands län högst upp', () => {
    expect(matchPlaces('västra region')[0]).toMatchObject({ kind: 'region', name: 'Västra Götalands län' })
    expect(matchPlaces('vastra gotalandsregionen')[0].name).toBe('Västra Götalands län')
    expect(matchPlaces('region västra')[0].name).toBe('Västra Götalands län')
    expect(matchPlaces('skåneregionen')[0].name).toBe('Skåne län')
  })

  it('bara "region" visar länen (inga kommuner), och ordet påverkar inte vanliga sökningar', () => {
    const all = matchPlaces('region')
    expect(all.length).toBe(8)
    expect(all.every((p) => p.kind === 'region')).toBe(true)
    expect(matchPlaces('göte').map((p) => p.name)).toEqual(['Göteborg', 'Götene'])
  })

  it('redan valda orter utelämnas', () => {
    expect(matchPlaces('göte', [GOTEBORG.id]).map((p) => p.name)).toEqual(['Götene'])
  })

  it('tom sökning och taket', () => {
    expect(matchPlaces('')).toEqual([])
    expect(matchPlaces('a').length).toBeLessThanOrEqual(8)
  })
})

describe('resolvePlace', () => {
  it('region-prefix: entydigt prefix väljer länet, tvetydigt ger null', () => {
    expect(resolvePlace('söder region')?.name).toBe('Södermanlands län')
    expect(resolvePlace('väst region')).toBeNull()
  })

  it('hela namnet', () => {
    expect(resolvePlace('malmo')?.name).toBe('Malmö')
    expect(resolvePlace('vastra gotalands lan')?.id).toBe(VG.id)
  })

  it('länets kortnamn utan "län"', () => {
    expect(resolvePlace('halland')?.id).toBe(HALLAND.id)
    expect(resolvePlace('Skåne')?.name).toBe('Skåne län')
  })

  it('Gotland: kommunen vinner på exakt namn (samma geografi, inget tvetydigt)', () => {
    expect(resolvePlace('gotland')).toMatchObject({ kind: 'municipality', name: 'Gotland' })
  })

  it('"X-regionen" löses till länet', () => {
    expect(resolvePlace('Skåneregionen')?.name).toBe('Skåne län')
    expect(resolvePlace('västra götalandsregionen')?.id).toBe(VG.id)
  })

  it('"västra region" löses entydigt till Västra Götalands län; tvetydigt ger null', () => {
    expect(resolvePlace('västra region')?.id).toBe(VG.id)
    expect(resolvePlace('väst region')).toBeNull() // Väster-/Västmanland/Västra: flera
  })

  it('felstavning och tomt ger null — aldrig en gissning', () => {
    expect(resolvePlace('göteborj')).toBeNull()
    expect(resolvePlace('väst')).toBeNull()
    expect(resolvePlace('  ')).toBeNull()
  })
})

describe('placesLabel', () => {
  const nameOf = (id: string) => placeById(id)?.name
  it('namnger läsbart och alfabetiskt', () => {
    expect(placesLabel(encodePlaceIds([MOLNDAL.id, GOTEBORG.id]), nameOf)).toBe('Göteborg, Mölndal')
    expect(placesLabel(VG.id, nameOf)).toBe('Västra Götalands län')
    expect(placesLabel('', nameOf)).toBe('')
  })

  it('kortar när det är fler än tre', () => {
    const ids = ['Ale', 'Alingsås', 'Alvesta', 'Aneby', 'Arboga'].map(
      (n) => MUNICIPALITIES.find((m) => m.name === n)!.id,
    )
    expect(placesLabel(encodePlaceIds(ids), nameOf)).toBe('Ale, Alingsås +3')
    expect(placesLabel(encodePlaceIds(ids.slice(0, 3)), nameOf)).toBe('Ale, Alingsås, Alvesta')
  })
})

describe('API-parametrar (testlåsta namn — API:t ignorerar okända parametrar tyst)', () => {
  const urlFor = (value: string, archive = false) => {
    const url = new URL('https://example.test/search')
    applyPlaceParams(url, value, archive)
    return url
  }

  it('flera kommuner ⇒ upprepade municipality (concept-id live)', () => {
    const url = urlFor(encodePlaceIds([GOTEBORG.id, MOLNDAL.id]))
    expect(url.searchParams.getAll('municipality').sort()).toEqual([GOTEBORG.id, MOLNDAL.id].sort())
    expect(url.searchParams.has('region')).toBe(false)
  })

  it('län ⇒ region, kommun ⇒ municipality i samma fråga', () => {
    const url = urlFor(encodePlaceIds([HALLAND.id, GOTEBORG.id]))
    expect(url.searchParams.getAll('region')).toEqual([HALLAND.id])
    expect(url.searchParams.getAll('municipality')).toEqual([GOTEBORG.id])
  })

  it('arkivet får KODER, inte concept-id', () => {
    const url = urlFor(encodePlaceIds([VG.id, HALLAND.id, GOTEBORG.id, MOLNDAL.id]), true)
    expect(url.searchParams.getAll('region').sort()).toEqual(['13', '14'])
    expect(url.searchParams.getAll('municipality').sort()).toEqual(
      [GOTEBORG.code, MOLNDAL.code].sort(),
    )
  })

  it('okänt id filtreras bort konsekvent, live och i arkivet, men kända kvarstår', () => {
    expect(placeQueryParams('okand_id', false)).toEqual({ municipality: [], region: [] })
    expect(placeQueryParams('okand_id', true)).toEqual({ municipality: [], region: [] })
    const mixed = encodePlaceIds(['okand_id', GOTEBORG.id])
    expect(placeQueryParams(mixed, false).municipality).toEqual([GOTEBORG.id])
    expect(placeQueryParams(mixed, true).municipality).toEqual([GOTEBORG.code])
  })

  it('tomt val ger inga parametrar', () => {
    expect([...urlFor('').searchParams.keys()]).toEqual([])
  })
})
