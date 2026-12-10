// The Arbetsförmedlingen activity report is a pure derivation of Application
// records. It never reads anything but Application records, and no field is
// invented here. Pure module: no imports from ui, render, services, or app.

import { cleanJobTitle } from './jobTitle'
import { sortNewestFirst } from './applicationList'
import type { Application, EmploymentType } from '../model/types'

export interface ReportRow {
  // Posten raden kommer från — behövs för att kunna markera den som
  // rapporterad. Inget AF-fält och aldrig med i text/CSV/PDF.
  id: string
  // Lokalt ISO-datum när markerad som inrapporterad till AF (se Application).
  reportedAt?: string
  jobTitle: string
  employerName: string
  employmentType: EmploymentType
  appliedAt: string // ISO date
  surveyAnswered: boolean
  municipality: string
  jobUrl?: string
}

// Both bounds are ISO dates (YYYY-MM-DD), inclusive. ISO dates compare
// correctly as strings, so no Date parsing is needed.
export function activityReport(
  applications: Application[],
  periodStart: string,
  periodEnd: string,
): ReportRow[] {
  // Nyaste överst, samma regel som Ansökningar (sortNewestFirst).
  return sortNewestFirst(
    applications.filter(
      (a) => a.status === 'sent' && a.appliedAt >= periodStart && a.appliedAt <= periodEnd,
    ),
  ).map((a) => ({
    id: a.id,
    reportedAt: a.reportedAt,
    // Städas även här: ansökningar som loggades innan titeln rensades vid
    // källan ligger kvar med hela annonsrubriken.
    jobTitle: cleanJobTitle(a.jobTitle),
    employerName: a.employerName,
    employmentType: a.employmentType,
    appliedAt: a.appliedAt,
    surveyAnswered: a.surveyAnswered,
    municipality: a.municipality,
    jobUrl: a.jobUrl,
  }))
}

// "Visa bara ej rapporterade". Standard är att visa ALLA — rapporten är ett
// underlag och inget får försvinna tyst; filtret är ett uttryckligt val som
// vyn säger högt ("N redan rapporterade är dolda"). Samma lista går till
// tabell, kopiera, CSV och PDF så de aldrig skiljer sig åt.
export function visibleRows(rows: ReportRow[], onlyUnreported: boolean): ReportRow[] {
  return onlyUnreported ? rows.filter((r) => !r.reportedAt) : rows
}

// Raden som MÅSTE stå i en exporterad delmängd. En fil med bara de ej
// rapporterade får aldrig kunna läsas som hela periodens rapport. Svenska, som
// resten av exporten. Tom sträng när inget utelämnats (ofiltrerad export är
// då samma innehåll som förut, nyaste först).
export function subsetNote(omitted: number): string {
  if (omitted <= 0) return ''
  return `Endast ej rapporterade ansökningar — ${omitted} redan rapporterade utelämnade`
}

// Filnamnsändelse för en delmängd, så filen inte förväxlas med hela rapporten.
export function subsetFileSuffix(omitted: number): string {
  return omitted > 0 ? '-ej-rapporterade' : ''
}

export function unreportedIds(rows: ReportRow[]): string[] {
  return rows.filter((r) => !r.reportedAt).map((r) => r.id)
}

const EMPLOYMENT_LABEL: Record<EmploymentType, string> = {
  heltid: 'Heltid',
  deltid: 'Deltid',
  timanstalld: 'Timanställd',
}

export function employmentTypeLabel(t: EmploymentType): string {
  return EMPLOYMENT_LABEL[t]
}

export function surveyLabel(answered: boolean): string {
  return answered ? 'Ja' : 'Nej'
}

// Plain text export, one block per application, easy to enter in Mina sidor.
export function reportToText(rows: ReportRow[], omitted = 0): string {
  const body = rows
    .map((r) =>
      [
        `Jobbtitel: ${r.jobTitle}`,
        `Arbetsgivare: ${r.employerName}`,
        `Anställningsform: ${employmentTypeLabel(r.employmentType)}`,
        `Datum: ${r.appliedAt}`,
        `Besvarat urvalsfrågor: ${surveyLabel(r.surveyAnswered)}`,
        `Ort: ${r.municipality}`,
        ...(r.jobUrl ? [`Länk: ${r.jobUrl}`] : []),
      ].join('\n'),
    )
    .join('\n\n')
  const note = subsetNote(omitted)
  return note ? `${note}\n\n${body}` : body
}

function csvEscape(value: string): string {
  return /[";\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

// Semicolon separated (Swedish Excel convention), with a header row.
export function reportToCsv(rows: ReportRow[], omitted = 0): string {
  const header = 'Jobbtitel;Arbetsgivare;Anställningsform;Datum;Besvarat urvalsfrågor;Ort;Länk'
  const lines = rows.map((r) =>
    [
      r.jobTitle,
      r.employerName,
      employmentTypeLabel(r.employmentType),
      r.appliedAt,
      surveyLabel(r.surveyAnswered),
      r.municipality,
      r.jobUrl ?? '',
    ]
      .map(csvEscape)
      .join(';'),
  )
  // Anmärkningsraden först (en egen rad före rubriken) när filen är en delmängd.
  const note = subsetNote(omitted)
  return [...(note ? [csvEscape(note)] : []), header, ...lines].join('\n')
}
