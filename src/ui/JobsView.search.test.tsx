// @vitest-environment jsdom
//
// Låser finalize-före-submit i den RIKTIGA submit-vägen (JobsView-formuläret
// + MunicipalityCombobox), mätt mot fetch-parametern — inte mot komponentens
// interna state. Uppmätt hål före fixen: felstavning ("göteborj") + Enter,
// eller Escape + Enter, lät formuläret skicka medan fältet fortfarande visade
// text som inte filtrerade — sökningen körde ALLA orter (ingen
// municipality-parameter) bakom en ort i fältet. Fältet får ALDRIG visa en
// ort som inte filtrerar.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { JobsView } from './JobsView'
import { resolveMunicipality } from '../jobs/municipalitySearch'
import { useSoktStore } from '../app/store'

// Fångar varje fetch-URL och svarar med tomma träffar — testet mäter exakt
// vilka parametrar som lämnade appen, som Heisenberg mäter i nätverksloggen.
function stubFetch(): string[] {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input))
      return {
        ok: true,
        json: async () => ({ total: { value: 0 }, hits: [] }),
      } as unknown as Response
    }),
  )
  return calls
}

function jobSearchUrl(calls: string[]): URL {
  const hit = calls.find((u) => u.includes('jobsearch.api.jobtechdev.se'))
  expect(hit, 'ingen JobSearch-fetch skickades').toBeDefined()
  return new URL(hit as string)
}

