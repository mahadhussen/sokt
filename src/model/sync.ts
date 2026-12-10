// Merging this device with the account. Pure module: no imports from ui,
// render, services, or app.
//
// The rules exist to make sync incapable of losing an application:
//
//  * A row this device has and the account does not is UPLOADED, never dropped.
//    Signing in on a phone that has been used offline for a month must not cost
//    that month.
//  * A row the account has and this device does not is ADDED. That is the whole
//    point: the broken phone, the cleared browser, the library computer.
//  * A row the account says was deleted is REMOVED here too — otherwise a
//    delete on one device is resurrected by the next sync from another, and
//    the participant cannot get rid of it anywhere.
//  * An existing local row is never overwritten by the account's copy. Both
//    sides are the same participant's own edits, and the one in front of them
//    is the one they can see.
//  * The ONE exception is the "already reported to AF" mark (reportedAt +
//    reportedChangedAt). There the LATEST CHANGE WINS, in both directions and
//    including removals — see model/reportMark. A local row adopts the
//    account's mark when the account's change is newer; a local mark change the
//    account has not seen yet is pushed up (unless the account's table has no
//    such columns yet, remote.reportedAtSupported === false). The mark is NOT
//    sticky: a removed mark stays removed, so a falsely green application is
//    never hidden by "show only unreported" and under-reported to AF.

import type { Application, Profile } from './types'
import { markIsNewer, withNewerMark } from './reportMark'

export interface LocalState {
  profile: Profile | null
  applications: Application[]
}

export interface RemoteSnapshot {
  profile: Profile | null
  applications: Application[]
  deletedIds: string[]
  // False when the account's applications table is known not to have the
  // reported_at column yet (migration not run). Undefined = unknown.
  reportedAtSupported?: boolean
}

export interface MergedState {
  profile: Profile | null
  applications: Application[]
  // Rows the account has never seen; the caller pushes these up.
  toUpload: Application[]
  addedFromAccount: number
  removedAsDeleted: number
}

export function mergeRemote(local: LocalState, remote: RemoteSnapshot): MergedState {
  const deleted = new Set(remote.deletedIds)
  const kept = local.applications.filter((a) => !deleted.has(a.id))
  const removedAsDeleted = local.applications.length - kept.length

  const localIds = new Set(kept.map((a) => a.id))
  const fromAccount = remote.applications.filter((a) => !localIds.has(a.id))

  const remoteById = new Map(remote.applications.map((a) => [a.id, a]))
  const withMarks = kept.map((a) => {
    const theirs = remoteById.get(a.id)
    return theirs ? withNewerMark(a, theirs) : a
  })

  const remoteIds = new Set([...remote.applications.map((a) => a.id), ...remote.deletedIds])
  const neverUploaded = withMarks.filter((a) => !remoteIds.has(a.id))
  const marksToPush =
    remote.reportedAtSupported === false
      ? []
      : withMarks.filter((a) => {
          const theirs = remoteById.get(a.id)
          return theirs !== undefined && markIsNewer(a, theirs)
        })
  const toUpload = [...neverUploaded, ...marksToPush]

  return {
    profile: local.profile ?? remote.profile,
    applications: [...withMarks, ...fromAccount],
    toUpload,
    addedFromAccount: fromAccount.length,
    removedAsDeleted,
  }
}
