## 2026-12-10 — Flerval av län/orter, senaste överst + filter, markera som rapporterad (BOB, OCOMMITTAT)

**NEEDS-DECISION (Mahad):** migrationen `supabase/migrations/20261210120000_rapporterad.sql`
(`alter table applications add column if not exists reported_at date;`) är SKRIVEN MEN INTE KÖRD.
Tills den körts i produktion sparas ansökningar utan kolumnen (PGRST204 fångas, nytt försök utan
`reported_at`) och markeringen "rapporterad" finns bara på enheten där den gjordes (plus den
backup/export). Inget går sönder utan migrationen. Kör via db-migrate-skillen när du vill.

### Byggt
1. **Flerval av län och kommuner (Jobb).** Nya `src/jobs/regions.ts` (21 län, genererad, ändra inte
   för hand) och `src/jobs/places.ts` (ren: parse/encode/normalisera, matchPlaces med län först,
   resolvePlace med länets kortnamn "halland", `applyPlaceParams`). `MunicipalityCombobox` →
   `PlaceCombobox`: chips med kryss, fältet töms, fokus ligger kvar, län märkta med ordet "län".
   finalize() före submit, onMouseDown+preventDefault, aria-activedescendant, 44px, ort-listans
   max-height-formel: alla kvar. `buildSearchUrl` (live + arkiv) och JobAd Links: kommuner ⇒ upprepade
   `municipality`, län ⇒ upprepade `region`; arkivet får KODER.
2. **Senaste överst + filter.** EN sorteringsregel `sortNewestFirst` (`src/report/applicationList.ts`):
   nyaste `appliedAt` överst, vid samma datum den senast tillagda (högre index; addApplicationCommand
   lägger sist). Används av Ansökningar och av `activityReport` (alltså även text/CSV/PDF). Ansökningar
   fick status-chips (Alla / Inte rapporterade / Rapporterade) och månad-chips (bara månader med
   ansökningar, nyaste först), antal på varje chip (= vad man får om man trycker, med andra filtret
   fasthållet).
3. **Markera som rapporterad.** `Application.reportedAt?: string` (lokalt ISO-datum via `todayIso`),
   `setReportedCommand` (en rad eller många, Ångra tar tillbaka exakt det), grönt kort/rad med
   ordet "Rapporterad till AF <datum>" (datumet bidi-isolerat så arabiska inte vänder det), knapp
   "Markera som rapporterad" / "Rapporterad ✓ (ångra)" i Ansökningar OCH per rad i Rapport.
   Rapport: "Markera alla N i perioden som rapporterade" + kryss "Visa bara ej rapporterade" (standard
   AV, "N redan rapporterade är dolda" säger vad som döljs) som styr tabell, kopiera, CSV och PDF.
   SCHEMA_VERSION orörd (1), valfritt fält, gamla poster = ej rapporterade.
4. **Molnsynk.** `reported_at` i toRow/toApplication. Saknas kolumnen: PGRST204 ⇒ retry utan den,
   utfallet minns på modulnivå (nästa skrivning kostar ett anrop). Annat fel (RLS m.fl.) retryas INTE.
   Pull tål saknad kolumn (undefined ⇒ ingen markering, `reportedAtSupported=false`).

### Beslut (och alternativ jag förkastade)
- **Format för flera orter:** kommaseparerad, id-sorterad sträng i SAMMA fält `municipalityId`
  (förslaget). Ett enda id är byte för byte det gamla ⇒ gamla taggar och "senaste sökningen" fungerar
  utan migrering. Alternativ: nytt fält `placeIds: string[]` — förkastat, hade krävt migrering av
  taggar, cache, backup och synk. Kommun- och läns-id:n är disjunkta och saknar komma (testlåst).
- **Okänt id** ~~passerar som kommun live~~ — ersatt i rond 1: filtreras bort överallt via `sanitizePlaces` (se nedan).
- **Gotland:** kommunen och länet heter nästan lika; exakt namn "gotland" ⇒ kommunen, "gotlands län"
  ⇒ länet. Kortnamnsalias för län ("halland", "skane") gäller bara när inget fullständigt namn matchar.
- **Fokus kvar efter val** (gamla combobox blurrade för att fälla tangentbordet): flerval vill lägga
  till fler utan att tangentbordet försvinner efter varje val.
- **Backspace i tomt fält tar INTE bort senaste chipet** (vanligt mönster, men en oavsiktlig radering
  för målgruppen); kryss på varje chip + rensa-kryss räcker.
- **`ReportRow` fick `id` och `reportedAt`** (behövs för markera per rad). De är bokföring, inte AF-
  fält, och finns aldrig i text/CSV/PDF. ARCHITECTURE.md-modellen fick motsvarande valfria rad.
- **Ordningsändringen i `activityReport` (stigande ⇒ fallande) är avsiktlig.** Testet som låste
  stigande ordning uppdaterat med motivering (stärkt: nu även samma-dag-regeln). Två fixturer (ReportRow
  i applicationStats/reportPdf-testen) fick `id`; buildManualApplication-testets facit fick `id`.
- **mergeRemote / markeringen (OMGJORD efter Heisenberg D2):** den första klibbiga (union) regeln
  förkastades: avmarkerad på A + markerad kvar på B återinförde markeringen och en felaktigt grön
  ansökan döljs av "visa bara ej rapporterade" ⇒ underrapportering mot AF. Nu vinner SENASTE ÄNDRINGEN:
  `Application.reportedChangedAt` (epoch ms) stämplas vid markering, avmarkering OCH Ångra (Ångra är en ny
  ändring med ny, strikt senare stämpel). `src/model/reportMark.ts` (`withNewerMark`, `markIsNewer`) delas
  av mergeRemote och mergeBackup. Lika/ingen stämpel ⇒ lokal kopia består. Övriga fält skrivs aldrig över.
  En lokal nyare ändring (t.ex. A:s avmarkering som inte hann upp) skickas upp vid nästa synk och
  återinförs aldrig. Migrationen har kolumn `reported_changed_at bigint` (filen ändrad, fortfarande
  inte körd); PGRST204-fallbacken sparar utan BÅDA kolumnerna.
- **"Filterberget"-punkten i Bygg INTE-listan** (län) gäller här en uttrycklig beställning från Mahad;
  byggt som ett flerval i det befintliga ortfältet, ingen ny filterrad.

### Heisenberg-rond 1 (alla fyra blockerare + småsaker rättade)
- **D1:** markera per rad ligger nu i FÖRSTA kolumnen (44×44 kryssruta-knapp, aria-label med titel,
  fylld ✓ + grön rad + "Rapporterad till AF <datum>" under titeln). Mätt vid 375 px: x=17–61.
- **D3:** filtrerad export säger det: text och CSV får först raden "Endast ej rapporterade
  ansökningar — N redan rapporterade utelämnade", PDF samma rad (röd) och "Antal ansökningar i denna
  fil", filnamn `-ej-rapporterade`. Ofiltrerad export byte-för-byte som förut (testlås). Gäller bara när
  något faktiskt utelämnats.
- **D4:** Ansökningsfilter = segment (Visa: Alla/Inte rapporterade/Rapporterade, med antal) + <select>
  Månad (Alla månader + månader med ansökningar, nyaste först, antal). Mätt: 19 ansökningar/14
  månader = 161 px (var 512), en "Alla" bara.
- **Småsaker:** chips alfabetiska = taggnamn (searchKey fortsatt ordningsoberoende); märket för län
  heter "hela länet" (inte dubbelt "län"); "region"/"regionen" viks bort ("västra region" ⇒ Västra
  Götalands län överst, "skåneregionen", bara "region" ⇒ länen); okända id:n filtreras bort live,
  arkiv, chips, taggnamn och vid inläsning av tagg/senaste sökning (`sanitizePlaces`); datumet i
  "Rapporterad till AF" har nowrap.
- **Taggar vid stegvis ortval:** orört. Varje ändrat ortval är en ny sökning och därmed en ny
  identitet (rätt per searchKey); att slå ihop dem skulle kräva att taggidentiteten rördes. Taken på 10
  taggar (LRU) begränsar skadan.

### Heisenberg-rond 2
- **D5:** varje stämpel är nu `max(väggklockan, ansökans AKTUELLA stämpel + 1)`, både i apply och
  invert (läses ur nuvarande state vid körning, inte när kommandot skapades). En ändring gjord på en
  enhet slår därför alltid varje stämpel enheten redan sett: Ångra efter synk med nyare fjärrstämpel,
  avmarkering på enhet med efterslående klocka och mark/unmark/mark samma millisekund är testade.
  **Kvarvarande gräns:** har en enhet aldrig sett den andras nyare ändring avgör väggklockorna; det kan
  bara stängas helt med en servertidsstämpel.
- `searchKey` saneras nu med `sanitizePlaces` (okända id:n bort), så samma beteende = samma tagg. En
  sparad tagg som bara hade okända id:n blir därmed "hela Sverige" (samma nyckel som ingen ort) —
  accepterat. savedSearch-testernas påhittade id:n (m1, a1 …) byttes mot riktiga id:n eftersom de nu
  skulle saneras bort; ingen assertion försvagad.
- Region-alias gäller även vid finalize/blur/Enter: "västra region" ⇒ chipet Västra Götalands län
  (entydigt prefix); tvetydigt ("väst region") ⇒ ingen gissning, fältet töms.
- Segmentet är enradigt: "Ej rapporterade" / "غير مُبلَّغة" / "Aan la sheegin", etikett och antal på en
  rad. Mätt vid 375 px i sv, ar, so: alla 44 px höga, 114–121 px breda.

### Fel jag hittade i mitt eget bygge (mätt i webbläsare, rättat)
- Chipets kryss blev 107px brett på mobil (`.search-form button {flex:1 1 100%}` gäller även mina
  knappar) och pressade "Västra Götalands län" till tre rader. Nu 44×44.
- Ansökningsfiltrets rader staplades en chip per rad: klassnamnet `.filter-group` fanns redan i
  Jobb-fliken med `flex-direction: column`. Bytt till `.app-filter-row`.
- Kryssrutan "Visa bara ej rapporterade" hamnade fristående från sin text (global `label`-regel);
  använder nu `label.checkbox`.
