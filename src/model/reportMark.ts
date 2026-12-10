// Vilken version av "rapporterad till AF"-markeringen som gäller när två
// kopior av samma ansökan möts (synk mellan enheter, återställning från
// säkerhetskopia). Pure module.
//
// REGEL: SENASTE ÄNDRINGEN VINNER, mätt med reportedChangedAt (epoch ms som
// stämplas vid både markering och avmarkering). En markering är alltså inte
// klibbig: avmarkerad på telefonen och fortfarande markerad på datorn ger
// "avmarkerad överallt" när telefonens ändring är den senaste — och tvärtom.
// Klibbig markering (union) var det första förslaget och förkastades: en
// felaktigt grön ansökan döljs av "visa bara ej rapporterade" och leder till
// underrapportering mot AF. Lika stämplar (eller inga alls, äldre poster)
// ⇒ den lokala kopian består. Övriga fält rörs aldrig här.

import type { Application } from './types'

const stamp = (a: Pick<Application, 'reportedChangedAt'>) => a.reportedChangedAt ?? 0

// Lokal kopia med den andras markering om den är senare ändrad, annars oförändrad.
export function withNewerMark(local: Application, other: Application): Application {
  if (stamp(other) <= stamp(local)) return local
  const next: Application = { ...local, reportedChangedAt: other.reportedChangedAt }
  if (other.reportedAt) next.reportedAt = other.reportedAt
  else delete next.reportedAt
  return next
}

export function markIsNewer(local: Application, other: Application): boolean {
  return stamp(local) > stamp(other)
}
