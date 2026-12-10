import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Application } from '../model/types'

// Fejkad Supabase-klient: spelar in varje upsert och låter testet bestämma
// om tabellen "har" kolumnen reported_at (migrationen körd eller inte).
function fakeClient(opts: { hasColumn: boolean; otherError?: { code: string; message: string } }) {
  const upserts: Record<string, unknown>[] = []
  const db = {
    from(table: string) {
      return {
        upsert: async (row: Record<string, unknown>) => {
          upserts.push({ table, ...row })
          if (opts.otherError) return { error: opts.otherError }
          if (!opts.hasColumn && 'reported_at' in row) {
            return {
              error: {
                code: 'PGRST204',
                message: "Could not find the 'reported_at' column of 'applications' in the schema cache",
              },
            }
          }
          return { error: null }
        },
        select: async () => ({ data: selectRows, error: null }),
      }
    },
  }
  let selectRows: Record<string, unknown>[] = []
  return {
    db: db as never,
    upserts,
    setRows: (rows: Record<string, unknown>[]) => {
      selectRows = rows
    },
  }
}

const application: Application = {
  id: 'a1',
  jobTitle: 'Diskare',
  employerName: 'Krog AB',
  employmentType: 'deltid',
  appliedAt: '2026-11-20',
  surveyAnswered: false,
  municipality: 'Malmö',
  channel: 'manual',
  status: 'sent',
  reportedAt: '2026-12-02',
  reportedChangedAt: 1765000000000,
}

// Modulnivåflaggan "kolumnen saknas" ska börja om för varje test.
let createSupabaseSync: typeof import('./cloudSync').createSupabaseSync
beforeEach(async () => {
  vi.resetModules()
  ;({ createSupabaseSync } = await import('./cloudSync'))
})

describe('cloudSync: reported_at', () => {
  it('med kolumnen: skickar reported_at, och null när ansökan inte är markerad (så avmarkering skrivs)', async () => {
    const { db, upserts } = fakeClient({ hasColumn: true })
    const sync = createSupabaseSync(db, 'u1')
    await sync.upsertApplication(application)
    await sync.upsertApplication({ ...application, reportedAt: undefined, reportedChangedAt: undefined })
    expect(upserts).toHaveLength(2)
    expect(upserts[0].reported_at).toBe('2026-12-02')
    expect(upserts[0].reported_changed_at).toBe(1765000000000)
    expect(upserts[1].reported_at).toBeNull()
    expect(upserts[1].reported_changed_at).toBeNull()
  })

  it('utan kolumnen (PGRST204): försöker igen utan reported_at så ansökan ändå sparas', async () => {
    const { db, upserts } = fakeClient({ hasColumn: false })
    const sync = createSupabaseSync(db, 'u1')
    await expect(sync.upsertApplication(application)).resolves.toBeUndefined()
    expect(upserts).toHaveLength(2)
    expect('reported_at' in upserts[0]).toBe(true)
    expect('reported_at' in upserts[1]).toBe(false)
    expect('reported_changed_at' in upserts[1]).toBe(false)
    // Allt övrigt följer med oförändrat i det andra försöket.
    expect(upserts[1]).toMatchObject({
      id: 'a1',
      user_id: 'u1',
      job_title: 'Diskare',
      employer_name: 'Krog AB',
      applied_at: '2026-11-20',
      status: 'sent',
    })
  })

  it('minns att kolumnen saknas: nästa skrivning kostar ett anrop, inte två', async () => {
    const { db, upserts } = fakeClient({ hasColumn: false })
    const sync = createSupabaseSync(db, 'u1')
    await sync.upsertApplication(application)
    upserts.length = 0
    await sync.upsertApplication({ ...application, id: 'a2' })
    expect(upserts).toHaveLength(1)
    expect('reported_at' in upserts[0]).toBe(false)
  })

  it('andra fel (t.ex. RLS) försöker INTE igen och kastar som förut', async () => {
    const { db, upserts } = fakeClient({
      hasColumn: true,
      otherError: { code: '42501', message: 'new row violates row-level security policy' },
    })
    const sync = createSupabaseSync(db, 'u1')
    await expect(sync.upsertApplication(application)).rejects.toThrow(/row-level security/)
    expect(upserts).toHaveLength(1)
  })

  it('pull tål att kolumnen saknas: ingen markering, och reportedAtSupported=false', async () => {
    const { db, setRows } = fakeClient({ hasColumn: false })
    setRows([
      {
        id: 'a1',
        job_title: 'Diskare',
        employer_name: 'Krog AB',
        employment_type: 'deltid',
        applied_at: '2026-11-20',
        survey_answered: false,
        municipality: 'Malmö',
        channel: 'manual',
        job_url: null,
        status: 'sent',
        deleted_at: null,
      },
    ])
    const remote = await createSupabaseSync(db, 'u1').pull()
    expect(remote.applications).toHaveLength(1)
    expect(remote.applications[0].reportedAt).toBeUndefined()
    expect(remote.reportedAtSupported).toBe(false)
  })

  it('pull med kolumnen: datumet kommer med, null blir ingen markering', async () => {
    const { db, setRows } = fakeClient({ hasColumn: true })
    const base = {
      employer_name: 'Krog AB',
      employment_type: 'deltid',
      applied_at: '2026-11-20',
      survey_answered: false,
      municipality: 'Malmö',
      channel: 'manual',
      job_url: null,
      status: 'sent',
      deleted_at: null,
      job_title: 'Diskare',
    }
    setRows([
      { ...base, id: 'a1', reported_at: '2026-12-02', reported_changed_at: 1765000000000 },
      { ...base, id: 'a2', reported_at: null },
    ])
    const remote = await createSupabaseSync(db, 'u1').pull()
    expect(remote.applications.map((a) => a.reportedAt)).toEqual(['2026-12-02', undefined])
    expect(remote.applications.map((a) => a.reportedChangedAt)).toEqual([1765000000000, undefined])
    expect(remote.reportedAtSupported).toBe(true)
  })
})
