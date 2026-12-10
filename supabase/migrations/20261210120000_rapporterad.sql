-- ===================================================================
-- Sökt: "markerad som rapporterad till AF" per ansökan
-- ===================================================================
-- Deltagaren kan markera en ansökan som redan inskickad i aktivitets-
-- rapporten (hela kortet blir grönt i appen) så den inte skickas in en
-- andra gång. Datumet är det lokala kalenderdatumet då markeringen gjordes.
--
-- Valfri kolumn: NULL = inte rapporterad (alla befintliga rader). RLS och
-- GRANT på tabellen gäller automatiskt även den nya kolumnen.
--
-- KÖRS AV MAHAD. Appen tål att kolumnen saknas: tills migrationen körts
-- sparas ansökningar utan dem (PGRST204 fångas, nytt försök utan kolumnerna),
-- och markeringen finns då bara på enheten.
--
-- Idempotent.

-- reported_changed_at: epoch ms för SENASTE ändringen av markeringen (satt
-- både vid markering och avmarkering). Vid synk mellan enheter vinner den
-- senaste ändringen, så en borttagen markering inte återinförs av en gammal
-- kopia.
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS reported_at date,
  ADD COLUMN IF NOT EXISTS reported_changed_at bigint;
