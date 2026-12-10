import { useT } from "../i18n/useT";

// "✓ Rapporterad till AF 2026-12-10". Datumet isoleras som vänster-till-höger:
// i arabiska (RTL) vänder bindestrecken annars på ordningen och 2026-12-10
// visas som 10-12-2026 (samma UAX#9-fälla som telefonnumren). Texten kring
// datumet kommer från översättningen, så ordföljden följer språket.
const MARK = "\u0001";

export function ReportedNote({
  date,
  className,
}: {
  date: string;
  className: string;
}) {
  const { t } = useT();
  const [before, after = ""] = t("reported.status", { date: MARK }).split(MARK);
  return (
    <p className={className}>
      ✓ {before}
      <bdi dir="ltr">{date}</bdi>
      {after}
    </p>
  );
}
