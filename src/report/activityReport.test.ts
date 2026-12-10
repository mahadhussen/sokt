import { describe, expect, it } from 'vitest'
import type { Application } from '../model/types'
import {
  activityReport,
  reportToCsv,
  reportToText,
  subsetFileSuffix,
  subsetNote,
  unreportedIds,
  visibleRows,
} from './activityReport'

function app(overrides: Partial<Application>): Application {
  return {
    id: 'a1',
    jobTitle: 'Lokalvårdare',
    employerName: 'Städ AB',
    employmentType: 'deltid',
    appliedAt: '2026-07-02',
    surveyAnswered: false,
    municipality: 'Uppsala',
    channel: 'url:https://example.se/apply',
    jobUrl: 'https://arbetsformedlingen.se/platsbanken/annonser/1',
    status: 'sent',
    ...overrides,
  }
}

describe('activityReport', () => {
  it('includes only sent applications inside the period, inclusive bounds', () => {
    const rows = activityReport(
      [
        app({ id: 'inside', appliedAt: '2026-07-02' }),
        app({ id: 'start', appliedAt: '2026-07-01' }),
        app({ id: 'end', appliedAt: '2026-07-31' }),
        app({ id: 'before', appliedAt: '2026-06-30' }),
        app({ id: 'after', appliedAt: '2026-08-01' }),
        app({ id: 'draft', appliedAt: '2026-07-10', status: 'draft' }),
      ],
      '2026-07-01',
      '2026-07-31',
    )
    // Nyaste överst (avsiktlig ändring: var stigande före 2026-12-10, då
    // Mahad bad om senaste överst i både Ansökningar och Rapport).
    expect(rows.map((r) => r.appliedAt)).toEqual(['2026-07-31', '2026-07-02', '2026-07-01'])
  })

  it('derives every AF field from the Application record only', () => {
    const rows = activityReport([app({})], '2026-07-01', '2026-07-31')
    expect(rows[0]).toEqual({
      // id och reportedAt följer med så vyn kan markera raden — de är inte
      // AF-fält och finns inte i text/CSV/PDF.
      id: 'a1',
      reportedAt: undefined,
      jobTitle: 'Lokalvårdare',
      employerName: 'Städ AB',
      employmentType: 'deltid',
      appliedAt: '2026-07-02',
      surveyAnswered: false,
      municipality: 'Uppsala',
      jobUrl: 'https://arbetsformedlingen.se/platsbanken/annonser/1',
    })
  })

  it('sorts rows newest first (changed from ascending on 2026-12-10, by request)', () => {
    const rows = activityReport(
      [app({ appliedAt: '2026-07-05' }), app({ appliedAt: '2026-07-20' })],
      '2026-07-01',
      '2026-07-31',
    )
    expect(rows.map((r) => r.appliedAt)).toEqual(['2026-07-20', '2026-07-05'])
  })

  it('same date: the most recently added application comes first', () => {
    const rows = activityReport(
      [
        app({ id: 'first', appliedAt: '2026-07-05' }),
        app({ id: 'second', appliedAt: '2026-07-05' }),
        app({ id: 'older', appliedAt: '2026-07-01' }),
        app({ id: 'third', appliedAt: '2026-07-05' }),
      ],
      '2026-07-01',
      '2026-07-31',
    )
    expect(rows.map((r) => r.id)).toEqual(['third', 'second', 'first', 'older'])
  })
})

