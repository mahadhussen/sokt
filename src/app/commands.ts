// Edits are commands with apply and invert. Nothing mutates outside a command.

import type { Application, Profile } from '../model/types'
import type { CloudSync } from '../services/cloudSync'

export interface ModelState {
  profile: Profile | null
  applications: Application[]
}

export interface Command {
  label: string
  apply(state: ModelState): ModelState
  invert(state: ModelState): ModelState
  // How this edit reaches the account, when there is one. Per entity, never a
  // whole-model rewrite: two devices editing different applications must not
  // overwrite each other. Absent means the change is device-local.
  sync?(cloud: CloudSync): Promise<void>
  // The same edit, undone. Without this, undo would look correct on screen and
  // leave the account holding the version the participant just took back.
  syncUndo?(cloud: CloudSync): Promise<void>
}

export function setProfileCommand(profile: Profile): Command {
  let previous: Profile | null = null
  return {
    label: 'Spara profil',
    apply(state) {
      previous = state.profile
      return { ...state, profile }
    },
    invert(state) {
      return { ...state, profile: previous }
    },
    sync: (cloud) => cloud.saveProfile(profile),
    syncUndo: (cloud) => (previous ? cloud.saveProfile(previous) : Promise.resolve()),
  }
}

export function addApplicationCommand(application: Application): Command {
  return {
    label: 'Logga ansökan',
    apply(state) {
      return { ...state, applications: [...state.applications, application] }
    },
    invert(state) {
      return {
        ...state,
        applications: state.applications.filter((a) => a.id !== application.id),
      }
    },
    sync: (cloud) => cloud.upsertApplication(application),
    syncUndo: (cloud) => cloud.deleteApplication(application.id),
  }
}

export function removeApplicationCommand(applicationId: string): Command {
  let removed: Application | undefined
  let index = -1
  return {
    label: 'Ta bort ansökan',
    apply(state) {
      index = state.applications.findIndex((a) => a.id === applicationId)
      removed = index >= 0 ? state.applications[index] : undefined
      return {
        ...state,
        applications: state.applications.filter((a) => a.id !== applicationId),
      }
    },
    invert(state) {
      if (!removed || index < 0) return state
      const applications = [...state.applications]
      applications.splice(index, 0, removed)
      return { ...state, applications }
    },
    sync: (cloud) => cloud.deleteApplication(applicationId),
    syncUndo: (cloud) => (removed ? cloud.upsertApplication(removed) : Promise.resolve()),
  }
}

// En ändring gjord HÄR slår alltid varje stämpel den här enheten redan sett:
// max(väggklockan, ansökans nuvarande stämpel + 1). Annars kan en enhet med
// efterslående klocka stämpla sin avmarkering lägre än en inkommen nyare
// ändring och tyst bli överröstad, och två ändringar inom samma millisekund
// får lika stämplar (ingen sida vinner). KVARVARANDE GRÄNS: har enheten aldrig
// sett den andras nyare ändring avgör väggklockorna; det stängs bara helt med
// en servertidsstämpel.
function nextStamp(current: Pick<Application, 'reportedChangedAt'>, wallClock: number): number {
  return Math.max(wallClock, (current.reportedChangedAt ?? 0) + 1)
}

// Markera ansökningar som redan inrapporterade till Arbetsförmedlingen
// (reportedAt = lokalt ISO-datum), eller ångra markeringen (reportedAt =
// undefined). Ett kommando för både en rad och "markera alla i perioden", så
// Ångra tar tillbaka exakt det som just gjordes och ingenting annat.
//
// Varje ändring stämplas med reportedChangedAt (epoch ms) — även avmarkering
// och även Ångra, som är en NY ändring och inte en återgång till det gamla
// värdet med den gamla stämpeln. Annars skulle en annan enhets nyare version
// av markeringen vinna över en Ångra vid nästa synk.
//
// Bara poster vars värde faktiskt ändras berörs och synkas: "markera alla"
// skriver aldrig om en post som redan har ett (äldre) rapporteringsdatum.
export function setReportedCommand(
  ids: string[],
  reportedAt: string | undefined,
  now: () => number = Date.now,
): Command {
  let before: Application[] = []
  let after: Application[] = []
  let undone: Application[] = []
  return {
    label: reportedAt ? 'Markera som rapporterad' : 'Ångra rapporterad',
    apply(state) {
      const wanted = new Set(ids)
      before = []
      after = []
      undone = []
      const applications = state.applications.map((a) => {
        if (!wanted.has(a.id)) return a
        // Markera: redan rapporterad (oavsett datum) lämnas orörd. Avmarkera:
        // bara de som faktiskt är markerade.
        if (reportedAt ? a.reportedAt !== undefined : a.reportedAt === undefined) return a
        const next: Application = { ...a, reportedChangedAt: nextStamp(a, now()) }
        if (reportedAt) next.reportedAt = reportedAt
        else delete next.reportedAt
        before.push(a)
        after.push(next)
        return next
      })
      return { ...state, applications }
    },
    invert(state) {
      const originals = new Map(before.map((a) => [a.id, a]))
      undone = []
      const applications = state.applications.map((a) => {
        const original = originals.get(a.id)
        if (!original) return a
        // Stämpla mot ansökans AKTUELLA stämpel i state (kan ha tagits in från
        // en annan enhet sedan kommandot kördes), inte mot den som fanns då.
        const restored: Application = { ...original, reportedChangedAt: nextStamp(a, now()) }
        undone.push(restored)
        return restored
      })
      return { ...state, applications }
    },
    sync: async (cloud) => {
      for (const a of after) await cloud.upsertApplication(a)
    },
    syncUndo: async (cloud) => {
      for (const a of undone) await cloud.upsertApplication(a)
    },
  }
}
