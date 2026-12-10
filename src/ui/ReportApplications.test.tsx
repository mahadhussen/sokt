// @vitest-environment jsdom
//
// Ansökningar och Rapport i den riktiga vyn: nyaste överst, filter med antal,
// markera som rapporterad (grönt kort + ord), Ångra, "markera alla i perioden"
// och "visa bara ej rapporterade" som styr tabell OCH kopiera/CSV.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApplicationsView } from './ApplicationsView'
import { ReportView } from './ReportView'
import { useSoktStore } from '../app/store'
import type { Application } from '../model/types'

function app(id: string, appliedAt: string, over: Partial<Application> = {}): Application {
  return {
    id,
    jobTitle: `Jobb ${id}`,
    employerName: `Arbetsgivare ${id}`,
    employmentType: 'heltid',
    appliedAt,
    surveyAnswered: false,
    municipality: 'Malmö',
    channel: 'manual',
    status: 'sent',
    ...over,
  }
}

// Hjälpare: titlarna i den ordning korten/raderna visas.
const cardTitles = () =>
  screen.getAllByRole('listitem').map((li) => li.querySelector('.app-card-title .copy-cell-value')?.textContent ?? '')

beforeEach(() => {
  // Fast "idag" så rapportperioden (föregående månad under 1–14) är känd:
  // 2026-12-10 ⇒ perioden är november 2026.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0))
  useSoktStore.setState({
    applications: [
      app('a', '2026-11-05'),
      app('b', '2026-11-20', { reportedAt: '2026-12-02' }),
      app('c', '2026-10-30'),
      app('d', '2026-11-20'), // samma datum som b, tillagd senare
    ],
    history: [],
    notice: null,
    lang: 'sv',
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Ansökningar', () => {
  it('nyaste datum överst; samma datum: senast tillagd (d) före tidigare (b)', () => {
    render(<ApplicationsView />)
    expect(cardTitles()).toEqual(['Jobb d', 'Jobb b', 'Jobb a', 'Jobb c'])
  })

  it('statusfilter med antal: Alla 4, Ej rapporterade 3, Rapporterade 1', async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)
    const status = screen.getByRole('group', { name: 'Visa' })
    expect(within(status).getByRole('button', { name: /^Alla\s*4$/ })).toBeDefined()
    expect(within(status).getByRole('button', { name: /Ej rapporterade\s*3/ })).toBeDefined()
    await user.click(within(status).getByRole('button', { name: /Rapporterade\s*1/ }))
    expect(cardTitles()).toEqual(['Jobb b'])
  })

  it('månadsfilter är en <select>: Alla månader + månader med ansökningar, nyaste först, med antal', async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)
    const select = screen.getByRole('combobox', { name: 'Månad' }) as HTMLSelectElement
    expect([...select.options].map((o) => o.textContent?.replace(/\s+/g, ' '))).toEqual([
      'Alla månader (4)',
      'november 2026 (3)',
      'oktober 2026 (1)',
    ])
    await user.selectOptions(select, '2026-10')
    expect(cardTitles()).toEqual(['Jobb c'])
    // Status räknas med oktober fasthållet: inga rapporterade i oktober.
    const status = screen.getByRole('group', { name: 'Visa' })
    expect(within(status).getByRole('button', { name: /Rapporterade\s*0/ })).toBeDefined()
    // Inga dubbla "Alla"-chips: bara statussegmentets "Alla".
    expect(screen.getAllByRole('button', { name: /^Alla\s*\d/ })).toHaveLength(1)
  })

  it('markera → grönt kort med ordet "Rapporterad till AF <datum>"; Ångra i kvittot tar tillbaka det', async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)
    await user.click(screen.getByRole('button', { name: 'Markera som rapporterad: Jobb d' }))
    const card = screen.getByText('Jobb d').closest('li') as HTMLElement
    expect(card.className).toContain('app-card-reported')
    expect(card.querySelector('.app-card-reported-note')?.textContent).toBe('✓ Rapporterad till AF 2026-12-10')
    // Datumet är isolerat vänster-till-höger så RTL inte vänder på det.
    expect(card.querySelector('.app-card-reported-note bdi')?.getAttribute('dir')).toBe('ltr')
    expect(useSoktStore.getState().applications.find((a) => a.id === 'd')?.reportedAt).toBe('2026-12-10')
    expect(useSoktStore.getState().notice).toEqual({ key: 'notice.reportedMarked', undoable: true })

    useSoktStore.getState().undo()
    expect(useSoktStore.getState().applications.find((a) => a.id === 'd')?.reportedAt).toBeUndefined()
  })

  it('"Rapporterad ✓ (ångra)" på en markerad ansökan tar bort markeringen', async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)
    await user.click(screen.getByRole('button', { name: /Rapporterad ✓ \(ångra\): Jobb b/ }))
    expect(useSoktStore.getState().applications.find((a) => a.id === 'b')?.reportedAt).toBeUndefined()
    expect(screen.getByText('Jobb b').closest('li')?.className).not.toContain('app-card-reported')
  })

  it('ett filter utan träff säger det och erbjuder "Visa alla"', async () => {
    const user = userEvent.setup()
    useSoktStore.setState({ applications: [app('a', '2026-11-05')] })
    render(<ApplicationsView />)
    await user.click(screen.getByRole('button', { name: /Rapporterade\s*0/ }))
    expect(screen.getByText('Inga ansökningar matchar filtret.')).toBeDefined()
    await user.click(screen.getByRole('button', { name: 'Visa alla' }))
    expect(cardTitles()).toEqual(['Jobb a'])
  })
})