describe('report export', () => {
  const rows = activityReport([app({})], '2026-07-01', '2026-07-31')

  it('renders the six AF fields as text', () => {
    const text = reportToText(rows)
    expect(text).toContain('Jobbtitel: Lokalvårdare')
    expect(text).toContain('Arbetsgivare: Städ AB')
    expect(text).toContain('Anställningsform: Deltid')
    expect(text).toContain('Datum: 2026-07-02')
    expect(text).toContain('Besvarat urvalsfrågor: Nej')
    expect(text).toContain('Ort: Uppsala')
  })

  it('renders csv with header and escaping', () => {
    const csv = reportToCsv(
      activityReport([app({ employerName: 'Bygg; "Smide" AB' })], '2026-07-01', '2026-07-31'),
    )
    const [header, line] = csv.split('\n')
    expect(header).toBe(
      'Jobbtitel;Arbetsgivare;Anställningsform;Datum;Besvarat urvalsfrågor;Ort;Länk',
    )
    expect(line).toContain('"Bygg; ""Smide"" AB"')
  })
})

describe('rapporterad-filtret', () => {
  const rows = activityReport(
    [
      app({ id: 'a', appliedAt: '2026-07-03', reportedAt: '2026-08-02' }),
      app({ id: 'b', appliedAt: '2026-07-02' }),
      app({ id: 'c', appliedAt: '2026-07-01' }),
    ],
    '2026-07-01',
    '2026-07-31',
  )

  it('standard visar ALLA rader — inget försvinner tyst', () => {
    expect(visibleRows(rows, false).map((r) => r.id)).toEqual(['a', 'b', 'c'])
  })

  it('"bara ej rapporterade" döljer de markerade och bevarar ordningen', () => {
    expect(visibleRows(rows, true).map((r) => r.id)).toEqual(['b', 'c'])
  })

  it('unreportedIds är exakt de ej markerade', () => {
    expect(unreportedIds(rows)).toEqual(['b', 'c'])
  })

  it('text och CSV bär samma rader som filtret ger, i samma ordning, utan markeringen', () => {
    const shown = visibleRows(rows, true)
    const text = reportToText(shown)
    expect(text.indexOf('2026-07-02')).toBeLessThan(text.indexOf('2026-07-01'))
    expect(text).not.toContain('2026-07-03')
    expect(reportToCsv(shown).split('\n')).toHaveLength(3)
    expect(text).not.toContain('2026-08-02')
  })
})

describe('delmängdsexport (visa bara ej rapporterade) måste säga att den är en delmängd', () => {
  const rows = activityReport([app({})], '2026-07-01', '2026-07-31')

  it('ofiltrerad export är byte för byte som förut (testlås)', () => {
    expect(reportToText(rows)).toBe(
      [
        'Jobbtitel: Lokalvårdare',
        'Arbetsgivare: Städ AB',
        'Anställningsform: Deltid',
        'Datum: 2026-07-02',
        'Besvarat urvalsfrågor: Nej',
        'Ort: Uppsala',
        'Länk: https://arbetsformedlingen.se/platsbanken/annonser/1',
      ].join('\n'),
    )
    expect(reportToCsv(rows)).toBe(
      'Jobbtitel;Arbetsgivare;Anställningsform;Datum;Besvarat urvalsfrågor;Ort;Länk\n' +
        'Lokalvårdare;Städ AB;Deltid;2026-07-02;Nej;Uppsala;https://arbetsformedlingen.se/platsbanken/annonser/1',
    )
    expect(reportToText(rows, 0)).toBe(reportToText(rows))
    expect(reportToCsv(rows, 0)).toBe(reportToCsv(rows))
    expect(subsetNote(0)).toBe('')
    expect(subsetFileSuffix(0)).toBe('')
  })

  it('delmängd: tydlig rad först i text och CSV, och filnamnssuffix', () => {
    const note = 'Endast ej rapporterade ansökningar — 3 redan rapporterade utelämnade'
    expect(subsetNote(3)).toBe(note)
    expect(reportToText(rows, 3).startsWith(`${note}\n\nJobbtitel:`)).toBe(true)
    const csv = reportToCsv(rows, 3).split('\n')
    expect(csv[0]).toBe(note)
    expect(csv[1].startsWith('Jobbtitel;')).toBe(true)
    expect(subsetFileSuffix(3)).toBe('-ej-rapporterade')
  })
})
