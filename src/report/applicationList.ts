// Ordning och filter för ansökningslistor — EN regel som Ansökningar och
// Rapport delar. Pure module: no imports from ui, render, services, or app.
//
// Ordningen: nyaste ansökningsdatum överst. Vid samma datum ligger den SENAST
// tillagda överst — addApplicationCommand lägger nya poster sist i listan, så
// "senast tillagd" är högre index. Det gör ordningen deterministisk även när en
// deltagare loggar flera jobb samma dag (vilket är normalfallet).

import type { Application } from '../model/types'

export function sortNewestFirst<T extends { appliedAt: string }>(items: readonly T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      if (a.item.appliedAt !== b.item.appliedAt) {
        return a.item.appliedAt < b.item.appliedAt ? 1 : -1
      }
      return b.index - a.index
    })
    .map(({ item }) => item)
}

export function isReported(application: Pick<Application, 'reportedAt'>): boolean {
  return Boolean(application.reportedAt)
}

export type StatusFilter = 'all' | 'unreported' | 'reported'

export interface ListFilter {
  status: StatusFilter
  // 'all' eller 'YYYY-MM'.
  month: string
}

export const NO_FILTER: ListFilter = { status: 'all', month: 'all' }

export function monthOf(appliedAt: string): string {
  return appliedAt.slice(0, 7)
}

export function filterApplications(
  applications: readonly Application[],
  filter: ListFilter,
): Application[] {
  return applications.filter((a) => {
    if (filter.month !== 'all' && monthOf(a.appliedAt) !== filter.month) return false
    if (filter.status === 'reported') return isReported(a)
    if (filter.status === 'unreported') return !isReported(a)
    return true
  })
}

// Månader som faktiskt har ansökningar, nyaste först.
export function applicationMonths(applications: readonly Application[]): string[] {
  return [...new Set(applications.map((a) => monthOf(a.appliedAt)))].sort().reverse()
}

// Antal bakom ett val när det andra filtret hålls fast — det man ser på chipet
// är exakt det man får om man trycker på det.
export function countFor(
  applications: readonly Application[],
  current: ListFilter,
  change: Partial<ListFilter>,
): number {
  return filterApplications(applications, { ...current, ...change }).length
}
