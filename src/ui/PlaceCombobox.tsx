import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, Ref } from 'react'
import {
  addPlace,
  matchPlaces,
  parsePlaceIds,
  removePlace,
  resolvePlace,
  selectedPlaces,
} from '../jobs/places'
import { useT } from '../i18n/useT'

// Skrivbar ortsökning med FLERVAL: texten filtrerar listan över län och
// kommuner, ett tryck gör valet till ett chip med kryss, fältet töms och fler
// kan läggas till. Värdet som lämnar komponenten är ALLTID en kanonisk,
// kommaseparerad sträng av id:n ur taxonomin (jobs/places.ts) eller '' (= alla
// orter) — ett enda id är exakt det gamla enkelvalsformatet. Fritext når
// aldrig API:t (M0-beslutet "Ort som kontroll, inte fritext").
//
// ARIA-valet är det hårt vunna: fullt combobox-mönster (role=combobox +
// aria-activedescendant mot en listbox) så att fokus ligger kvar i inputen och
// telefonens tangentbord inte fälls ihop när man pilar/tittar i listan.
// Raderna är role=option (inte <button>): de ska inte kunna ta fokus, bara
// tryckas. Val sker på onMouseDown med preventDefault så att inputens blur
// aldrig hinner stänga listan före trycket (klassisk Safari-bugg med
// click-baserade comboboxar).
//
// Skillnad mot enkelvalet: efter ett val BLURAS inte fältet — man vill lägga
// till fler orter utan att tangentbordet fälls ihop efter varje val. Listan
// stängs och fältet töms; nästa tecken öppnar den igen.
interface Props {
  value: string
  onChange: (value: string) => void
  /** Imperativt handtag så formulärets submit-väg kan köra finalize FÖRE
      sökningen (React 19: ref som vanlig prop). */
  ref?: Ref<PlaceComboboxHandle>
}

export interface PlaceComboboxHandle {
  /** Löser fältets text (om entydig) till ett chip, tömmer otydlig text och
      returnerar det värde sökningen SKA använda — synkront, så att submit
      aldrig behöver vänta på en state-uppdatering eller en blur. */
  finalize: () => string
}

export function PlaceCombobox({ value, onChange, ref }: Props) {
  const { t } = useT()
  const listId = useId()
  const chips = selectedPlaces(value)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)

  // Ett yttre byte av värdet (tagg trycks, senaste sökningen återställs)
  // ersätter valen; halvskriven text hör inte längre ihop med dem.
  const lastValue = useRef(value)
  useEffect(() => {
    if (lastValue.current === value) return
    lastValue.current = value
    setText('')
    setOpen(false)
  }, [value])

  const matches = open ? matchPlaces(text, parsePlaceIds(value)) : []
  const expanded = open && text.trim().length > 0
  // Listboxen finns i DOM bara när det finns träffar — aria-expanded och
  // aria-controls får bara peka på den då. "Ingen ort matchar"-läget är en
  // role=status-region UTAN listbox-id: en combobox som pekar på ett id som
  // inte är en listbox är ett ARIA-kontraktsbrott.
  const listOpen = expanded && matches.length > 0
  const activeId = listOpen && matches[active] ? `${listId}-${matches[active].id}` : undefined

  function commit(next: string) {
    lastValue.current = next
    if (next !== value) onChange(next)
  }

  function choose(id: string) {
    commit(addPlace(value, id))
    setText('')
    setActive(0)
    setOpen(false)
  }

  function remove(id: string) {
    commit(removePlace(value, id))
  }

  function clear() {
    commit('')
    setText('')
    setOpen(false)
  }

  // Fältet lämnas eller formuläret skickas: entydig text väljer sig själv
  // ("malmo" ⇒ chip Malmö, även utan att röra listan). Otydlig rest
  // ("göteborj") töms hellre än står kvar och ser ut att ha filtrerat.
  // Returnerar värdet synkront så submit-vägen kan använda det direkt —
  // uppmätt hål innan: felstavning+Enter och Escape+Enter nådde submit UTAN
  // finalize (blur fyrar aldrig vid Enter).
  function finalize(): string {
    setOpen(false)
    const resolved = text.trim() ? resolvePlace(text) : null
    setText('')
    if (resolved) {
      const next = addPlace(value, resolved.id)
      commit(next)
      return next
    }
    return value
  }

  useImperativeHandle(ref, () => ({ finalize }))

  function onBlur(event: FocusEvent) {
    if (rootRef.current?.contains(event.relatedTarget as Node)) return
    finalize()
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActive(0)
        return
      }
      if (matches.length === 0) return
      setActive((i) =>
        event.key === 'ArrowDown' ? Math.min(i + 1, matches.length - 1) : Math.max(i - 1, 0),
      )
      return
    }
    if (event.key === 'Enter' && listOpen && matches[active]) {
      // Väljer träffen i stället för att skicka formuläret. Alla andra
      // Enter-fall (felstavning utan träff, stängd lista efter Escape, tomt
      // fält) går vidare till formulärets submit, som kör finalize() före
      // sökningen.
      event.preventDefault()
      choose(matches[active].id)
      return
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    }
  }

  const hasValue = text.length > 0 || chips.length > 0

  return (
    <div
      className={chips.length > 0 ? 'ort-combobox ort-has-chips' : 'ort-combobox'}
      ref={rootRef}
      onBlur={onBlur}
    >
      {chips.length > 0 && (
        <ul className="ort-chips" aria-label={t('search.ortChosenLabel')}>
          {chips.map((p) => (
            <li key={p.id} className="ort-chip">
              <span className="ort-chip-name">{p.name}</span>
              <button
                type="button"
                className="ort-chip-x"
                aria-label={t('search.ortRemoveAria', { name: p.name })}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => remove(p.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="ort-field">
        <input
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          role="combobox"
          aria-expanded={listOpen}
          aria-controls={listOpen ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-label={t('search.ortLabel')}
          className="ort-input"
          placeholder={chips.length > 0 ? t('search.ortPlaceholderMore') : t('search.ortPlaceholder')}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={(e) => e.target.select()}
          onKeyDown={onKeyDown}
        />
        {hasValue && (
          <button
            type="button"
            className="ort-clear"
            aria-label={t('search.ortClearAria')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
          >
            ×
          </button>
        )}
      </div>
      {listOpen && (
        <ul className="ort-list" role="listbox" id={listId} aria-label={t('search.ortLabel')}>
          {matches.map((m, i) => (
            <li
              key={m.id}
              id={`${listId}-${m.id}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'ort-option ort-option-active' : 'ort-option'}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(m.id)
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{m.name}</span>
              {m.kind === 'region' && (
                // Ordet, inte bara färgen: länet ska gå att skilja från en
                // kommun även utan färgseende.
                <span className="ort-badge">{t('search.ortRegionBadge')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {expanded && matches.length === 0 && (
        // Ingen listbox i tomläget — statusen bär medvetet INTE listbox-id:t
        // (aria-controls från inputen pekar då på ingenting, vilket är rätt:
        // det finns ingen popup att kontrollera).
        <div className="ort-list ort-empty" role="status">
          {t('search.ortNoMatch')}
        </div>
      )}
    </div>
  )
}