describe('Rapport', () => {
  // Perioden är november 2026 (föregående månad under rapportfönstret).
  const titles = () =>
    within(screen.getByRole('table'))
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.querySelector('td .copy-cell-value')?.textContent ?? '')

  it('nyaste överst (d, b, a) — oktober-ansökan ligger utanför perioden', () => {
    render(<ReportView />)
    expect(titles()).toEqual(['Jobb d', 'Jobb b', 'Jobb a'])
  })

  it('"Markera alla N i perioden" räknar bara de ej rapporterade (2), markerar dem, och går att ångra i ett steg', async () => {
    const user = userEvent.setup()
    render(<ReportView />)
    await user.click(screen.getByRole('button', { name: 'Markera alla 2 i perioden som rapporterade' }))
    const apps = useSoktStore.getState().applications
    expect(apps.find((a) => a.id === 'a')?.reportedAt).toBe('2026-12-10')
    expect(apps.find((a) => a.id === 'd')?.reportedAt).toBe('2026-12-10')
    // Redan rapporterad (b) behåller sitt ursprungliga datum; oktober (c) rörs inte.
    expect(apps.find((a) => a.id === 'b')?.reportedAt).toBe('2026-12-02')
    expect(apps.find((a) => a.id === 'c')?.reportedAt).toBeUndefined()
    // Knappen försvinner när inget återstår.
    expect(screen.queryByRole('button', { name: /Markera alla/ })).toBeNull()

    useSoktStore.getState().undo()
    const after = useSoktStore.getState().applications
    expect(after.find((a) => a.id === 'a')?.reportedAt).toBeUndefined()
    expect(after.find((a) => a.id === 'b')?.reportedAt).toBe('2026-12-02')
  })

  it('standard visar alla; "Visa bara ej rapporterade" döljer b, säger det, och styr kopiera/CSV', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<ReportView />)
    expect(titles()).toHaveLength(3)
    expect(screen.queryByText(/redan rapporterad/)).toBeNull()

    await user.click(screen.getByRole('checkbox', { name: 'Visa bara ej rapporterade' }))
    expect(titles()).toEqual(['Jobb d', 'Jobb a'])
    expect(screen.getByText('1 redan rapporterad är dold.')).toBeDefined()

    await user.click(screen.getByRole('button', { name: 'Kopiera som text' }))
    const copied = (writeText.mock.calls as unknown as string[][])[0][0]
    expect(copied).toContain('Jobb d')
    expect(copied).toContain('Jobb a')
    expect(copied).not.toContain('Jobb b')
    // Delmängden säger det själv: filen kan inte förväxlas med hela rapporten.
    expect(copied.startsWith('Endast ej rapporterade ansökningar — 1 redan rapporterade utelämnade')).toBe(true)
    // Samma ordning som tabellen: d före a.
    expect(copied.indexOf('Jobb d')).toBeLessThan(copied.indexOf('Jobb a'))
  })

  it('markera-knappen är i FÖRSTA kolumnen (nåbar utan sidscroll på smal skärm) och 44px-klassad', async () => {
    const user = userEvent.setup()
    render(<ReportView />)
    const row = screen.getByText('Jobb d').closest('tr') as HTMLElement
    const cells = row.querySelectorAll('td')
    expect(cells[0].classList.contains('mark-col')).toBe(true)
    await user.click(within(cells[0] as HTMLElement).getByRole('button', { name: 'Markera som rapporterad: Jobb d' }))
    expect(useSoktStore.getState().applications.find((a) => a.id === 'd')?.reportedAt).toBe('2026-12-10')
    expect(typeof useSoktStore.getState().applications.find((a) => a.id === 'd')?.reportedChangedAt).toBe('number')
  })

  it('markerad rad är grön och bär ordet; knappen på raden ångrar', async () => {
    const user = userEvent.setup()
    render(<ReportView />)
    const row = screen.getByText('Jobb b').closest('tr') as HTMLElement
    expect(row.className).toContain('row-reported')
    expect(row.querySelector('.reported-note')?.textContent).toBe('✓ Rapporterad till AF 2026-12-02')
    await user.click(within(row).getByRole('button', { name: /Rapporterad ✓ \(ångra\)/ }))
    expect(useSoktStore.getState().applications.find((a) => a.id === 'b')?.reportedAt).toBeUndefined()
  })

  it('när ALLA i perioden är rapporterade och filtret är på: säger det, ingen tom tabell utan förklaring', async () => {
    const user = userEvent.setup()
    useSoktStore.setState({
      applications: [app('a', '2026-11-05', { reportedAt: '2026-12-01' })],
    })
    render(<ReportView />)
    await user.click(screen.getByRole('checkbox', { name: 'Visa bara ej rapporterade' }))
    expect(screen.getByText(/redan rapporterade — inget att visa/)).toBeDefined()
    expect(screen.getByText('1 redan rapporterad är dold.')).toBeDefined()
  })
})
