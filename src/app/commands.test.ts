import { describe, expect, it } from 'vitest'
import type { Application, Profile } from '../model/types'
import {
  addApplicationCommand,
  removeApplicationCommand,
  setProfileCommand,
  setReportedCommand,
} from './commands'
import type { CloudSync } from '../services/cloudSync'
import type { ModelState } from './commands'

const profile: Profile = {
  id: 'p1',
  firstName: 'Sara',
  lastName: 'Ahmed',
  email: 'sara@example.com',
  baseLetter: '',
  details: {},
}

const application: Application = {
  id: 'a1',
  jobTitle: 'Diskare',
  employerName: 'Branäs Fritidscenter AB',
  employmentType: 'deltid',
  appliedAt: '2026-07-03',
  surveyAnswered: false,
  municipality: 'Torsby',
  channel: 'unknown',
  status: 'sent',
}

const empty: ModelState = { profile: null, applications: [] }

describe('commands', () => {
  it('setProfile applies and inverts', () => {
    const cmd = setProfileCommand(profile)
    const next = cmd.apply(empty)
    expect(next.profile).toEqual(profile)
    expect(cmd.invert(next)).toEqual(empty)
  })

  it('addApplication applies and inverts', () => {
    const cmd = addApplicationCommand(application)
    const next = cmd.apply(empty)
    expect(next.applications).toEqual([application])
    expect(cmd.invert(next)).toEqual(empty)
  })

  it('commands never mutate the previous state', () => {
    const before: ModelState = { profile: null, applications: [] }
    addApplicationCommand(application).apply(before)
    expect(before.applications).toEqual([])
  })

  it('removeApplication removes by id and restores at the same position on invert', () => {
    const a = { ...application, id: 'a1' }
    const b = { ...application, id: 'b2' }
    const c = { ...application, id: 'c3' }
    const state: ModelState = { profile: null, applications: [a, b, c] }
    const cmd = removeApplicationCommand('b2')
    const next = cmd.apply(state)
    expect(next.applications.map((x) => x.id)).toEqual(['a1', 'c3'])
    expect(cmd.invert(next).applications.map((x) => x.id)).toEqual(['a1', 'b2', 'c3'])
  })
})

describe('setReportedCommand', () => {
  const a2: Application = { ...application, id: 'a2', appliedAt: '2026-07-04' }
  const state: ModelState = { profile: null, applications: [application, a2] }
  const clock = (...times: number[]) => {
    let i = 0
    return () => times[Math.min(i++, times.length - 1)]
  }

  it('markerar och stämplar ändringen; Ångra återställer värdet men med en NY, senare stämpel', () => {
    const cmd = setReportedCommand(['a1'], '2026-08-03', clock(1000, 2000))
    const marked = cmd.apply(state)
    expect(marked.applications[0]).toMatchObject({ reportedAt: '2026-08-03', reportedChangedAt: 1000 })
    expect(marked.applications[1].reportedAt).toBeUndefined()
    const undone = cmd.invert(marked)
    expect('reportedAt' in undone.applications[0]).toBe(false)
    expect(undone.applications[0].reportedChangedAt).toBe(2000)
    expect(undone.applications[1]).toEqual(state.applications[1])
  })

  it('Ångra stämplas strikt senare än markeringen även om klockan står still', () => {
    const cmd = setReportedCommand(['a1'], '2026-08-03', clock(1000))
    const undone = cmd.invert(cmd.apply(state))
    expect(undone.applications[0].reportedChangedAt).toBe(1001)
  })

  it('avmarkering tar bort fältet helt och stämplar ändringen', () => {
    const marked = setReportedCommand(['a1'], '2026-08-03', clock(1000)).apply(state)
    const cleared = setReportedCommand(['a1'], undefined, clock(3000)).apply(marked)
    expect('reportedAt' in cleared.applications[0]).toBe(false)
    expect(cleared.applications[0].reportedChangedAt).toBe(3000)
  })

  it('"markera alla" rör inte poster som redan har ett datum, och Ångra återställer dem orörda', () => {
    const already: ModelState = {
      profile: null,
      applications: [{ ...application, reportedAt: '2026-08-01', reportedChangedAt: 500 }, a2],
    }
    const cmd = setReportedCommand(['a1', 'a2'], '2026-08-03', clock(1000, 2000))
    const next = cmd.apply(already)
    expect(next.applications[0]).toEqual(already.applications[0])
    expect(next.applications[1].reportedAt).toBe('2026-08-03')
    const undone = cmd.invert(next)
    expect(undone.applications[0]).toEqual(already.applications[0])
    expect(undone.applications[1].reportedAt).toBeUndefined()
  })

  it('synkar bara de ändrade posterna, och Ångra synkar de återställda med den nya stämpeln', async () => {
    const calls: string[] = []
    const cloud = {
      upsertApplication: async (a: Application) => {
        calls.push(`${a.id}:${a.reportedAt ?? '-'}:${a.reportedChangedAt}`)
      },
    } as unknown as CloudSync
    const cmd = setReportedCommand(['a1', 'nonexistent'], '2026-08-03', clock(1000, 2000))
    const marked = cmd.apply(state)
    await cmd.sync?.(cloud)
    cmd.invert(marked)
    await cmd.syncUndo?.(cloud)
    expect(calls).toEqual(['a1:2026-08-03:1000', 'a1:-:2000'])
  })

  it('Ångra efter synk med nyare fjärrstämpel ⇒ enhetens Ångra vinner', () => {
    const cmd = setReportedCommand(['a1'], '2026-08-03', clock(1000, 1001))
    const marked = cmd.apply(state)
    // Synken tar in en ändring från en annan enhet vid T+5 (markerad, annat datum).
    const synced: ModelState = {
      ...marked,
      applications: marked.applications.map((a) =>
        a.id === 'a1' ? { ...a, reportedAt: '2026-08-09', reportedChangedAt: 1005 } : a,
      ),
    }
    const undone = cmd.invert(synced)
    expect(undone.applications[0].reportedChangedAt).toBeGreaterThan(1005)
  })

  it('mark/unmark/mark samma millisekund ⇒ strikt stigande stämplar', () => {
    const t = () => 5000
    let st = state
    const stamps: number[] = []
    for (const v of ['2026-08-03', undefined, '2026-08-04']) {
      st = setReportedCommand(['a1'], v, t).apply(st)
      stamps.push(st.applications[0].reportedChangedAt as number)
    }
    expect(stamps[1]).toBeGreaterThan(stamps[0])
    expect(stamps[2]).toBeGreaterThan(stamps[1])
    expect(st.applications[0].reportedAt).toBe('2026-08-04')
  })

  it('avmarkering på enhet med efterslående klocka mot inkommen framtida stämpel ⇒ avmarkeringen vinner', () => {
    const incoming: ModelState = {
      profile: null,
      applications: [{ ...application, reportedAt: '2026-08-03', reportedChangedAt: 9000 }, a2],
    }
    const cleared = setReportedCommand(['a1'], undefined, () => 1000).apply(incoming)
    expect(cleared.applications[0].reportedChangedAt).toBe(9001)
  })
})
