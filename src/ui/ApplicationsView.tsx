import { useState } from "react";
import type { FormEvent } from "react";
import { useSoktStore } from "../app/store";
import {
  addApplicationCommand,
  removeApplicationCommand,
  setReportedCommand,
} from "../app/commands";
import {
  buildManualApplication,
  validateManualApply,
} from "../apply/buildManualApplication";
import type {
  ManualApplyInput,
  ManualField,
} from "../apply/buildManualApplication";
import { findDuplicate } from "../apply/duplicates";
import {
  NO_FILTER,
  applicationMonths,
  countFor,
  filterApplications,
  isReported,
  sortNewestFirst,
} from "../report/applicationList";
import type { ListFilter, StatusFilter } from "../report/applicationList";
import { CopyCell } from "./CopyCell";
import { ReportedNote } from "./ReportedNote";
import { cleanJobTitle } from "../report/jobTitle";
import { todayIso } from "../report/periods";
import { useT } from "../i18n/useT";
import type { Application, EmploymentType } from "../model/types";
import type { Lang } from "../i18n/translations";
import { uiEmploymentTypeLabel, uiSurveyLabel } from "../i18n/translations";

// An application made outside Sökt — on the spot, over the phone, from a tip,
// from an ad found somewhere else. Without this the activity report only covers
// the applications that happened to go through this app's search box, and a
// report that omits the rest is an incomplete legal document.
function ManualApplyForm({ onDone }: { onDone: () => void }) {
  const execute = useSoktStore((s) => s.execute);
  const setNotice = useSoktStore((s) => s.setNotice);
  const applications = useSoktStore((s) => s.applications);
  const profile = useSoktStore((s) => s.profile);
  const { t } = useT();
  const [jobTitle, setJobTitle] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">("");
  const [appliedAt, setAppliedAt] = useState(() => todayIso(new Date()));
  const [municipality, setMunicipality] = useState(profile?.details.ort ?? "");
  const [surveyAnswered, setSurveyAnswered] = useState(false);
  const [missing, setMissing] = useState<ManualField[]>([]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const input: ManualApplyInput = {
      id: crypto.randomUUID(),
      jobTitle,
      employerName,
      employmentType,
      appliedAt,
      surveyAnswered,
      municipality,
    };
    const problems = validateManualApply(input);
    setMissing(problems);
    if (problems.length > 0) return;
    execute(addApplicationCommand(buildManualApplication(input)));
    setNotice({ key: "notice.logged", undoable: true });
    onDone();
  }

  const duplicate = findDuplicate(applications, {
    jobTitle,
    employerName,
    appliedAt,
  });

  const fieldError = (field: ManualField) =>
    missing.includes(field) ? (
      <span className="error">{t("manual.required")}</span>
    ) : null;

  return (
    <form className="profile-form manual-form" onSubmit={submit}>
      <p className="muted">{t("manual.intro")}</p>
      <label className="full">
        {t("table.jobTitle")}
        <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
        {fieldError("jobTitle")}
      </label>
      <label className="full">
        {t("table.employer")}
        <input
          value={employerName}
          onChange={(e) => setEmployerName(e.target.value)}
        />
        {fieldError("employerName")}
      </label>
      <div className="apply-fields">
        <label>
          {t("apply.employmentType")}
          <select
            value={employmentType}
            onChange={(e) =>
              setEmploymentType(e.target.value as EmploymentType | "")
            }
          >
            <option value="" disabled>
              {t("apply.choose")}
            </option>
            <option value="heltid">{t("employment.heltid")}</option>
            <option value="deltid">{t("employment.deltid")}</option>
            <option value="timanstalld">{t("employment.timanstalld")}</option>
          </select>
          {fieldError("employmentType")}
        </label>
        <label>
          {t("apply.date")}
          <input
            type="date"
            value={appliedAt}
            onChange={(e) => setAppliedAt(e.target.value)}
          />
          {fieldError("appliedAt")}
        </label>
        <label>
          {t("apply.ort")}
          <input
            value={municipality}
            onChange={(e) => setMunicipality(e.target.value)}
          />
          {fieldError("municipality")}
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={surveyAnswered}
            onChange={(e) => setSurveyAnswered(e.target.checked)}
          />
          {t("apply.surveyAnswered")}
        </label>
      </div>
      {duplicate && (
        <p className="warn">
          {t("apply.duplicate", { date: duplicate.appliedAt })}
        </p>
      )}
      <div className="button-row">
        <button type="submit">{t("manual.save")}</button>
        <button type="button" className="ghost" onClick={onDone}>
          {t("data.cancel")}
        </button>
      </div>
    </form>
  );
}