- Kopieringsrutorna i grönt kort var vita (specificitet); nu transparenta.
- Datumet i "Rapporterad till AF 2026-12-10" visades som 10-12-2026 i arabiska (UAX#9). Isolerat
  med `<bdi dir="ltr">` i ny `ReportedNote`.

### Verifierat
- Grindar: typecheck, oxlint, build, vitest: 354 tester gröna (före: 258).
- Live-API (2026-12-10): arkivet klarar upprepade `municipality`-koder (1480+1481 ⇒ 5972) och
  `region=14&region=13` (11695), samt region+municipality blandat; JobAd Links likaså.
- Webbläsare, 375 px: "väst" ⇒ Västerbottens/Västernorrlands/Västmanlands/Västra Götalands län
  (märkta "län") före Västervik/Västerås; chip Västra Götalands län + Göteborg ⇒ fetch
  `municipality=PVZL_BQT_XtL&region=zdoY_6u5_Krt` (292 träffar för personlig assistent), tagg
  "personlig assistent · Göteborg, Västra Götalands län". Gammal tagg "lokalvårdare · Göteborg"
  ⇒ ett chip, exakt `municipality=PVZL_BQT_XtL`, 41 träffar. Arabiska/RTL: chips och rensa-kryss
  speglade, "halland" ⇒ "Hallands län" med märket "مقاطعة". Ansökningar: nyaste överst, filter med
  rätta antal, markera ⇒ grönt kort + Ångra via kvittot (localStorage kontrollerad), Rapport:
  markera alla, filter döljer och säger hur många. Kontrast på #d1fae5 mätt: brödtext 14,5:1,
  statusrad/knapp 6,8:1, Ta bort 5,7:1.
- INTE verifierat: molnsynk mot riktig Supabase (bara fejkad klient), iPhone/Safari, migrationen.

## NEEDS-DECISION (öppna — kräver backend/Supabase/BankID)
Hela produkten kör lokalt utan backend. Följande återstående punkter kan inte byggas ärligt på den lokala stacken och väntar på ett backend-/Supabase-beslut. Alla har en ren söm i koden (StoragePort, letterProvider, freshness-cache) så de aktiveras utan omskrivning:
- **Äkta JobStream-mirror.** M9 ger en lokal freshness-cache (senaste sökningen sparas + "senast hämtad", återställs offline). En riktig mirror konsumerar JobStreams ändringsström till en databas server-side — kräver backend + lagring + schemalagd körning.
- **Multi-user coach-/providervy.** M6 ger deltagarens egen översikt att gå igenom med coachen. Att en coach loggar in och ser flera deltagares data kräver auth + roller + RLS (Supabase).
- **Bevakningar/alerts med push.** M7 ger "nya sedan sist" när användaren själv kör sökningen. Push/e-post kräver bakgrundskörning server-side.
- **BankID.** Kräver certifierad backend-integration; kan inte göras klientlokalt.
- **AI-brev utan egen nyckel.** M8 kör deterministiskt som default + äkta AI via användarens egen Anthropic-nyckel. En delad nyckel kräver backend-proxy (annars exponeras nyckeln).
- **Kryptering i vila på appnivå.** Lokalt skyddas data av OS/webbläsare; äkta app-kryptering kräver en backend-nyckel.

## 2026-12-10 — Deployad till produktion
`b9f0e11` deployad (`vercel --prod`), sokt-delta.vercel.app laddar nya ortfältet ("Alla orter — skriv ort eller län") utan konsolfel. Migrationen `20261210120000_rapporterad.sql` körd av Mahad samma dag; kolumnerna verifierade via PostgREST (200 på båda, 400 på kontrollkolumn).

## 2026-09-08 — Heisenberg NOT CLEAN på comboboxen åtgärdad (finalize före submit)

### Fixat (alla fyra villkoren)
1. **(Blockerande) Finalize före submit.** Uppmätt hål: Enter fångades
   bara när listan var öppen MED valbar träff — felstavning ("göteborj")
   + Enter, eller Escape + Enter, lät formuläret skicka medan fältet
   fortfarande visade text som inte filtrerade: sökningen körde ALLA
   orter (ingen municipality-parameter) bakom en ort i fältet. Fix i
   submit-vägen: `MunicipalityCombobox` exponerar ett imperativt
   `finalize(): string` (React 19 ref-prop + useImperativeHandle) och
   `JobsView.search()` kör det FÖRE `runSearch` — returvärdet används
   direkt i anropet, så submit aldrig racear en state-uppdatering eller
   väntar på en blur (Enter blurar aldrig; dold-panel-artefakten utan
   focusout är också irrelevant nu). Entydig text löses (malmo ⇒
   Malmö-id), otydlig töms före sökningen.
   **Före** (nya testerna körda mot ofixad kod, 2/2 röda): felstavning
   +Enter ⇒ municipality saknas MEN fältet står kvar på "göteborj";
   Escape+Enter "malmo" ⇒ municipality **null** i stället för
   `oYPt_yRA_Smm`. **Efter** (live mot dev-servern, fetch-instrumenterad):
   felstavning+Enter ⇒ `?q=lokalvårdare&limit=25` (ingen municipality)
   och fältet tömt FÖRE sökningen; Escape+Enter "malmo" ⇒
   `municipality=oYPt_yRA_Smm` och fältet visar "Malmö".
   **Testlås**: `src/ui/JobsView.search.test.tsx` (jsdom +
   testing-library, nya devdeps) renderar RIKTIGA JobsView-formuläret
   och mäter fetch-parametern i båda scenarierna — bevisat rött mot
   ofixad kod, grönt efter.
2. **`.ort-list`-formeln glömde ramen** (border-box): max-height
   `8*44+8=360` < innehåll 360+2px ram ⇒ clientHeight 358 <
   scrollHeight 360, intern 2px-scroll vid exakt 8 träffar. Ny formel
   `calc(8 * var(--tap) + 2 * 4px + 2 * 1px)`. **Efter, uppmätt**: 8
   rader ⇒ clientHeight 360 = scrollHeight 360, max-height 362px,
   ingen intern scroll.
3. **Tomlägets ARIA-kontraktsbrott**: "Ingen ort matchar"-diven
   (role=status) bar listbox-id:t och pekades av aria-controls. Nu:
   listboxen finns i DOM bara vid träffar (`listOpen`), aria-expanded
   och aria-controls sätts bara då, statusdiven har inget id.
   **Uppmätt i tomläget**: aria-controls null, aria-expanded "false",
   0 listboxar i DOM, status role=status utan id.
4. **Dokumentationsrättelse, mätt mot verkligheten**: omfattnings-
   selecten har **3 alternativ** — All omfattning, Heltid, Deltid
   (uppmätt live: `select.options.length === 3`; källa
   `WORKTIME_EXTENTS` = 2 poster + "alla"-raden). Heisenbergs citerade
   formulering "omfattnings-selecten har 4 alternativ" återfinns inte
   ordagrant i WORKLOG:en vid HEAD (grep-verifierat över alla
   .md-filer och git-historiken) — rätta mätvärdet är härmed det som
   står dokumenterat.

### Miljö och grindar
typecheck ✅ oxlint ✅ test ✅ (234 = 232 + 2 nya) build ✅. Nya
devdeps: jsdom, @testing-library/react, @testing-library/user-event,
@testing-library/dom; vitest-include utökad till `*.test.{ts,tsx}`
(node förblir default, jsdom väljs per fil). Miljön lämnad seedad och
återställd efter mätningen: 3 ansökningar, samtycke, exakt de 3
taggarna (Malmö-taggen som verifieringssökningen skapade borttagen via
UI:t), lastsearch q=lokalvårdare utan ort — enda avvikelsen är
färskare fetchedAt/jobs, som förut. Dold panel levererar inga riktiga
tangenttryck; live-mätningen använde riktig keydown + requestSubmit
bara när keydown inte preventDefaultats (spec-trogen implicit
submission), medan jsdom-testerna kör user-events äkta tangentväg.

## 2026-09-08 — Skrivbar stadssökning ersätter ortsrullistan (combobox)

### Byggt (commits acb36f3, 0f7b69f)
Mahads uppdrag: 290 kommuner i en <select> är en jättelista att bläddra
i på telefon — ersätt med skrivbar sökning. **M0-beslutet "Ort som
kontroll, inte fritext" står orört**: texten filtrerar LISTAN, värdet
som väljs är alltid ett kommun-concept-id ur MUNICIPALITIES. Fritext
når aldrig API:t.
- **Ren modul** `jobs/municipalitySearch.ts` (19 tester): återanvänder
  yrkessökningens `fold()` (ingen parallell normalisering), viker även
  bindestreck ("malung salen" ⇒ Malung-Sälen). Rankning exakt > prefix
  > substräng: "göte" ⇒ [Göteborg, Götene]; "goteborg"/"malmo"/"MALMÖ"
  löser via diakritvikning; "berg" ⇒ Berg först, inte Åtvidaberg.
  `resolveMunicipality` löser entydig text och vägrar gissa vid
  kollision (habo ⇒ Habo bara vid bokstavstrogen skrivning). Max 8
  träffar (8×44px ≈ halva 375-skärmen med tangentbord uppe).
- **`ui/MunicipalityCombobox.tsx`**: fullt combobox-aria med
  aria-activedescendant (valt framför knapplista för att fokus ska
  ligga kvar i inputen — telefontangentbordet får inte fällas ihop
  medan man tittar i listan). Pil ner/upp + Enter + Escape. Val sker
  på mousedown+preventDefault (Safari-fällan: click-baserade val hinner
  stängas av inputens blur). Blur med entydig text väljer själv
  ("malmo" + tryck Sök direkt ⇒ Malmö-filter); otydlig rest ("göte")
  töms hellre än står kvar och ser vald ut fast sökningen kör alla
  orter. Rensa-kryss 44×44. autocomplete/autocorrect av, inputMode
  text. i18n sv/ar/so; "Ingen ort matchar" vid felstavning.

### Mätvärden (live mot dev-servern, 375px)
- "göte" ⇒ Göteborg (aktiv) + Götene, radhöjd 44px, kryss 44×44,
  scrollWidth 375 = viewport (sv och ar).
- Vald ort + Sök ⇒ API-anropet fick `municipalityId: PVZL_BQT_XtL`,
  985 ⇒ 44 annonser (serverfiltret exakt som förut), taggen
  "lokalvårdare · Göteborg" skapades identiskt.
- Restore efter hård omladdning med sparad ort ⇒ fältet visar
  "Göteborg" ifyllt; tagg utan ort ⇒ fältet töms. RTL verifierat
  visuellt: kryss speglat vänster, högerställda rader.

### Egenfångade fel (BOB före Heisenberg)
1. `.search-form button`-regeln målade rensa-krysset som blå
   primärknapp — dubbelklass-specificitet + padding/font-reset.
2. `choose()` blurade inputen och blur-finalize körde synkront på
   texten FÖRE valet ("göte" löste inte ⇒ fältet tömdes fast Göteborg
   just valts) — skipBlur-vakt runt den programmatiska bluren.
3. Eget testfel: "berg"-testet antog att substrängar syns inom taket;
   prefixträffarna fyller de 8 raderna först (rättade testet, inte
   modulen).

### Övervägda val
- **`search.allOrter` borttagen** (död nyckel): betydelsen "tomt =
  alla orter" bor nu i platshållaren ("Alla orter — skriv t.ex.
  Göteborg") så den syns där beslutet fattas.
- **Tom fokus öppnar ingen lista**: 8 rader från A (Ale, Alingsås…) är
  brus, platshållaren pekar rätt. Listan öppnas första tecknet.
- **Ansökans ortfält (apply.ort i ApplyPanel + ManualApplyForm) behåller
  fritext, medvetet**: annat värdesemantik — de lagrar ett ORTNAMN i
  ansökan/rapporten (grupperingssträng), inte ett API-filter, så
  M0-beslutet gäller inte där; fältet är förifyllt från annonsens
  kommunnamn; och en deltagare kan ärligt skriva en ort som inte är en
  kommun ("Kista"). Att tvinga in 290 kommuner där vore fel data, inte
  bättre data. Framtida förbättring: namnläges-combobox som FÖRESLÅR
  stavning utan att tvinga taxonomin.
- **Testmiljöartefakt, ingen bugg**: med dold webbläsarpanel har
  dokumentet inte fokus och Chrome avfyrar inga native focusout alls
  (uppmätt `sawFocusout: false`); manuellt dispatchad focusout kör
  finalize korrekt. På riktig enhet fyrar blur alltid.
- Seedad miljö verifierad (3 ansökningar, samtycke, 3 taggar) och
  lämnad exakt så; enda avvikelsen är att lastsearch-cachens
  `fetchedAt` är färskare efter verifieringssökningarna.

## 2026-09-08 — Ringfilter, stödformsfilter och Öppen för alla

### Byggt (commits a210876, 8536056)
Mahads uppdrag: filtrera fram annonser där rekryterarens nummer finns
("ringa arbetsgivare jag gillar") och filter för nystartsjobb/
utvecklingsgarantin m.m. Allt mätt mot riktiga JobSearch-svar INNAN
kod skrevs (365 annonser över fyra sökningar).
- **Går att ringa** (`jobs/callable.ts` + `mapContact` i mappningen):
  klientfilter på annonser vars `application_contacts` bär telefon.
  Uppmätt täckning: 51/365 (14 %); lokalvårdare 27/100, städare 12/100,
  lagerarbetare 8/100, diskare 4/65. Kortet får ☎-tagg; panelen ett
  grönt block med kontaktnamn, titel och STOR `tel:`-knapp (52px hög).
  `telHref` normaliserar ("070-123 45 67"→tel:0701234567, "+46 (0)70…"
  utan felslå-nollan).
- **Stödformsfilter** (`jobs/supportMentions.ts`): deterministisk
  textmatchning mot headline+description. API:t har INGET strukturerat
  fält (verifierat) — träffar deklareras alltid "nämner X i annonsen",
  aldrig som faktum (lila märken + ärlighetsrad i panelen). Uppmätt
  täckning: 4/365 (1,1 %) — därför ETT filter med specifika märken, inte
  fyra chips som nästan alltid ger 0.
- **Öppen för alla** via API-parametern `open_for_all` — äkta serverfilter,
  verifierat live (lokalvårdare 981→49; diskare 65→3). Flippen kör om
  sökningen direkt (samma mentala modell: tryck → listan uppdateras) och
  blir egen tagg ("diskare · öppen för alla").
- **UI:t**: enkel ansökan + Går att ringa i dagsljus (målgruppens två
  vägar till arbetsgivaren), stöd + Öppen för alla bakom "Fler filter"-
  utfällning med aktiv-räknare — ingen filtervägg på 375px. Utfällningen
  öppnas automatiskt vid restore om ett filter i den är aktivt.
  Vyfiltret härleds i EN ren funktion (`jobs/viewFilter.ts`) för sök,
  restore och varje kryss. i18n sv/ar/so + paritetstest (210 nycklar ×3).

### Ordlistan (motivering)
Matchare: nystartsjobb; utvecklingsgaranti (täcker "jobb- och utvecklings-
garantin"); introduktionsjobb; lönebidrag; gruppen "stöd" = anställnings-
stöd, etableringsjobb, subventionerad anställning, trygghetsanställning.
**Strukna efter mätning mot riktiga annonser:** "extratjänst" — i annons-
språk betyder det extrajobb/behovspass ("Omfattning: extratjänst på
timmar", uppmätt), inte AF-stödet; att matcha det vore ett fabricerat
stödpåstående. "nystart" ensamt matchar "nystartat företag". praktik/
arbetsträning: inte anställningar, för brusigt. AF-programnamnen behålls
på svenska i ar/so — det är namnen arbetsgivaren och AF använder.

### Övervägda val
- **Taggidentitet**: openForAll ingår i `searchKey` (annan träffmängd
  från API:t = annan sökning; får inte skriva över ren taggs seen-set).
  Visningsfiltren (enkel/ringa/stöd) ingår INTE — de omformar samma
  resultatsida och skulle splittra en sökning i nästan identiska chips.
  Gamla taggar utan fältet == openForAll false (testat).
- **Kontaktval**: rollen bor i `contact_type` (26/26 mätta kontakter;
  `description` var null). Offentliga annonser listar fackliga
  företrädare — deterministisk prioritering: telefon+roll+ej facklig >
  telefon+ej facklig > första med telefon (facket visas om det är enda
  numret; ett nummer slår inget).
- **Sidstorlek**: valfritt aktivt visningsfilter ⇒ limit 100 (som enkel
  ansökan förut). En filterflip på hämtad sida gör ingen ny hämtning
  (27/100 blir t.ex. 1/25 om sidan hämtades ofiltrerad) — självläkande
  vid nästa körning, ingen överraskande nätverkstrafik vid kryss.
- **"Öppen för alla" ensamt taggas** (till skillnad från helt tom
  sökning) — det är AF:s egen märkning och en meningsfull sökning.

### Fel hittade och fixade under bygget (BOB före Heisenberg)
1. Samordnarens rekognosering pekade på `description` som kontaktens
   titel — verkligheten (26 mätta kontakter) lägger rollen i
   `contact_type`. Fixad före första commit.
2. Ordlistans "extratjänst" hade fabricerat stödpåståenden — struken
   efter kontextmätning av riktiga träffar.
3. Räknarraden ljög: "6 jobb med enkel ansökan" när ringfiltret också
   var på (6 = snittet av två filter). Nu visas den enkla-texten bara
   när enkel ansökan är enda aktiva filtret.
4. API:t ignorerar okända parametrar tyst — `open-for-all` gav 981
   träffar som om inget filter fanns. Exakta namnet `open_for_all`
   låst i test så en stavningsdrift aldrig kan bli ett tyst nollfilter.

### Avvikelse i miljön
Dev-miljön skulle vara seedad (3 ansökningar, samtycke, 2 taggar) men
localStorage var HELT tom vid start. Omseedad manuellt (3 ansökningar,
samtycke, taggarna lokalvårdare + diskare) och lämnad seedad (plus
taggen "diskare · öppen för alla" från verifieringen).

### Kvalitetsgrindar och mätvärden
typecheck ✅ lint ✅ test ✅ (212, +30) build ✅. Verifierat live i
webbläsarpanelen 375×812 mot riktiga API:t: ringfilter 27/100 →
kryss+enkel ⇒ 6 kort; ringknapp 291×52px, chip-kryss 44×44, filterrader
≥44px (uppmätt), scrollWidth 375=375 (ingen sidscroll); hård omladdning
återställer sökning, filter och aktiv tagg; arabiska RTL speglad
(dir=rtl, kryss höger, ringblock speglat, nummer läsbart LTR);
stödmärken "nämner nystartsjobb/introduktionsjobb/lönebidrag" på riktig
annons (Le Pain Français-mönstret). Panelen tappar fortfarande klick
när den är dold — verifierat via element.click()/form_input som förra
passet. Heisenberg + Naadir återstår före deploy.

## 2026-09-08 — Heisenberg rond 2 åtgärdad (RTL-nummer, callTitle, predikat)

### Fixat (commits ace341b, 0429860)
Heisenberg dömde NOT CLEAN: två blockerande + efterlista. Allt åtgärdat.
1. **Telefonnummer lästes baklänges i arabisk RTL** (blockerande).
   Bindestreckade nummer kastades om visuellt: UAX#9 W2 gör EN→AN när
   arabisk text föregår siffrorna, och segmenten byter plats kring
   bindestrecket. `PhoneText` (JobsView) renderar numret i
   `<bdi dir="ltr">` inuti den översatta strängen — enda stället
   `contact.telephone` visas är ringknappen (grep-verifierat).
   **Fientligt uppmätt** på glyfpositioner (Range.getBoundingClientRect
   per tecken) mot riktig annons Karlstads kommun 31436583, arabiska:
   FÖRE (utan isolering) visuell ordning `5409920-054` — exakt
   Heisenbergs mätning; EFTER `054-5409920`, monotont stigande x
   (0@549 … 0@655). Pixelbevis även i headless Chrome (panelen ritar
   inte dold — känd lärdom). Inte mätt mot det bekväma 0702279867.
2. **Död nyckel `apply.callTitle` används nu** (blockerande) som rubrik
   i gröna ringblocket. Val: ANVÄND, inte stryk — blocket saknade
   rubrik som förklarar ringvägen och nyckeln fanns färdigöversatt i
   alla tre språken ("Ring arbetsgivaren direkt"); det var uppenbart
   avsikten när blocket byggdes. `.call-title` 700/var(--ok-ink),
   verifierad i DOM (renderas "اتصل بصاحب العمل مباشرة" i ar).
3. **ETT ringbarhets-predikat**: `isCallable` kräver nu
   `telHref !== ''` och återanvänds av kortets ☎-tagg, filtret
   (`filterCallable`/`viewFilter`) och panelens ringblock. Tidigare
   kunde sifferfri telefontext ("ring växeln") taggas ☎ + passera
   filtret utan ringknapp. Nytt test låser fallet.
4. **Kommentaren "En primär väg per jobb"** rättad (ringblocket står
   ovanför den blå vägen). `aria-controls="more-filters-panel"` + `id`
   på Fler filter-utfällningen (DOM-verifierat: controls==id, expanded
   togglar) och `aria-hidden="true"` på ▾/▴.

Samordnarens beslut fört vidare: `open_for_all` bor kvar i
`services/jobtech.ts` (URL-byggaren, testlåst) — orörd.

### Kvalitetsgrindar och miljö
typecheck ✅ lint ✅ test ✅ (213, +1) build ✅. Miljön lämnad seedad
och återställd efter mätningen: sv, senaste sökning diskare utan
filter, 3 ansökningar, samtycke, 3 taggar (mätt i localStorage).

## 2026-09-01 — Sökningar blir taggar automatiskt (M12)

### Byggt (commits f5580bf, d5ee335, 3398694, 09997e5)
Mahads uppdrag: "jag klickar i diskare så sparas det … lägger till
lokalvårdare och det sparas också." Varje körd sökning (yrke + ev. ort
+ ev. omfattning) blir automatiskt en tryckbar tagg under sökfältet —
deltagaren skriver aldrig om en sökning.
- **Ren modul** (`jobs/savedSearch.ts`): `searchKey` (case/space-
  okänslig identitet), `findSavedSearch`, `upsertSearch` (befintlig
  tagg behåller id/namn/position — chips hoppar aldrig), tak
  `MAX_SAVED_SEARCHES = 10` med **LRU-utrymning** (minst nyligen ANVÄND
  ryker, aldrig den som trycks varje dag), `mergeRestoredSearches` för
  backupimport. 24 tester i node.
- **Store**: `recordSearch(input, jobIds)` är ENDA vägen in — ersätter
  `saveSearch` + `markSearchSeen` (borttagna). Sparar seenJobIds så
  "nya sedan sist" nu fungerar för varje upprepad sökning, inte bara
  chip-tryck. `lastUsedAt` följer med i GDPR-exporten (SavedSearch-fält).
- **UI**: taggning sker i `runSearch` — skriven sökning och taggtryck
  går exakt samma väg. Aktiv tagg markerad (ram + tonad bakgrund + fet
  blå text + `aria-current`), rubrik "Dina sökningar — tryck för att
  söka igen" (sv/ar/so). Kryss tar bort. "+ Spara sökningen"-knappen
  och `window.prompt`-flödet borttagna (färre knappar).

### Övervägda val
- **Sökning utan träffar taggas inte** — felstavningar ("diskarre")
  ska inte fylla listan med skräpchips. Rättstavad sökning i liten ort
  med 0 träffar taggas alltså inte heller förrän den ger träff — bedömt
  som rätt byte. Samma villkor som freshness-cachen.
- **Tom sökning (alla fält tomma) taggas inte** — en "Alla jobb"-tagg
  hjälper ingen.
- Ordning: nya taggar läggs sist, befintliga behåller plats (ingen
  MRU-sortering) — chips som hoppar förvirrar målgruppen.
- seenJobIds sparar de VISADE annonserna (efter enkel ansökan-filtret),
  samma semantik som förut.

### Fel hittade och fixade under bygget (BOB före Heisenberg)
1. En rå NUL-byte hamnade i källkoden i stället för escapesekvensen
   `'\u0000'` i searchKey — osynlig i editorer, upptäckt med `od -c`.
2. Sökte man "  DISKARE " på befintlig "diskare"-tagg skrevs taggens q
   om till versalversionen medan namnet bestod — taggen behåller nu
   sitt ursprungliga q (uppmätt i localStorage före/efter).
3. Kryssets tryckyta mätte 32,6×44 px — nu `min-width: var(--tap)`,
   uppmätt 44,0×44,0 i både LTR och RTL.
4. Backupimportens dedup låg otestad i storen och missade dubbletter
   inom själva backupfilen — utlyft till ren testad modul.

### Kvalitetsgrindar
typecheck ✅ lint ✅ test ✅ (176, +18) build ✅. Verifierat i webb-
läsarpanelen på 375×812, hård omladdning: sökning → tagg dyker upp
aktiv; andra sökningen → två taggar, aktiv flyttar; tryck på tagg →
filtren återställs, sökningen körs om, "Inga nya sedan sist" visas,
dedup håller (2 taggar efter "  DISKARE "); kryss → borta ur DOM och
localStorage; persistens över hård omladdning inkl. aktiv-återställning
via lastSearch-matchning; extremlång tagg radbryts inuti chipet utan
sidscroll (scrollWidth 375 = clientWidth 375); arabiska RTL speglad
(dir=rtl, chips från höger, kryss på vänster sida i chipet); somaliska
rubrik/aria verifierade. OBS: webbläsarpanelens klickverktyg tappade
mouseup (panel dold) — klick verifierade via element.click()/
requestSubmit i sidan; tangentbordstext och form_input fungerade.
Heisenberg + Naadir återstår före deploy.

### Heisenberg rond 1 (taggbygget): NOT CLEAN → tre villkor åtgärdade
1. **"Nya sedan sist" visade falska tal vid filterskifte** (mätt av
   Heisenberg: 9 resp. 22 "nya" på oförändrat annonsbestånd). Orsak:
   seenJobIds sparades som de VISADE annonserna (efter enkel ansökan-
   filtret, limit 100) men jämfördes mot nästa körnings visade
   (ofiltrerat, limit 25) — äpplen mot päron. Fix i två delar:
   jämförelse och lagring sker nu på RÅA result.jobs-ids, och seen-
   mängden ACKUMULERAS (union via `mergeSeenJobIds`, tak 1000, äldsta
   ryker) så limit-asymmetrin 100/25 aldrig kan fabricera nya.
   Verifierat live i exakt Heisenbergs scenario: tagg-körning → enkel
   ansökan AV → omkörning: "Inga nya sedan du senast körde sökningen."
   (förr 9) → enkel PÅ → omkörning: "Inga nya…" (förr 22). Plus
   regressionstest i node som speglar scenariot (100→25→100 = 0 nya,
   en äkta ny annons = exakt 1).
2. **Granskningsmiljön**: Heisenberg fann seedens 3 ansökningar +
   samtyckesflagga raderade under/efter mitt pass och bevisade att
   koden inte var boven. Mina körningar tog bara `sokt.searches.v1` +
   `sokt.lastsearch.v1` (avsiktligt, för ren verifiering) — jag kan
   inte förklara modell-/samtyckesraderingen och loggar det ärligt som
   ouppklarat. Miljön är nu återseedad och uppmätt efter hård
   omladdning: samtycke PÅ, 3 ansökningar loggade från riktiga
   annonser i dev (Diskare/Amet in tempore AB/Luleå/heltid, diskare/
   Rustika Italien AB/Sundbyberg/heltid, Diskare/Backaplan Wok AB/
   Göteborg/timanställd, alla 2026-09-01), badge "3", två taggar
   ("lokalvårdare · Göteborg", "diskare").
3. **Nya taggars visningsnamn normaliseras till gemener** — sökningen
   "DISKARE" ger taggen "diskare" (namn och q; identiteten var redan
   case-okänslig). Verifierat i localStorage och chip-DOM.

## 2026-08-31 — UI-omgörning: mobilförst designsystem i befintlig CSS

### Byggt (commit 502c529)
Mahads uppdrag: "mer användarvänlig med ui-systemet", målgruppen (låg
digital vana, små telefoner, sv/ar/so) styr allt. Inget ramverksbyte —
tokenskala i ren handskriven `src/index.css`.
- **Bottennavigation** med ikon + text på mobil (<640px), topprad med
  ikoner på desktop. Förut: fem textflikar i scrollrad där två låg
  utanför skärmen på 375px utan synlig väg dit. Badge visar antal
  ansökningar. Fliketiketter kortade i alla tre språk (Rapport/التقرير/
  Warbixin, ملفي) — uppmätt otrunkerade på 375px i alla språk.
- **Ansökningspanelen**: EN stor primär väg (.cta 52px, full bredd) —
  direktutskicket eller mejllänken — sekundära vägar nedtonade under.
  Ny sektionsrubrik "Till aktivitetsrapporten" (nyckel apply.forReport,
  3 språk) förklarar varför datum/form/ort efterfrågas.
- **Kvittot är en toast**: stor, grön, fast ovanför navigationen. Förut
  en rad i sidtoppen som inte syntes när man loggade långt ner i listan.
  Animationen rör bara transform — en pausad animation (dold flik) fick
  aldrig lämna kvittot på opacity 0 (uppmätt bugg under bygget, fixad).
- **Ansökningslistan som kort** i stället för åttakolumnig tabell med
  sidscroll. Rapportfliken behåller tabellen — den speglar AF-dokumentet.
- Fokusringar, :active-tryckåterkoppling, 44px-tryckytor, 16px inputs
  (ingen iOS-zoom), accent-color på checkboxar, tom-läge före första
  sökningen (search.hint, 3 språk).

### Fel hittade och fixade under bygget (BOB före Heisenberg)
1. Toast fastnade på opacity 0 när fliken var dold (animation pausad på
   frame 0) — uppmätt computed opacity 0; opacity borttagen ur keyframes.
2. Samtyckesgrindens Fortsätt-knapp träffades inte av knappselektorerna
   och renderades som ostilad grå defaultknapp — `.card > button` tillagd.
3. "Ansökningar" trunkerades i bottennaven (uppmätt scrollWidth >
   clientWidth) — etikett 0.68rem med konstant vikt (iOS-standard).
4. Arabiska "الملف الشخصي" trunkerades (70px > 69px) — fliketikett "ملفي".
5. p-marginaler dubblades ovanpå panelens flex-gap — `.apply-panel > p`
   nollställd.

### Övervägda val
- Rapportflikens tre exportknappar lika i vikt: först medvetet, sedan
  underkänt av Heisenberg (rond 1, punkt 5) — nu Kopiera primär.
- 320px-enheter (iPhone SE 1): "Ansökningar" (68px) kan trunkeras vid
  60px flikbredd; ellipsis är skyddsnätet, enheten bedöms marginell.
- `[dir='rtl'] .tabs { row-reverse }` borttagen: den tvingade LTR-ordning
  i arabiska; naturlig RTL-ordning verifierad visuellt.

### Kvalitetsgrindar
typecheck ✅ lint ✅ test ✅ (158) build ✅. Verifierat i webbläsare på
375px: Jobb, ansökningspanel, Ansökningar, Profil, Rapport, arabiska
(RTL-spegling uppmätt korrekt). Heisenberg + Naadir återstår före deploy.

### Heisenberg rond 1: NOT CLEAN → åtta fynd fixade (uppmätta före/efter)
1. Tryckytor under 44px: `.mail-alt a` 17→44, `.job-actions a` 24,8→44,
   `.app-card-actions a` 25→44, `.chip-main`/`.chip-x` 33-34→44,
   `.link-button` generellt 17→44. Kommentaren vid `.chip-x` som påstod
   att krysset redan var fixat rättad.
2. Toastens Ångra-knapp: kontrast 4,13:1 → 8,68:1 (svart 28 % över
   grönt i stället för halvvitt; uppmätt i renderad DOM).
3. Alla tre `clipboard.writeText` har try/catch + synligt felbesked
   (copy.failed, 3 språk) — bevisat live med stubbat NotAllowedError.
4. Ångra-fönstret 8s → 15s och pausar vid pekning/fokus på toasten —
   uppmätt: kvar 23s under paus, borta 16,5s efter släpp. OBS testfälla:
   syntetisk icke-bubblande pointerenter når inte Reacts delegering;
   riktiga pekare skickar pointerover, som fungerar.
5. Rapportfliken: Kopiera primär (blå), CSV/PDF ghost (uppmätt computed
   background) — en primär handling per yta.
6. Datumkolumnen radbryts inte längre (`white-space: nowrap` uppmätt).
7. Pappersflygplanet speglas i RTL (`matrix(-1,0,0,1,0,0)` uppmätt i ar).
8. "Ångrat."-kvitto efter Ångra — badge 4→3 verifierat, tystnad borta.

## 2026-08-27 — Deltagarincident: felstavad svarsadress + skydd mot det

### Vad hände
Deltagare (ibrahimabdulkadir222@hotmail.com) skickade 4 ansökningar via
direktutskicket — allt fungerade, men inga kopior kom fram. Diagnos via
Management API: profilens mejlfält var felstavat ("abdulkHadir", extra h).
Kopior + arbetsgivarsvar gick tyst till fel adress. Servern gjorde rätt;
grundorsaken var att ett handskrivet mejlfält var enda källan till
svarsadressen, hos en målgrupp som stavar adresser för hand.

### Åtgärdat
1. Adressen rättad direkt i databasen (villkorad UPDATE, verifierad).
2. **Skydd i appen** (prod `b0d2faf`): mejlfältet förifylls med den
   OTP-verifierade inloggningsadressen för nya profiler; skiljer sig fältet
   från inloggningen visas varning + rättningsknapp "Använd <adress>"
   (sv/ar/so). Blockerar inte — avsiktligt annan adress tillåten.
3. Kvarstående risk dokumenterad: lokal profil vinner över molnet
   (`local.profile ?? remote.profile`), så deltagarens TELEFON måste också
   rättas — öppna Profil, tryck rättningsknappen, Spara. De 4 redan skickade
   ansökningarna har fel reply-to; svarar en arbetsgivare på dem studsar det
   eller når fel adress — går inte att rätta retroaktivt.

## 2026-08-26 — Skicka ansökan direkt med CV:t som riktig bilaga

### Byggt
Mahads dom över länklösningen: "länk ser shady ut, ingen vågar klicka". Rätt
svar är riktig bilaga, och en mejllänk kan aldrig bifoga en fil — alltså
server-side: `api/send-application.ts` (Vercel-funktion) skickar via Resend
från verifierade `arbetsklivet.se` med PDF:en bifogad. En knapp i appen
("Skicka ansökan med CV"), bekräftelse med mottagare/bilaga/svarsadress,
lyckat utskick loggar ansökan direkt. Svar går till deltagaren (reply_to),
kopia till deltagaren (bcc).

### Säkerhetsmodell
- Funktionen kräver deltagarens egen Supabase-JWT och läser namn, svarsadress
  och CV med deltagarens token — RLS avgör ägarskap, ingen service_role,
  omöjligt att skicka i någon annans namn eller med någon annans CV.
- Dagstak 20/konto/dygn via `sokt_send_log` (RLS, append-only, migration
  20260826150000 — körd och verifierad) så domänen inte blir spamrelä.
- Utan `RESEND_API_KEY` i Vercel svarar GET `{configured:false}` och appen
  visar exakt gamla flödet — funktionen vilar tills nyckeln läggs in.

### Beslut
- **Resend, inte Gmail-API, som huvudväg.** Gmail-utkast kräver per-användare-
  OAuth och Googles granskning över 100 användare — osäljbart, och utestänger
  alla med Hotmail. Resend fungerar för varje deltagare oavsett mejlleverantör.
  Gmail-utkastknappen finns kvar som fallback för den som kopplat Google.
- **Signerade CV-länken borttagen** (createCvLink/ensureCvLink) — ersatt av
  riktig bilaga, ingen död kod kvar.

### Kvalitetsgrindar
typecheck ✅ lint ✅ test ✅ (158) build ✅. Prod `6a2591b`, endpointen svarar.

### Skarptest 2026-08-27 — BEVISAT hela vägen (aldrig mot riktiga arbetsgivare)
RESEND_API_KEY inlagd av Mahad → `{configured:true}`. Testkedjan, helt via
produktions-API:erna: OTP beställd → koden läst ur Gmail → inloggad →
profilrad + CV upplagt via kontots egna rättigheter (bucket-RLS släppte in
ägaren = policyerna verifierade skarpt) → POST till funktionen → 200 →
sändloggen räknade båda utskicken → mejlet öppnat i inkorgen: avsändare
`ansokan@arbetsklivet.se`, korrekt brödtext och **bilagan Mahad_Hussen_CV.pdf
(application/pdf) på plats**. Två testmottagare, båda Mahads egna adresser.

## 2026-08-26 — CV:t följer med som länk i ansökningsmejlet

### Byggt
Deltagaren skulle förut ladda ner CV:t och bifoga det manuellt — för många steg.
Nu skapas en signerad nedladdningslänk (90 dagar, `createSignedUrl` med
`download: filnamn`) till CV:t i bucketen, och läggs automatiskt i mejltexten
för mailto/Gmail/Outlook: "Mitt CV: <länk>". `ensureCvLink` i storen laddar upp
CV:t först om det bara finns lokalt. Utan konto, eller om länken inte hunnit
skapas vid klick, faller flödet tillbaka på nedladdning + bifogning — inget
glapp. Länken nollas vid CV-byte/borttagning/kontobyte. Statustext (sv/ar/so):
"följer automatiskt med som länk". Även självläkning av inaktuella chunk-namn
efter deploy (`vite:preloadError` → en omladdning med loopvakt).

### Beslut
- **Länk i brödtexten, inte bilaga.** En webblänk kan aldrig bifoga en fil, och
  Gmail-API-vägen kräver per-användare-OAuth (pausad). Signerad länk fungerar i
  alla mejlklienter, på telefon, utan Google-krångel. Gmail-utkastknappen (med
  äkta bilaga) finns kvar för den som kopplat Google.
- **Alltid svenska i mejlraden** ("Mitt CV:") — mejlet går till svensk
  arbetsgivare oavsett appens språk, samma regel som AF-rapporten.

### Kvalitetsgrindar
- typecheck ✅, lint ✅, test ✅ (158), build ✅. Deployad till produktion
  (`2e728b0`), laddar utan konsolfel. Inloggat E2E-flöde verifieras av Mahad.

## 2026-08-26 — CV följer kontot mellan enheter + iOS-fix

### Bakgrund
En deltagare fick sitt CV inlagt på datorn (inloggad), men på telefonen (samma
konto) syntes ingenting, och uppladdning på telefonen gav *"Error preparing
Blob/File data to be stored in object store"*. Två grundorsaker, båda i koden.

### Byggt
- **iOS-säker lagring.** `fileStore` lagrade det råa `File`-objektet i IndexedDB.
  iOS Safari vägrar strukturklona en Blob dit — exakt felet ovan. Ny ren modul
  `cvBytes` konverterar till `ArrayBuffer` + mimetyp vid skrivning och återskapar
  `Blob` vid läsning, med bakåtkompatibel läsning av gamla blob-poster. Rundturstest.
- **CV-synk via privat Storage-bucket.** Ny migration `20260826120000_cv_lagring.sql`:
  bucket `cvs` (privat, 10 MB), RLS på ägarmappen (`(storage.foldername(name))[1]
  = auth.uid()::text`), väg `<user_id>/cv`, plus tre kolumner på `profiles`
  (`cv_file_name`, `cv_text`, `cv_byte_size`).
- **`cloudSync`:** `uploadCvFile` / `downloadCvFile` / `removeCvFile`. Metadata
  skrivs med **upsert**, inte update — en ny enhet kan ladda upp CV:t innan
  profilraden hunnit synkas; en update hade träffat noll rader tyst och CV:t
  aldrig synts på nästa enhet. `pull()` returnerar `cvMeta`.
- **`store`:** `uploadCv` speglar till molnet (fel = `syncError`, aldrig
  blockerande), `syncNow` laddar ner CV:t på en ny enhet och laddar upp ett
  lokalt-bara CV, `removeCv` och `deleteAccount` städar bucketen.
- **Ärliga samtyckestexter** (sv/ar/so): den gamla "inget skickas till någon
  server" stämde inte längre för inloggade — nu synkas även CV:t till kontot.

### Beslut
- **CV:t måste lämna enheten.** Den dokumenterade begränsningen "CV-synk saknas"
  var medveten, men en riktig deltagare träffade den. Cross-device kräver
  molnlagring — privat bucket med ägarmapp-RLS, samma isoleringsmodell som raderna.
- **Upsert av CV-metadata, inte update.** Se ovan: annars osynligt CV på nästa enhet.
- **En fil per konto** (`<user_id>/cv`, upsert) — inget versionsträd, CV:t är en
  ersätt-och-glöm-artefakt.

### Kvalitetsgrindar
- `npm run typecheck` ✅, `npm run lint` ✅, `npm test` ✅ (158), `npm run build` ✅.
- Röktest i webbläsare: appen laddar utan konsolfel, nya samtyckestexten live.

### Kräver att Mahad kör (mot riktig databas — jag rör den aldrig)
- Migrationen `20260826120000_cv_lagring.sql` i Supabase SQL Editor.
- Därefter: be deltagaren logga in igen på telefonen — CV + profil ska komma ner.

## 2026-07-28 — Milestone 17: Radera kontot

### Byggt
- **`delete_own_account()`** i migrationen — SECURITY DEFINER, eftersom anon-nyckeln aldrig får röra
  `auth.users`. Funktionen läser `auth.uid()` ur JWT:n i stället för att ta ett argument, så en
  användare kan inte begära att någon annans konto raderas. `ON DELETE CASCADE` tar ansökningar och
  profil med sig.
- **"Radera mitt konto"** i kontopanelen med tvåstegsbekräftelse, sv/ar/so. Panelen säger rakt ut att
  uppgifterna på den egna enheten INTE raderas — de tas bort separat under Profil.
- `AuthPort.deleteAccount()`; den avstängda implementationen avvisar anropet i stället för att låtsas
  lyckas.

### Beslut
- **Den som kan skapa ett konto måste kunna ta bort det, i appen.** Utan det är "radera" ett påstående
  och inte en funktion, och Sökt är öppet för vem som helst — det finns ingen coach att mejla.
- **Kontoradering rör inte enhetens data.** Två skilda saker, två skilda knappar. Att smyga med en
  lokal radering i en molnradering vore precis den sortens överraskning som gör att man inte vågar
  trycka på något.

### Inte verifierat
Kräver ett riktigt Supabase-projekt. Knappen syns bara när man är inloggad, så den går inte att köra
mot attrapp-nycklar. Testfallet ligger i SETUP_KONTO.md steg 7.

144 tester, typkontroll, lint och bygge gröna.

## 2026-07-28 — Milestone 16: Konto med sexsiffrig kod, och synk mellan enheter

### Byggt
- **`services/auth.ts` + `services/supabaseClient.ts`** — inloggning med e-post och sexsiffrig
  engångskod (Supabase Auth `signInWithOtp`/`verifyOtp`, mejlet levererat av Resend som SMTP).
  Vi genererar, lagrar och kontrollerar **inte** koder själva: rate limiting, brute force-skydd,
  token-förnyelse och sessionslagring är precis de delar som är lätta att göra subtilt och farligt
  fel. Inget lösenord — att hitta på, minnas och återställa ett är tre separata sätt att bli utelåst
  för den här målgruppen.
- **Kontot är frivilligt.** Utan `VITE_SOKT_SUPABASE_*` finns ingen inloggningsknapp, och
  supabase-js laddas aldrig ner (verifierat: bara vår egen 3,6 kB-modul hämtas). Appen fungerar
  exakt som förut lokalt. Det är inte en reservlösning utan produktens grundläge.
- **`model/sync.ts`** (ren, testad) — `mergeRemote`. Reglerna finns för att synken ska vara
  *oförmögen* att tappa en ansökan: rader bara denna enhet har LADDAS UPP (en månad offline får inte
  kosta en månad), rader bara kontot har LÄGGS TILL, rader kontot markerat raderade TAS BORT även
  här, och en lokal rad skrivs aldrig över av kontots kopia.
- **Mjuk radering (`deleted_at`).** Utan den går en saknad rad inte att skilja från en rad som ännu
  inte laddats upp — nästa synk skulle återuppliva den och deltagaren blir aldrig av med den.
- **Per-post-skrivningar.** `Command` fick `sync`/`syncUndo`, så varje ändring speglas som EN rad.
  Den gamla `save(hela modellen)` var last-write-wins och fire-and-forget: med två enheter (eller
  två flikar) hade den andra skrivningen tyst raderat den förstas arbete. Det var den kända
  blockeraren för allt molnarbete, och den är borta nu.
- **Sparfel syns.** `persist()` fångar ett avvisat `save` och visar en banner. Tidigare svaldes
  ett `QuotaExceededError` av `void storage.save(...)` — raden låg på skärmen, räknaren tickade upp,
  och allt var borta vid omladdning.
- **`model/credentials.ts`** (ren, testad) — normaliserar e-post och kod. Koden klistras in med
  mellanslag, hårda mellanslag eller bindestreck ur mejlappen; adressen kommer med stor
  begynnelsebokstav från telefonens tangentbord. Att avvisa det är inte stringens, det är en låst
  dörr.
- **`supabase/migrations/20260728120000_sokt_konto_och_synk.sql`** — `applications` + `profiles`
  med RLS där varje användare bara når sina egna rader. `WITH CHECK` på insert/update, inte bara
  `USING`, annars kan man skriva rader åt någon annan.
- **`SETUP_KONTO.md`** — de steg som kräver Mahads konton (Supabase-projekt, Resend-domän, DNS,
  SMTP, mallen med `{{ .Token }}`).

### Beslut (med alternativ)
- **Eget Supabase-projekt, inte Pathlys.** Sökt är öppet för vem som helst. Publika användare ska
  inte ligga i en leverantörs tenant-databas när verktyget ska säljas till flera R&M-leverantörer,
  och Pathlys `handle_new_user` gör dessutom varje ny inloggning till handläggare i company 1.
  Bonus: deltagaren äger sitt eget konto och kan senare VÄLJA att dela med en coach — det är det
  enda sättet att få ett samtycke som är frivilligt enligt GDPR art. 7.4, eftersom coachen annars
  styr deltagarens programdeltagande.
- **Supabase Auth, inte egen OTP mot Resend.** Alternativet (egen kod, egen tabell, egna sessioner)
  är en stor säkerhetsyta för en ensam utvecklare. Resend används där det hör hemma: som SMTP.
- **`noValidate` på formulären.** `type="email"` behålls för tangentbordet, men webbläsarens egen
  valideringsbubbla kommer på *webbläsarens* språk — en arabisk- eller somalisktalande på en svensk
  telefon hade rättats på svenska. Vår text är översatt.
- **Synkfel är inte dataförlust.** Den lokala skrivningen har redan lyckats, så ett misslyckat
  moln-anrop rapporteras som "inte synkat än" och nästa `syncNow()` tar raden från den lokala sidan.

### Verifierat i webbläsare (375 px)
Utan nycklar: ingen inloggningsknapp, supabase-js hämtas inte alls, appen oförändrad.
Med attrapp-nycklar: knappen syns, panelen renderar, felaktig adress ger "Kontrollera
e-postadressen." (vår översatta text, inte webbläsarens), och "Skicka kod" mot en påhittad
Supabase-URL ger "Ingen kontakt med servern. Kontrollera din uppkoppling." och lämnar användaren kvar
på e-poststeget. 144 tester.

**Inte verifierat mot ett riktigt projekt** — det kräver Supabase + Resend enligt SETUP_KONTO.md.
Hela kedjan (kod i mejlet → inloggning → synk mellan två enheter) ska köras igenom när nycklarna
finns.

### Öppet innan riktiga användare släpps in
- **Radera kontot** går i dag bara via Supabase-dashboarden. "Radera" måste betyda radera.
- CV-synk saknas (står uttryckligen i kontopanelen).
- Delning med coach: separat, och deltagarens eget val.

## 2026-07-28 — Milestone 15: Säkerhetskopia som faktiskt går att läsa tillbaka

### Byggt
- **`model/backup.ts`** (ren, testad) — filformatet `{sokt:'backup', version, exportedAt, profile,
  applications, savedSearches, cv}`. `parseBackup` validerar och **räddar det som går att läsa**
  i stället för att kasta allt: en trasig rad hoppas över och räknas, resten återställs. Vägrar med
  ett begripligt skäl när filen inte är en Sökt-kopia eller kommer från en nyare version.
- **`mergeBackup`** — återställning får aldrig förstöra. Ansökningar slås ihop på id, en profil som
  redan finns på enheten vinner över filens, och ett CV som redan finns rörs inte. Att läsa in samma
  fil två gånger lägger till noll.
- **CV:t följer med filen** (base64, chunkad kodning — att spreada en flermegabyte-Uint8Array in i
  `String.fromCharCode` spränger stacken). Den gamla exporten kallade sig "allt du sparat" men
  lämnade kvar CV-blobben, och **ingenting i hela kodbasen kunde läsa tillbaka den**. En
  säkerhetskopia är bara en säkerhetskopia om den återställer.
- **AI-nyckeln är avsiktligt inte med.** Den är en hemlighet, inte deltagarens data.
- **`model/validate.ts`** (ren, testad indirekt) — riktiga typvakter för `Application`/`Profile`.
  `deserializeModel` validerade tidigare bara `Array.isArray`, så en enda trasig rad gick rakt in i
  render-trädet och blankade appen — varefter deltagaren inte ens kunde nå Exportera eller Radera,
  eftersom de knapparna satt i appen som just dog. Nu kastar den i stället, vilket leder till
  säkerhetskopie-vägen från M12 där rådata bevaras och lämnas tillbaka.
- **`navigator.storage.persist()`** begärs vid boot. Utan den rensar Safaris ITP allt efter sju dagar
  utan besök — och en arbetssökande söker jobb, hen kollar inte appar.

### Beslut (med alternativ)
- **Sammanslagning, inte överskrivning.** En återställning på en enhet som redan har data behåller
  allt den hade. Alternativet (ersätt allt) är enklare att resonera om men gör en felklickad
  återställning till en katastrof.
- **Ingen "Ångra" på återställning.** Det är en bulkskrivning, inte ett kommando i historiken; att
  erbjuda Ångra hade varit en lögn. Historiken nollställs i stället.
- **Vakterna kastar i stället för att tyst filtrera bort rader.** Att tappa en rad ur en rapport som
  går till Arbetsförmedlingen får inte ske i tysthet. Kastet leder till bannern med säkerhetskopian.

### Verifierat i webbläsare (375 px)
Export → filen innehåller `sokt:'backup'`, version 1, tidsstämpel och ansökan (CV-fältet saknas
korrekt när inget CV finns). Ta bort ansökan → import → "1 ansökningar tillagda", raden tillbaka i
localStorage. Samma fil igen → "0 ansökningar tillagda" (inga dubbletter). Främmande JSON → "Filen är
inte en säkerhetskopia från Sökt" och orörd data. `navigator.storage.persist()` returnerar false på
en färsk localhost-origin — webbläsaren avslår själv, verifierat med ett direkt anrop; Chrome ger
persistens vid engagemang/installation, vilket är ännu ett argument för PWA-manifestet härnäst.

### Noterat, inte åtgärdat
Efter "Radera all data" (och i en färsk webbläsare) måste samtycket ges innan Profil-fliken renderas,
alltså innan man kommer åt "Läs in säkerhetskopia". Ett tryck extra, men det hör till den större
frågan om samtyckesgrinden som ändå ska omprövas.

129 tester.

## 2026-07-28 — Milestone 14: Dubbletter, sökt-markering och en väg tillbaka

### Byggt
- **`apply/duplicates.ts`** (ren, testad) — `appliedTo(applications, job)` och
  `findDuplicate(applications, kandidat, withinDays = 60)`. Ingenting kontrollerade detta tidigare:
  nästa vecka kom samma annonser tillbaka och såg orörda ut, så deltagaren antingen sökte igen eller
  loggade samma ansökan två gånger. En dubblettrad är precis vad som får en aktivitetsrapport
  ifrågasatt — och samma annons finns på riktigt två gånger i Sökt, en gång från Platsbanken och en
  gång via JobAd Links, med olika id och olika url.
- **Matchning på annonsens url först, annars arbetsgivare + titel** — vikta genom `fold` från
  `jobs/occupations`, så "Städare" och "stadare" är samma jobb. Tidsfönstret gäller bara
  arbetsgivare+titel: samma roll hos samma arbetsgivare ett halvår senare är en riktig andra
  ansökan, inte ett misstag. Url-matchningen är tidlös — samma annons är samma annons.
- **Sökt-markering på jobbkortet** — "✓ Du sökte den {datum}" och grön ram.
- **Dubblettvarning** i både Ansök-panelen och det manuella formuläret. Varnar, blockerar aldrig:
  bara deltagaren vet om den andra ansökan var avsiktlig.
- **Bekräftelse med Ångra.** Att logga en ansökan fällde tidigare ihop panelen utan någon signal
  alls, och "Ta bort" var ett enda oåterkalleligt klick — medan `undo()` låg färdigimplementerad i
  store.ts utan en enda anropare i hela UI:t. Nu sätter både logga och ta bort en `notice` som visas
  som en rad högst upp med knappen "Ångra".

### Beslut (med alternativ)
- **Ångra i stället för bekräftelsedialog före radering.** En dialog framför varje radering straffar
  alla för ett sällsynt misstag; en ångra-knapp efteråt kostar ingenting förrän man behöver den.
  Dessutom fanns maskineriet redan — det saknades bara en knapp.
- **`notice` nollställs i `execute()`.** Ett ångra-erbjudande får aldrig överleva kommandot det
  beskriver: `undo()` ångrar sista kommandot i historiken, så om något annat hunnit köras skulle
  knappen ta bort fel sak. Rensas också automatiskt efter åtta sekunder.
- **Varning, inte spärr, vid dubblett.** Alternativet (blockera) hade gjort en legitim andra ansökan
  omöjlig att logga, och rapporten hade blivit fel åt andra hållet.

### Verifierat i webbläsare (375 px, riktiga API:t)
Manuell ansökan → grön rad "Ansökan loggad ✓" med Ångra. Ta bort → "Ansökan borttagen." → Ångra →
raden tillbaka i listan OCH i localStorage. Manuellt formulär med "lagerarbetare" / "AHMEDS LOGISTIK
AB" → dubblettvarning trots annan skiftläge. Sökning på städare → logga ansökan från kortet → kortet
får grön ram och "✓ Du sökte den 2026-07-28".

119 tester.

## 2026-07-28 — Milestone 13: Manuell ansökan (rapporten blir fullständig)

### Byggt
- **`apply/buildManualApplication.ts`** (ren, testad) — bygger en `Application` av det deltagaren
  själv skriver in, för jobb hen sökt utanför Sökt: på plats, via telefon, från coachens tips, från
  en annons hittad någon annanstans. Fram tills nu gick `addApplicationCommand` att nå från exakt
  ETT ställe (Ansök-panelen på ett sökträffskort), så allt annat gick helt enkelt inte att registrera.
  Aktivitetsrapporten täckte alltså bara den del av aktiviteten som råkat gå genom appens sökruta.
- **`validateManualApply`** returnerar fältnycklar, inte meningar. Rena moduler kan inte översätta,
  och ett kastat svenskt felmeddelande hade varit oläsbart i en app som skeppar arabiska och somaliska.
  UI:t översätter nycklarna till fältnära fel i stället för en textrad längst ned.
- **Formulär i Ansökningar-vyn** bakom "+ Lägg till en ansökan du gjort själv". Sex AF-fält, inget
  mer: datum förifyllt med dagens (lokala) datum, ort förifylld från profilen. i18n sv/ar/so.

### Beslut (med alternativ)
- **Samma vägran att gissa som `buildApplication`.** Ofullständig post byggs inte — rapporten går
  till Arbetsförmedlingen, och en påhittad arbetsgivare eller anställningsform i ett myndighets-
  dokument är värre än en saknad rad. Alternativet (spara som utkast med tomma fält) valdes bort:
  ett utkast som ser färdigt ut i listan är en fälla.
- **`channel: 'manual'`, ingen fråga om hur man sökte.** Kanalen är spårbarhet, inte ett rapportfält
  (`activityReport` läser bara de sex AF-fälten). Att fråga hade lagt till en ruta utan att göra
  rapporten mer korrekt.
- **Inga nya aktivitetstyper (kontakt med arbetsgivare, rekryteringsträff, utbildning) ännu.** De hör
  hemma i AF:s rapport men kräver en modelländring och därmed `SCHEMA_VERSION` 2 — som är spärrat
  tills `migrate()` finns (M12). Nästa steg, i rätt ordning.

### Verifierat i webbläsare (375 px)
Tomt formulär → fyra fältfel, ingenting skrivet till localStorage. Ifyllt → rad i Ansökningar,
`channel: "manual"` i lagringen, formuläret stängs, och raden syns i aktivitetsrapporten för juli.
Formuläret renderar rent på arabiska (`dir=rtl`) utan att sidan scrollar i sidled.

108 tester.

## 2026-07-28 — Milestone 12: Vecka 1 efter granskningen (grund för deltagaren)

Föregicks av en granskning med tre agenter (deltagar-UX, Pathly-integration, teknik) plus en
adversariell kritiker. Kritikern kullkastade flera av förslagen; det som byggdes här är kritikerns
prioritering, inte granskarnas. Se "Byggs INTE" nedan — den listan är lika viktig som det byggda.

### Byggt
- **`report/periods.ts`** (ren, testad) — `todayIso`/`toIsoDate` läser LOKALT datum, aldrig
  `toISOString()`. Sverige är UTC+1/+2, så mellan midnatt och 01/02 gav den gamla `todayIso()` i
  JobsView gårdagens datum som default på en ansökan — in i en månad vars rapport kan vara inlämnad.
  Samma modul äger nu perioden: `reportPeriod(now)` ger FÖREGÅENDE månad så länge AF:s
  rapportfönster (1–14) är öppet, annars innevarande. Rapport- och översiktsvyn delade tidigare en
  kopierad `currentMonthRange()` som defaultade fel under exakt de två veckor någon öppnar fliken.
- **Deadline-rad i rapportvyn** — "Lämna rapporten i Mina sidor senast den 14:e — {n} dagar kvar",
  bara medan fönstret är öppet.
- **`jobs/occupations.ts`** (ren, testad) — JobTech-API:t viker inte diakriter. Verifierat live:
  `stadare` → 0 träffar, `städare` → 733; `underskoterska` → 0, `undersköterska` → 26. Deltagare med
  arabiskt/somaliskt tangentbord gick alltså in i en tyst återvändsgränd på appens viktigaste
  kontroll. Vid noll träffar viks sökningen och matchas mot en kurerad yrkeslista → knappen
  "Menade du städare?". Brute force är uteslutet (54 stavningar för "lokalvardare" = 54 anrop).
  Listan är samtidigt fröet till en yrkesväljare, som är den riktiga långsiktiga lösningen.
- **Ärliga siffror i sökningen.** Kryssrutan visar nu "Bara enkel ansökan — 47 av 100 jobb", och
  resultatraden syns även när filtret tömmer listan. Den gamla texten ("43 enkla ansökningar av 729
  annonser") blandade två olika populationer: 43 kom ur de 100 hämtade, 729 var API:ts totalsumma.
- **Tomt läge är aldrig en återvändsgränd.** Noll enkla ansökningar ger knappen "Visa alla
  ansökningssätt (100 jobb)"; noll träffar totalt ger stavningsförslaget. Filtret filtrerar nu
  lokalt på redan hämtade annonser — omedelbart, utan nytt anrop.
- **Säkerhetskopia vid oläsbar data.** `storage.load()` kastar `StorageReadError` i stället för att
  se ut som "tomt", och lägger undan råsträngen under `sokt.model.v1.trasig` (första kopian vinner)
  innan appen börjar skriva över den. Store skiljer nu "saknas" från "gick inte att läsa" och visar
  en banner: ingenting är raderat, ladda ner kopian och visa den för din coach.
  Detta var den enda vägen till total dataförlust i produkten: `deserializeModel` kastar på ALLA
  schemaversioner ≠ 1 och det finns ingen migrate(), så en framtida `SCHEMA_VERSION`-höjning hade
  tömt varje installation vid nästa klick.
- **E-post före formulärlänk** i `mapApplicationChannel`. En annons kan bära båda; att läsa url
  först stängde ute dem från enkel ansökan trots att ett vanligt mail gick lika bra. Mätt effekt
  live: städare 43 → 47 enkla av 100 hämtade.
- **Mobil-CSS.** Filen hade noll `@media` på 545 rader. Dokumentet var 492 px brett vid 375 px
  viewport, så två flikar låg utanför skärmen och tabellerna sköt ut sidan till 794 px. Nu:
  `overflow-x: hidden` på body, scrollande flikremsa med snap, `.table-wrap` runt båda tabellerna,
  44 px träffytor, 16 px inputs (annars zoomar iOS Safari), staplad sökform och jobbkort på telefon.
  RTL: `.tag` och chips använder logiska egenskaper, så arabiskan får rätt sida.
- **Tom sökning cachas inte längre** — den skrev över offline-cachen och gav ett blankt flöde vid
  nästa kallstart. Cachen sparar nu ofiltrerade annonser, så filtret går att slå om offline.

### Verifierat i webbläsare (375 px, riktiga API:t)
`stadare` → 0 träffar → "Menade du städare?" → 47 jobb. Kryssrutan "47 av 100 jobb", raden
"47 jobb med enkel ansökan. 730 annonser finns totalt." Toggle av → 100 kort utan nytt anrop.
`document.scrollWidth` 375 = viewport (var 492). Femte fliken nåbar via remsan. Planterad v2-modell
→ banner + `sokt.model.v1.trasig` med originalet intakt. Rapportfliken 2026-07-28 → 1–31 juli,
ingen deadline-rad (fönstret stängt) — precis som avsett.

### Beslut (med alternativ)
- **Kurerad yrkeslista, inte typeahead eller brute force.** JobTechs `/complete` viker inte heller
  diakriter (testat: `underskoterska` → tom, `undersk` → träff), så den kan inte rädda den vanligaste
  felstavningen. Listan är deterministisk, kostar noll anrop och blir yrkesväljaren senare.
- **Kryssrutan "Bara enkel ansökan" står kvar PÅ.** Granskningen ville ha den av (den döljer ~74 %
  av annonserna). Kritikern hade rätt: filtret ÄR produkten — utan det möter deltagaren
  Workbuster-/Teamtailor-formulär hen inte kan slutföra, och lär sig på ett möte att appen inte
  fungerar. Kompromissen är siffror på kryssrutan och en väg ut ur det tomma läget.
- **Säkerhetskopia före export/import.** Granskningen ville bygga import/export först. Den hjälper
  bara den som redan hade tagit en kopia — alltså inte den som drabbas. En rad i `load()` räddar
  alla; import/export ligger kvar som nästa steg.
- **Perioden ligger i report/, inte i vyerna.** `currentMonthRange()` var kopierad i två vyer med
  samma fel i båda. Regeln är domänlogik och testas som sådan.

### Byggs INTE (medvetet bortvalt efter kritiken)
- Slå av "enkel ansökan" som default; automatisk fallback-stege som muterar sökningen i tysthet;
  filterberget (geo-radie, län, distans, deltid-%, publicerad-efter); print-stylesheet i stället för
  jsPDF (html2canvas/dompurify laddas aldrig ner i verkligheten — 777 kB-siffran var fel, och
  ett-tapps-PDF är bättre på Android); hela annonstexten i appen; femstegs statuspipeline;
  CV-matchningspoäng för deltagaren; paginering.
- **Aldrig höja `SCHEMA_VERSION` innan `migrate()` finns.**

### Nästa (vecka 2–3, i ordning)
Manuell "Lägg till ansökan" (idag går bara jobb hittade i Sökt att logga — rapporten blir ofullständig
och det är ett efterlevnadsproblem, inte en saknad finess) → applied-markering + dubblettvarning +
synlig bekräftelse + koppla in `undo()` som "Ångra" → `navigator.storage.persist()` + export/import
med CV-blobben → PWA-manifest, QR-onboarding och ett coach-manus → minimal telemetri (idag går det
inte att skilja "inga användare" från "tyst dataförlust").

## 2026-07-08 — Milestone 11: PDF-export av aktivitetsrapporten

### Byggt
- **`ui/reportPdf.ts`** — `buildReportPdf(rows, start, end)` med jsPDF (MIT, lazy-laddad). Blocklayout (två rader per ansökan) som aldrig spränger sidbredden och paginerar rent; rubrik med period, antal och källa. Government-dokument → alltid svenska (som text/CSV), oberoende av UI-språk. `downloadReportPdf` triggar nedladdning.
- **Knapp "Ladda ner PDF"** i ReportView bredvid CSV. Lazy `import('./reportPdf')` så huvudbundeln förblir 84 kB gzip (jsPDF 130 kB laddas bara vid klick).
- Test: giltig PDF (`%PDF-`, byte-storlek), sidbrytning vid många rader, tom period kraschar inte.

### Beslut
- **PDF-rendering i ui-lagret, inte report/.** Den rena rapportderiveringen (`activityReport`) ligger kvar i report/; jsPDF är en render-/UI-sak. Blocklayout valdes framför bred tabell för robusthet mot långa titlar/arbetsgivare och ren paginering.

## 2026-07-08 — Milestone 10: Fler jobbkällor (JobTech JobAd Links)

### Byggt
- **Andra sanktionerade källan.** `services/joblinks.ts` mot JobTech JobAd Links (`links.api.jobtechdev.se/joblinks`) — officiell AF-öppen-data som länkar annonser från andra svenska jobbsajter (ingenjorsjobb.se, ledigajobb.se, studentjob.se, offentligajobb.se m.fl.). Ingen skrapning.
- **Ren mapper med dubblettfiltrering.** `jobs/mapJobLinksAd.ts` släpper igenom bara annonser UTAN arbetsformedlingen.se-länk (resten är dubbletter av Platsbanken-flödet) och länklösa annonser. `Job.source` union: `'platsbanken' | 'joblinks'`. Testad.
- **Egen UI-sektion.** Externa jobb visas i en hopfällbar sektion under huvudträffarna, med källmärkning (host som `tag-source`) och en tydlig not: ansökan sker på deras sajt, omfattas inte av "enkel ansökan". Andra källan hämtas parallellt och dess fel bryter aldrig huvudsökningen. i18n sv/ar/so.

### Beslut (med alternativ)
- **JobAd Links, inte scraping/andra API:er.** Användaren frågade om alla jobb bara kom från Platsbanken. JobAd Links är JobTechs officiella aggregat av externa annonser — samma öppna data-familj, tillåtet enligt reglerna. Alternativ: skrapa jobbsajter (förbjudet) eller integrera varje sajts API (finns inte/otillåtet). Mätt unik andel (ej AF): ~0–7 % för lokalvårdare/diskare, 10–17 % för säljare/systemutvecklare — värdefullt främst för tjänstemannayrken.
- **Länk-annonser är aldrig "enkel ansökan".** De saknar e-postkanal (bara extern länk), så de hamnar i egen sektion, inte i huvudlistan, och krockar inte med namn+CV+brev-löftet.

## Slutstatus 2026-07-07
M0–M9 byggda, testade (64 tester), verifierade i webbläsare mot riktiga API:t, mergade till main via en PR per milstolpe. Produkten uppfyller BUILD_SPECs Definition of Done och GOALS M0–M2 samt de backend-oberoende delarna av M3. Återstående punkter dokumenterade ovan.

## 2026-07-07 — Milestone 9: JobStream-freshness (lokal cache)

### Byggt
- **`jobs/freshness.ts`** (ren, testad) — `CachedSearch`-typ + `minutesAgo`.
- **Freshness-cache** — senaste lyckade sökningen (resultat + filter + tidsstämpel) sparas i `sokt.lastsearch.v1`, återställs på nästa öppning (offline inkluderat), med "Senast hämtad …". Rensas vid deleteAll. Lokal tolkning av "JobStream mirror for freshness"; äkta mirror kräver backend (se NEEDS-DECISION).

## 2026-07-07 — Milestone 8: AI-brev (provider + valfri egen nyckel)

### Byggt
- **`apply/letterProvider.ts`** (ren, testad) — `chooseProvider(key)`: anthropic om nyckel finns, annars deterministic (default).
- **`services/letterAi.ts`** — Anthropic-anrop (browser-direct, modell claude-haiku-4-5) som förbättrar brevet. Endast brevinnehåll, aldrig rapportfält.
- **AI-nyckel i profil** — valfri, sparas lokalt (`sokt.aikey.v1`), UTESLUTS ur dataexporten, rensas vid deleteAll. "Förbättra med AI"-knapp i ansök-vyn; utan nyckel visas hint, deterministiskt brev fungerar alltid.
- i18n sv/ar/so.

### Beslut
18. **BYO-nyckel i browsern, deterministiskt som default.** Den lokala stacken har ingen backend/nyckel; äkta AI levereras via användarens egen Anthropic-nyckel (browser-direct-header). Deterministiskt brev är default och alltid gratis/offline. Verifierat med stubbat fetch (rätt endpoint/headers/modell/prompt, brevet uppdateras); skarp körning kräver riktig nyckel.

## 2026-07-07 — Milestone 7: Sparade sökningar — "nya sedan sist"

### Byggt
- **`newJobIds(currentIds, seenIds)`** (ren, testad) — lokala "alerts" utan backend: nya annons-id sedan sökningen senast kördes.
- **SavedSearch.seenJobIds** + store `markSearchSeen`. När en sparad sökning körs visas "N nya sedan sist" (eller inga), och sedda id sparas. i18n sv/ar/so.

## 2026-07-06 — Milestone 6: Coach- och provideröversikt

### Byggt
- **`report/applicationStats.ts`** (ren, testad) — total, urvalsfrågor besvarade, per anställningsform, per ort (sorterad), per ISO-vecka. Robust isoWeek-algoritm (testad mot årsskifte).
- **Översikt-flik** — statistikkort + stapellistor, byggd ovanpå activityReport (härleds enbart ur Application). Att gå igenom med coach/provider. i18n sv/ar/so.

# WORKLOG

## NEEDS-DECISION (löst)
- **Supabase inför M1 → körs helt lokalt.** Beslut 2026-07-03: användarens Supabase-projekt är fullt, så M1 byggs på den lokala stacken (localStorage + IndexedDB) bakom samma `StoragePort`. Auth utgår; en profil per webbläsare. GDPR-konsekvens: personuppgifter lämnar aldrig enheten, överförs aldrig till en server, och kan exporteras/raderas helt av användaren. "Kryptering i vila" hanteras av OS/webbläsarens egen lagring — äkta applikationskryptering kräver en backend-nyckel och skjuts till en framtida Supabase-migrering. Detta är ärligt dokumenterat i UI:t (samtyckestexten).

## 2026-07-06 — Milestone 5: Apply-hjälp (prefill/streamline)

### Byggt
- **`apply/applicantFields.ts`** (ren, testad) — ordnad lista av kopierbara uppgifter (namn, e-post, telefon, adress, ort, födelseår); tomma fält utelämnas.
- **Kopiera-panel i ansök-vyn** — "Dina uppgifter (klicka för att kopiera)", varje fält en klick-att-kopiera-chip. Streamline enligt BUILD_SPEC pkt 3 (prepares/prefills), aldrig auto-submit.
- **Födelseår** i profilen (efterfrågas ofta av externa formulär, t.ex. Ponty).
- i18n sv/ar/so.

## 2026-07-06 — Milestone 4: "Enkel ansökan"-filter

### Byggt
- **`jobs/simpleApply.ts`** (ren, testad) — `isSimpleApply(job) = kanal är e-post`. E-postansökan kräver bara namn + CV + brev; url-kanal går till externt formulär (t.ex. Ponty) vars fält vi inte kan se utan att skrapa (förbjudet), så det utesluts.
- **Standard-på-filter i Jobb-vyn** — kryssrutan "Bara enkel ansökan" är förvald. I det läget hämtas API:ts maxsida (100) och listan filtreras till e-postjobb; ärlig räknare "X enkla ansökningar (av Y annonser)". Kan stängas av för full lista. Tomt-läge när inga enkla finns. i18n sv/ar/so.

### Beslut (med alternativ)
16. **"Enkel ansökan" = e-postkanal, avgjort via JobTech-data, inte skrapning.** Användaren vill bara se jobb där det räcker med namn/CV/brev. Vi kan inte inspektera ett externt ansökningsformulär utan att skrapa (hård regel), så vi använder annonsens egen sanktionerade kanal: e-post = enkelt; url/unknown = uteslut. Alternativ: (a) skrapa formulären och räkna fält — förbjudet och ömtåligt; (b) inkludera url om domänen ser "enkel" ut — gissning, "nästan rätt"-fällan. Förkastade.
17. **Filtret är på som standard.** Användaren var tydlig: inga andra jobb. Kryssruta låter den som vill se allt stänga av. Hämtar limit 100 i enkelt läge så tillräckligt många e-postjobb visas (mätt: ~40/100 för lokalvårdare, ~29 diskare, ~44 personlig assistent, ~11 lagerarbetare).

## 2026-07-05 — Milestone 3: Flerspråk (sv/ar/so)

### Byggt
- **i18n-modul** — `i18n/translations.ts` (ren): ordbok för svenska, arabiska, somaliska; `translate(lang, key, params)` med `{param}`-interpolation och fallback (lang → sv → nyckel); `dirFor` (rtl endast arabiska); `uiEmploymentTypeLabel`/`uiSurveyLabel` för skärm. Testad.
- **Språk i store** — `lang`/`setLang`, persist i `sokt.lang.v1` (default sv). `useT`-hook.
- **RTL** — `App` sätter `document.documentElement.dir/lang`; CSS speglar tabbar, tabelljustering och textriktning för arabiska.
- **Alla vyer översatta** — App, Jobs (inkl. ansök-panel), Profile (samtycke/CV/data/profil), Applications, Report. Språkväljare i headern.

### Beslut (med alternativ)
13. **AF-rapportexporten förblir alltid svensk.** `report/`-modulens text/CSV (myndighetsdokument till Arbetsförmedlingen) behåller svenska etiketter via `employmentTypeLabel`/`surveyLabel`. Skärmtabellerna använder separata `uiEmploymentTypeLabel`/`uiSurveyLabel` i UI-språket. Alternativ: översätt exporten — förkastat, AF förväntar sig svenska.
14. **Språk utanför AF-modellen, rensas inte vid radera-allt.** Språk är en UI-preferens, inte personuppgift; egen localStorage-nyckel, överlever `deleteAll`.
15. **`translate` importerar `EmploymentType` från model — tillåtet.** i18n är UI-lagernära; beroenderegeln förbjuder bara model/jobs/report/apply att importera uppåt. i18n importeras aldrig av de rena modulerna.

### Kvalitetsgrindar
- typecheck ✅, lint ✅, 51 tester ✅, build ✅. Verifierat i webbläsare: byte sv↔ar↔so, RTL-spegling för arabiska, persistens, AF-export förblir svensk.

## 2026-07-05 — Milestone 2: Fas 2 (delvis, lokal stack)

### Byggt
- **Taxonomibaserad titelmappning** — `jobs/taxonomy.ts` (ren, testad) läser annonsens occupation/occupation_group/occupation_field till `Job.taxonomy`, och `canonicalOccupation` väljer mest specifika yrke, annars rubriken. Visas som tagg i jobbkorten när det skiljer sig från rubriken.
- **Deterministiskt per-jobb-anpassat brev** — `apply/tailorLetter.ts` (ren, testad). Om grundbrevet har platshållare ({tjänst}/{arbetsgivare}/{ort}/{namn}/{yrke}) ersätts bara de (respekterar användarens struktur), annars omsluts brevet med hälsning/inledning/signatur byggd av jobb + profil. Redigerbart i ansök-panelen, kopierbart, prefyller e-postkanalens body. Unicode-säker token-regex (\w matchar inte ä/ö).
- **Sparade sökningar** — `jobs/savedSearch.ts` (ren, testad summary), lagrade i separat localStorage-nyckel, laddade i storen, inkluderade i `exportData`, rensade vid `deleteAll`. Chips överst i Jobb-vyn, klick återkör.

### Beslut (med alternativ)
10. **Job-typen utökad med `taxonomy` (planerad M2-utökning, ej drift).** GOALS M2 kräver taxonomibaserad titelmappning; att bära taxonomin på Job är den rena platsen. Invarianterna hålls: rapportfält härleds fortfarande enbart ur Application. Alternativ: separat sidostruktur — förkastat, taxonomin hör till jobbet.
11. **AI-brev → deterministiskt brev nu, ren söm för Anthropic senare.** Riktig AI-anpassning kräver Anthropic-API bakom en backend; den lokala byggnaden har ingen nyckel (Max-abonnemang, ingen ANTHROPIC_API_KEY). Deterministisk mall/token-ersättning ger per-jobb-brev gratis och offline (free-over-paid). `tailorLetter` är synkron och ren; byt anropet mot ett async backend-anrop när nyckel finns. Rapportfält rörs aldrig.
12. **Sparade sökningar utanför AF-modellen.** De är inte rapportdata, så de ligger i egen localStorage-nyckel (som samtycke/CV) men inkluderas i GDPR-exporten. Alternativ: lägg i PersistedModel — skulle kräva schemaversion-migrering utan tydlig vinst.

### Ej byggt i denna omgång (kräver backend/auth — rapporterat)
- **AI-brev via Anthropic** — kräver backend + nyckel. Söm finns (se ovan).
- **JobStream lokal mirror** — kräver persistens/backend för att hålla en färsk spegel; JobSearch ger redan färska annonser.
- **Coach- och providervy för Rusta och matcha** — kräver multi-user/auth (Supabase); meningslös utan inloggning lokalt.
- **Flerspråk (svenska/arabiska/somaliska)** — stor i18n-yta; separat omgång.
- **Alerts på sparade sökningar** — kräver bakgrundskörning/backend.

### Kvalitetsgrindar
- typecheck ✅, lint ✅, 46 tester ✅, build ✅. Verifierat end-to-end i webbläsare mot riktiga API:t (taxonomitagg, sparad sökning, anpassat brev, mailto-prefyllning).

## 2026-07-03 — Milestone 1: MVP (lokal stack)

### Byggt
- **Jobbfilter** — yrke (fritext → `q`), ort (kommun-taxonomi → `municipality`-concept-id, kontroll ej fritextgissning), anställningsform Heltid/Deltid (`worktime-extent`-concept-id). Alla via officiella API-parametrar, korrekt totalantal.
- **Kommun-taxonomi** — 290 kommuner buntade statiskt från JobTech Taxonomy (`src/jobs/municipalities.ts`), genererade en gång, inga runtime-anrop.
- **Profil** — CV-uppladdning (PDF) med textextraktion (pdfjs-dist, Apache-2.0), lagrad i IndexedDB; personuppgifter (telefon, adress, ort); grundbrev. Nedladdningsbar.
- **Samtycke** — samtyckesgrind innan personuppgifter sparas, med ärlig lokal-lagring-text.
- **GDPR** — exportera all data (JSON), radera all data (profil, ansökningar, CV).
- **Ansökningslogg** — radera enskild ansökan.

### Beslut (med alternativ)
7. **Ort som kontroll, inte fritext.** Kommun-taxonomin (290, ändlig mängd) buntas och ort väljs från lista → concept-id → exakt API-filter. Alternativ: fritext i `q` — förkastat, fuzzy och missar/blandar träffar (langsikt: kontroller före parsers för ändliga mängder).
8. **Anställningsform-filter: Heltid/Deltid via `worktime-extent`.** Timanställd utelämnas ur *sökfiltret* (fångas ändå exakt vid ansökan från annonsen) eftersom det saknar en ren worktime-extent-motsvarighet; att gissa det client-side vore "nästan rätt"-fällan.
9. **CV i IndexedDB, inte localStorage.** En PDF spränger localStorages ~5MB. IndexedDB bakom en `FileStore`-port; `cvFileRef` pekar på nyckeln.

## 2026-07-03 — Milestone 0: walking skeleton

### Byggt
- Scaffold: Vite + React 19 + TypeScript, oxlint, Vitest, GitHub Actions CI (typecheck, lint, test, build).
- `src/model/` — Job, Profile, Application exakt enligt ARCHITECTURE.md, versionerad serialisering (schemaVersion 1) med round-trip-test.
- `src/jobs/` — mappning av JobTech JobSearch-annonser till Job, testad mot en verklig API-fixture (2026-07-03). Regler: Behovs-/timanställning → `timanstalld` (vinner över arbetstidsomfattning), annars Heltid/Deltid från `working_hours_type`, annars `unknown`. Kanal: url före e-post, annars `unknown`.
- `src/report/` — `activityReport(applications, periodStart, periodEnd)` ren derivering av Application-poster (endast `status: 'sent'`, inklusiva gränser, sorterad på datum) plus text- och CSV-export. Testad.
- `src/apply/` — `buildApplication(job, input)` bygger Application-posten deterministiskt; kräver explicit anställningsform/ort när annonsen saknar dem, validerar ISO-datum. Id skickas in av anroparen så modulen förblir ren. Testad.
- `src/services/jobtech.ts` — JobSearch-klient (enda tillåtna jobbkällan), `src/services/storage.ts` — StoragePort med localStorage-adapter, round-trip-testad mot en injicerad fake.
- `src/app/` — Zustand-store; alla ändringar går genom kommandon med apply/invert (testade), varje kommando persisterar modellen via StoragePort.
- `src/ui/` — flikar Jobb / Profil / Ansökningar / Aktivitetsrapport. Ansök-panelen öppnar annonsens sanktionerade kanal (url/e-post) och loggar ansökan med alla sex AF-fälten. Rapportvyn: periodval, kopiera som text, ladda ner CSV. CC-BY-SA-attribution i sidfoten.
- `src/architecture.test.ts` — beroenderegeln (model/jobs/report/apply importerar aldrig ui/render/services/app) körs som test.

### Beslut (med alternativ)
1. **Persistens i M0: localStorage-adapter bakom `StoragePort`, inte Supabase.** Det finns inget Supabase-projekt/nycklar ännu, och GOALS M0 kräver bara att persistensen round-trippar. Alternativ: (a) skapa Supabase-projekt nu — kräver kontouppgifter, blockerar; (b) mocka Supabase-klienten — testar ingenting verkligt. Porten är designad så att Supabase-adaptern i M1 är en drop-in. **NEEDS-DECISION (ej blockerande): Supabase-projekt behöver skapas inför M1.**
2. **JobTech utan API-nyckel.** JobSearch svarar utan nyckel (verifierat 2026-07-03). Ingen nyckel i klienten; om rate limiting blir ett problem läggs nyckel i backend-proxy senare.
3. **Anställningsform-mappning:** `Behovsanställning`/`Timanställning` → timanställd har företräde framför Heltid/Deltid, eftersom AF-rapportens fält avser anställningsform snarare än omfattning. Alternativ: alltid ta working_hours_type — förkastat, en behovsanställd deltidare rapporteras som timanställd hos AF.
4. **Ort-fältet:** annonser kan sakna kommun (t.ex. distansjobb). `buildApplication` kräver då att användaren anger ort vid ansökan i stället för att gissa.
5. **CSV med semikolon och BOM** — svensk Excel-konvention.
6. **Id-generering (`crypto.randomUUID`) sker i UI-lagret**, inte i rena moduler, så apply/model förblir deterministiska och testbara.

### Kvalitetsgrindar
- `npm run typecheck` ✅, `npm run lint` ✅, `npm test` ✅ (se commit), `npm run build` ✅.

### Nästa
- M1: jobbfeed med riktiga filter (ort/yrke/anställningsform via API-parametrar), CV-uppladdning + parsning, Supabase-adapter + auth, GDPR-grunder (samtycke, export, radera).
