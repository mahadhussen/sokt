import { describe, expect, it } from 'vitest'
import type { Application } from '../model/types'
import {
  NO_FILTER,
  applicationMonths,
  countFor,
  filterApplications,
  isReported,
  monthOf,
  sortNewestFirst,
} from './applicationList'

function app(id: string, appliedAt: string, reportedAt?: string): Application {
  return {
    id,
    jobTitle: 'Diskare',
    employerName: 'AB',
    employmentType: 'heltid',
    appliedAt,
    surveyAnswered: false,
    municipality: 'Malmö',
    channel: 'manual',
    status: 'sent',
    ...(reportedAt ? { reportedAt } : {}),
  }
}

describe('sortNewestFirst', () => {
  it('nyaste datum överst', () => {
    const sorted = sortNewestFirst([app('a', '2026-11-02'), app('b', '2026-11-20'), app('c', '2026-10-30')])
    expect(sorted.map((a) => a.id)).toEqual(['b', 'a', 'c'])
  })

  it('samma datum: senast tillagd (högst index) överst', () => {
    const sorted = sortNewestFirst([
      app('first', '2026-11-02'),
      app('second', '2026-11-02'),
      app('third', '2026-11-02'),
    ])
    expect(sorted.map((a) => a.id)).toEqual(['third', 'second', 'first'])
  })

  it('är deterministisk och muterar inte indata', () => {
    const input = [app('a', '2026-11-02'), app('b', '2026-11-02')]
    const snapshot = input.map((a) => a.id)
    expect(sortNewestFirst(input).map((a) => a.id)).toEqual(sortNewestFirst(input).map((a) => a.id))
    expect(input.map((a) => a.id)).toEqual(snapshot)
  })

  it('månadsskifte och årsskifte ordnas rätt (ISO-strängar)', () => {
    const sorted = sortNewestFirst([app('dec', '2025-12-31'), app('jan', '2026-01-01'), app('nov', '2025-11-30')])
    expect(sorted.map((a) => a.id)).toEqual(['jan', 'dec', 'nov'])
  })
})

describe('filter och räknare', () => {
  const list = [
    app('a', '2026-11-20', '2026-12-02'),
    app('b', '2026-11-05'),
    app('c', '2026-10-30', '2026-11-03'),
    app('d', '2026-10-01'),
    app('e', '2026-12-04'),
  ]

  it('isReported: saknat fält = ej rapporterad (gamla poster)', () => {
    expect(isReported(app('x', '2026-01-01'))).toBe(false)
    expect(isReported(app('x', '2026-01-01', '2026-02-01'))).toBe(true)
  })

  it('månader som har ansökningar, nyaste först', () => {
    expect(applicationMonths(list)).toEqual(['2026-12', '2026-11', '2026-10'])
    expect(applicationMonths([])).toEqual([])
    expect(monthOf('2026-11-20')).toBe('2026-11')
  })

  it('status- och månadsfilter kombineras', () => {
    expect(filterApplications(list, NO_FILTER)).toHaveLength(5)
    expect(filterApplications(list, { status: 'unreported', month: 'all' }).map((a) => a.id)).toEqual(['b', 'd', 'e'])
    expect(filterApplications(list, { status: 'reported', month: 'all' }).map((a) => a.id)).toEqual(['a', 'c'])
    expect(filterApplications(list, { status: 'unreported', month: '2026-11' }).map((a) => a.id)).toEqual(['b'])
    expect(filterApplications(list, { status: 'all', month: '2026-10' }).map((a) => a.id)).toEqual(['c', 'd'])
  })

  it('countFor: antalet bakom ett chip med det andra filtret fasthållet', () => {
    const current = { status: 'unreported' as const, month: '2026-11' }
    expect(countFor(list, current, { status: 'all' })).toBe(2) // a, b i november
    expect(countFor(list, current, { status: 'reported' })).toBe(1)
    expect(countFor(list, current, { month: 'all' })).toBe(3) // b, d, e ej rapporterade
    expect(countFor(list, current, { month: '2026-12' })).toBe(1)
  })
})