// "november 2026" / "نوفمبر 2026" / "Nofeembar 2026". Alltid västerländska
// siffror och gregoriansk kalender, så månaden stämmer med ISO-datumen på
// korten även i arabiska.
function monthLabel(lang: Lang, month: string): string {
  const [year, m] = month.split("-").map(Number);
  const locale = lang === "ar" ? "ar" : lang === "so" ? "so" : "sv-SE";
  try {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      calendar: "gregory",
      numberingSystem: "latn",
    }).format(new Date(year, m - 1, 1));
  } catch {
    return month;
  }
}

const STATUS_CHOICES: { value: StatusFilter; key: string }[] = [
  { value: "all", key: "apps.filterAll" },
  { value: "unreported", key: "apps.filterUnreported" },
  { value: "reported", key: "apps.filterReported" },
];

// Kompakt filter, inte en vägg: ett segment för status (synlig etikett) och en
// <select> för månad (bara månader som har ansökningar, nyaste först). Antalet
// bakom varje val är exakt det man får om man väljer det, med det andra
// filtret fasthållet. Mätt: 14 månader gav 512 px chips; nu en fast höjd.
function ApplicationFilters({
  applications,
  filter,
  onChange,
}: {
  applications: Application[];
  filter: ListFilter;
  onChange: (next: ListFilter) => void;
}) {
  const { t, lang } = useT();
  const months = applicationMonths(applications);
  return (
    <div className="app-filters">
      <div className="app-filter-field">
        <span className="app-filter-label" id="apps-status-label">
          {t("apps.filterStatusLabel")}
        </span>
        <div
          className="segmented"
          role="group"
          aria-labelledby="apps-status-label"
        >
          {STATUS_CHOICES.map((c) => (
            <button
              key={c.value}
              type="button"
              className="segment"
              aria-pressed={filter.status === c.value}
              onClick={() => onChange({ ...filter, status: c.value })}
            >
              {t(c.key)}
              <span className="filter-count">
                {countFor(applications, filter, { status: c.value })}
              </span>
            </button>
          ))}
        </div>
      </div>
      {months.length > 1 && (
        <label className="app-filter-field">
          <span className="app-filter-label">{t("apps.filterMonthLabel")}</span>
          <select
            className="app-month-select"
            value={filter.month}
            onChange={(e) => onChange({ ...filter, month: e.target.value })}
          >
            <option value="all">
              {t("apps.filterAllMonths")} (
              {countFor(applications, filter, { month: "all" })})
            </option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(lang, m)} (
                {countFor(applications, filter, { month: m })})
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

export function ApplicationsView() {
  const applications = useSoktStore((s) => s.applications);
  const execute = useSoktStore((s) => s.execute);
  const setNotice = useSoktStore((s) => s.setNotice);
  const { t, lang } = useT();
  const [adding, setAdding] = useState(false);
  const [rawFilter, setFilter] = useState<ListFilter>(NO_FILTER);
  // En vald månad som inte längre har ansökningar (den sista togs bort) ska
  // inte lämna en tom lista bakom ett osynligt val.
  const filter: ListFilter = applicationMonths(applications).includes(
    rawFilter.month,
  )
    ? rawFilter
    : { ...rawFilter, month: "all" };
  const visible = sortNewestFirst(filterApplications(applications, filter));

  // Deleting is one tap and stays that way — the way back is the undo offer,
  // not a confirmation dialog in front of every delete.
  function remove(id: string) {
    execute(removeApplicationCommand(id));
    setNotice({ key: "notice.removed", undoable: true });
  }

  // Markera/ångra går genom kommandot så lokal lagring OCH molnsynk tar det,
  // och Ångra i kvittot tar tillbaka exakt det som just gjordes.
  function toggleReported(a: Application) {
    if (isReported(a)) {
      execute(setReportedCommand([a.id], undefined));
      setNotice({ key: "notice.reportedUnmarked", undoable: true });
    } else {
      execute(setReportedCommand([a.id], todayIso(new Date())));
      setNotice({ key: "notice.reportedMarked", undoable: true });
    }
  }

  return (
    <section className="stack">
      {adding ? (
        <ManualApplyForm onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          className="link-button add-manual"
          onClick={() => setAdding(true)}
        >
          {t("manual.add")}
        </button>
      )}

      {applications.length > 0 && (
        <ApplicationFilters
          applications={applications}
          filter={filter}
          onChange={setFilter}
        />
      )}

      {applications.length === 0 ? (
        <p className="muted">{t("apps.empty")}</p>
      ) : visible.length === 0 ? (
        <div className="muted">
          <p>{t("apps.filterNone")}</p>
          <button
            type="button"
            className="link-button"
            onClick={() => setFilter(NO_FILTER)}
          >
            {t("apps.filterReset")}
          </button>
        </div>
      ) : (
        // Kort, inte tabell: åtta kolumner tvingade fram sidscroll på mobilen,
        // och rapportens tabellform finns kvar under Rapport-fliken där den
        // hör hemma. Samma Application-poster, bara en annan vy.
        <ul className="app-cards">
          {visible.map((a) => (
            <li
              key={a.id}
              className={
                isReported(a) ? "app-card app-card-reported" : "app-card"
              }
            >
              {/* Samma rena titel som i rapporten, och kopierbar: det är de
                  två fälten som skrivs in i Mina sidor. */}
              <div className="app-card-title">
                <CopyCell value={cleanJobTitle(a.jobTitle)} />
              </div>
              <div className="app-card-employer">
                <CopyCell value={a.employerName} />
              </div>
              <p className="app-card-meta">
                {a.appliedAt}
                {` · ${uiEmploymentTypeLabel(lang, a.employmentType)}`}
                {a.municipality && ` · ${a.municipality}`}
                {a.surveyAnswered &&
                  ` · ${t("table.survey")}: ${uiSurveyLabel(lang, true)}`}
              </p>
              {a.reportedAt && (
                // Orden, inte bara färgen: grönt ensamt säger inget till den
                // som inte ser färg.
                <ReportedNote
                  className="app-card-reported-note"
                  date={a.reportedAt}
                />
              )}
              <div className="app-card-actions">
                <button
                  type="button"
                  className={
                    isReported(a) ? "mark-btn mark-btn-on" : "mark-btn"
                  }
                  onClick={() => toggleReported(a)}
                  aria-label={t(
                    isReported(a) ? "reported.unmarkAria" : "reported.markAria",
                    { title: a.jobTitle },
                  )}
                >
                  {t(isReported(a) ? "reported.unmark" : "reported.mark")}
                </button>
                {a.jobUrl && (
                  <a href={a.jobUrl} target="_blank" rel="noreferrer">
                    {t("job.ad")}
                  </a>
                )}
                <button
                  type="button"
                  className="link-button danger-text"
                  onClick={() => remove(a.id)}
                  aria-label={t("apps.removeAria", { title: a.jobTitle })}
                >
                  {t("apps.remove")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
