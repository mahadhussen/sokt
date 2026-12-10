import { describe, expect, it } from 'vitest'
import { buildJobLinksUrl } from './joblinks'

describe('buildJobLinksUrl', () => {
  it('flera orter ⇒ upprepade municipality/region (JobAd Links, ELLER mätt 2026-12-10: 30+8=38)', () => {
    const url = new URL(
      buildJobLinksUrl({ q: 'lokalvårdare', municipalityId: 'PVZL_BQT_XtL,zdoY_6u5_Krt,wjee_qH2_yb6' }),
    )
    expect(url.searchParams.getAll('municipality')).toEqual(['PVZL_BQT_XtL'])
    expect(url.searchParams.getAll('region').sort()).toEqual(['wjee_qH2_yb6', 'zdoY_6u5_Krt'])
  })

  it('ett enda gammalt kommun-id är oförändrat', () => {
    const url = new URL(buildJobLinksUrl({ municipalityId: 'PVZL_BQT_XtL' }))
    expect(url.searchParams.get('municipality')).toBe('PVZL_BQT_XtL')
    expect(url.searchParams.has('region')).toBe(false)
  })
})