async function searchSettled() {
  // Sök-knappen blir klickbar igen när runSearch är färdig — väntar in den
  // så inga state-uppdateringar landar utanför testet.
  await waitFor(() => {
    const button = screen.getByRole('button', { name: 'Sök jobb' })
    expect((button as HTMLButtonElement).disabled).toBe(false)
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  useSoktStore.setState({ savedSearches: [] })
})

describe('finalize före submit (ortfältet får aldrig visa en ort som inte filtrerar)', () => {
  it('felstavning + Enter: ingen municipality-parameter skickas och fältet töms FÖRE sökningen', async () => {
    const calls = stubFetch()
    render(<JobsView />)
    const user = userEvent.setup()
    const ort = screen.getByRole('combobox', { name: 'Ort' }) as HTMLInputElement

    await user.type(ort, 'göteborj')
    // "Ingen ort matchar" visas — Enter ska nu INTE kunna skicka en sökning
    // mot alla orter bakom den kvarstående felstavningen.
    await user.keyboard('{Enter}')

    const url = jobSearchUrl(calls)
    expect(url.searchParams.has('municipality')).toBe(false)
    // Fältet är tömt — det visar inte "göteborj" medan alla orter söks.
    expect(ort.value).toBe('')
    await searchSettled()
  })

  it('Escape + Enter med entydig text: texten löses till ett chip och fetch-parametern bär kommun-id:t', async () => {
    const calls = stubFetch()
    render(<JobsView />)
    const user = userEvent.setup()
    const ort = screen.getByRole('combobox', { name: 'Ort' }) as HTMLInputElement

    await user.type(ort, 'malmo')
    // Escape stänger listan — Enter går då rakt till formulärets submit.
    await user.keyboard('{Escape}')
    await user.keyboard('{Enter}')

    const malmo = resolveMunicipality('malmo')
    expect(malmo).not.toBeNull()
    const url = jobSearchUrl(calls)
    expect(url.searchParams.get('municipality')).toBe(malmo?.id)
    // Orten är nu ett chip (flerval) och fältet är tomt — råtexten står inte
    // kvar som om den vore ett val. Chipet visar den lösta orten.
    expect(ort.value).toBe('')
    expect(screen.getByRole('button', { name: `Ta bort ort: ${malmo?.name}` })).toBeDefined()
    await searchSettled()
  })
})

describe('flerval: län och kommuner som chips', () => {
  it('"väst" ger Västra Götalands län (märkt som län) → chip; sedan Göteborg → chip; sökningen bär region OCH municipality', async () => {
    const calls = stubFetch()
    render(<JobsView />)
    const user = userEvent.setup()
    const ort = screen.getByRole('combobox', { name: 'Ort' }) as HTMLInputElement

    await user.type(ort, 'väst')
    const vg = await screen.findByRole('option', { name: /Västra Götalands län/ })
    // Länet är märkt med ord i raden (inte dubbelt "län", utan "hela länet").
    expect(vg.querySelector('.ort-badge')?.textContent).toBe('hela länet')
    await user.click(vg)
    expect(screen.getByRole('button', { name: 'Ta bort ort: Västra Götalands län' })).toBeDefined()
    // Fältet töms och är kvar i fokus för nästa val.
    expect(ort.value).toBe('')

    await user.type(ort, 'göteb')
    await user.click(await screen.findByRole('option', { name: /Göteborg/ }))
    expect(screen.getByRole('button', { name: 'Ta bort ort: Göteborg' })).toBeDefined()

    await user.keyboard('{Enter}')
    const url = jobSearchUrl(calls)
    expect(url.searchParams.getAll('region')).toEqual(['zdoY_6u5_Krt'])
    expect(url.searchParams.getAll('municipality')).toEqual(['PVZL_BQT_XtL'])
    await searchSettled()
  })

  it('ett valt chip kan tas bort med sitt kryss, och redan valda orter erbjuds inte igen', async () => {
    const calls = stubFetch()
    render(<JobsView />)
    const user = userEvent.setup()
    const ort = screen.getByRole('combobox', { name: 'Ort' }) as HTMLInputElement

    await user.type(ort, 'göteborg')
    await user.click(await screen.findByRole('option', { name: /Göteborg/ }))
    await user.type(ort, 'göteborg')
    expect(screen.queryByRole('option', { name: /Göteborg/ })).toBeNull()
    await user.clear(ort)

    await user.click(screen.getByRole('button', { name: 'Ta bort ort: Göteborg' }))
    expect(screen.queryByRole('button', { name: 'Ta bort ort: Göteborg' })).toBeNull()
    await user.type(ort, '{Enter}')
    expect(jobSearchUrl(calls).searchParams.has('municipality')).toBe(false)
    await searchSettled()
  })

  it('en gammal sparad tagg med ett enda kommun-id fungerar som förut: ett chip och exakt en municipality', async () => {
    const calls = stubFetch()
    useSoktStore.setState({
      savedSearches: [
        {
          id: 't1',
          name: 'lokalvårdare · Göteborg',
          q: 'lokalvårdare',
          municipalityId: 'PVZL_BQT_XtL',
          worktimeExtentId: '',
        },
      ],
    })
    render(<JobsView />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'lokalvårdare · Göteborg' }))
    const url = jobSearchUrl(calls)
    expect(url.searchParams.getAll('municipality')).toEqual(['PVZL_BQT_XtL'])
    expect(url.searchParams.has('region')).toBe(false)
    expect(screen.getByRole('button', { name: 'Ta bort ort: Göteborg' })).toBeDefined()
    await searchSettled()
  })

  it('en sparad tagg med ett okänt id skickar inget okänt till API:t och visar inget tomt chip', async () => {
    const calls = stubFetch()
    useSoktStore.setState({
      savedSearches: [
        { id: 't2', name: 'diskare', q: 'diskare', municipalityId: 'okand_id', worktimeExtentId: '' },
      ],
    })
    render(<JobsView />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'diskare' }))
    const url = jobSearchUrl(calls)
    expect(url.searchParams.has('municipality')).toBe(false)
    expect(url.searchParams.has('region')).toBe(false)
    expect(screen.queryByRole('button', { name: /Ta bort ort/ })).toBeNull()
    await searchSettled()
  })

  it('"västra region" + Enter utan att välja ur listan ⇒ chipet Västra Götalands län och region-parametern', async () => {
    const calls = stubFetch()
    render(<JobsView />)
    const user = userEvent.setup()
    const ort = screen.getByRole('combobox', { name: 'Ort' }) as HTMLInputElement
    await user.type(ort, 'västra region')
    await user.keyboard('{Escape}')
    await user.keyboard('{Enter}')
    expect(jobSearchUrl(calls).searchParams.getAll('region')).toEqual(['zdoY_6u5_Krt'])
    expect(screen.getByRole('button', { name: 'Ta bort ort: Västra Götalands län' })).toBeDefined()
    await searchSettled()
  })
})
