import { useState } from "react";
import { useSoktStore } from "../app/store";
import { useT } from "../i18n/useT";
import { CopyCell } from "./CopyCell";
import { ReportedNote } from "./ReportedNote";
import { uiEmploymentTypeLabel, uiSurveyLabel } from "../i18n/translations";
import {
  activityReport,
  reportToCsv,
  reportToText,
  subsetFileSuffix,
  unreportedIds,
  visibleRows,
} from "../report/activityReport";
import {
  daysUntilDeadline,
  isReportingWindow,
  reportPeriod,
  todayIso,
} from "../report/periods";
import { setReportedCommand } from "../app/commands";

export function ReportView() {
  const applications = useSoktStore((s) => s.applications);
  const execute = useSoktStore((s) => s.execute);
  const setNotice = useSoktStore((s) => s.setNotice);
  const { t, lang } = useT();
  // AF's report is filed the 1st to the 14th and covers the PREVIOUS month —
  // so during the reporting window that is the period to open on.
  const now = new Date();
  const [initial] = useState(() => reportPeriod(now));
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const inWindow = isReportingWindow(now);
  const daysLeft = daysUntilDeadline(now);

  // Standard: visa ALLA. Rapporten är ett underlag och inget får försvinna
  // tyst — att dölja de redan rapporterade är ett uttryckligt val som vyn
  // säger högt. `shown` styr tabell, kopiera, CSV och PDF på en gång.
  const [onlyUnreported, setOnlyUnreported] = useState(false);
  const rows = activityReport(applications, start, end);
  const shown = visibleRows(rows, onlyUnreported);
  const hidden = rows.length - shown.length;
  const pendingIds = unreportedIds(rows);

  function markOne(id: string, reported: boolean) {
    execute(setReportedCommand([id], reported ? undefined : todayIso(new Date())));
    setNotice({
      key: reported ? "notice.reportedUnmarked" : "notice.reportedMarked",
      undoable: true,
    });
  }

  function markAll() {
    execute(setReportedCommand(pendingIds, todayIso(new Date())));
    setNotice({ key: "notice.reportedAllMarked", undoable: true });
  }

  async function copyText() {
    // The official AF report export stays Swedish regardless of UI language.
    // Urklipp kan nekas (behörighet, äldre webbläsare) — ett tyst fel såg
    // exakt ut som ett lyckat kopierande. Säg det och ge en väg framåt.
    try {
      await navigator.clipboard.writeText(reportToText(shown, hidden));
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  }

  function downloadCsv() {
    const blob = new Blob([`﻿${reportToCsv(shown, hidden)}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aktivitetsrapport-${start}--${end}${subsetFileSuffix(hidden)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <p className="muted">{t("report.intro")}</p>
      {inWindow && (
        <p className="deadline">
          {daysLeft > 0
            ? t("report.deadline", { n: daysLeft })
            : t("report.deadlineLastDay")}
        </p>
      )}
      <div className="period-row">
        <label>
          {t("report.from")}
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          {t("report.to")}
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
        <button type="button" onClick={copyText} disabled={shown.length === 0}>
          {copied ? t("report.copied") : t("report.copy")}
        </button>
        {/* En primär handling per yta: kopiera är vägen in i AF:s formulär,
            filformaten är alternativ. */}
        <button
          type="button"
          className="ghost"
          onClick={downloadCsv}
          disabled={shown.length === 0}
        >
          {t("report.downloadCsv")}
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            // jsPDF is large; load it only when a PDF is actually requested.
            void import("./reportPdf").then((m) =>
              m.downloadReportPdf(shown, start, end, hidden),
            );
          }}
          disabled={shown.length === 0}
        >
          {t("report.downloadPdf")}
        </button>
      </div>
      {copyFailed && <p className="error">{t("copy.failed")}</p>}
      {rows.length > 0 && (
        <div className="report-tools">
          {pendingIds.length > 0 && (
            <button type="button" className="mark-btn" onClick={markAll}>
              {pendingIds.length === 1
                ? t("report.markOne")
                : t("report.markAll", { n: pendingIds.length })}
            </button>
          )}
          <label className="checkbox report-filter-toggle">
            <input
              type="checkbox"
              checked={onlyUnreported}
              onChange={(e) => setOnlyUnreported(e.target.checked)}
            />
            {t("report.onlyUnreported")}
          </label>
          {hidden > 0 && (
            <p className="muted report-hidden" role="status">
              {hidden === 1
                ? t("report.hiddenReportedOne")
                : t("report.hiddenReported", { n: hidden })}
            </p>
          )}
        </div>
      )}
      {rows.length === 0 ? (
        <p className="muted">{t("report.emptyPeriod")}</p>
      ) : shown.length === 0 ? (
        <p className="muted">{t("report.allReportedNothing")}</p>
      ) : (
        // The wrapper scrolls, not the page — a six-column table is wider than
        // a phone screen.
        <div className="table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                {/* Markera-kolumnen står FÖRST: vid 375 px hamnade den sist,
                    utanför skärmen (x=713 i en 884 px bred tabell). */}
                <th className="mark-col">
                  <span aria-hidden="true">✓</span>
                  <span className="sr-only">{t("table.reported")}</span>
                </th>
                <th>{t("table.jobTitle")}</th>
                <th>{t("table.employer")}</th>
                <th>{t("table.employmentType")}</th>
                <th>{t("table.date")}</th>
                <th>{t("table.survey")}</th>
                <th>{t("table.ort")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr
                  key={r.id}
                  className={r.reportedAt ? "row-reported" : undefined}
                >
                  {/* Varje fält kopieras för sig: i AF:s Mina sidor fylls
                      rutorna i en och en. */}
                  <td className="mark-col">
                    <button
                      type="button"
                      className={
                        r.reportedAt ? "mark-box mark-box-on" : "mark-box"
                      }
                      onClick={() => markOne(r.id, Boolean(r.reportedAt))}
                      aria-label={t(
                        r.reportedAt
                          ? "reported.unmarkAria"
                          : "reported.markAria",
                        { title: r.jobTitle },
                      )}
                    >
                      <span aria-hidden="true">{r.reportedAt ? "✓" : ""}</span>
                    </button>
                  </td>
                  <td>
                    <CopyCell value={r.jobTitle} />
                    {r.reportedAt && (
                      <ReportedNote
                        className="reported-note"
                        date={r.reportedAt}
                      />
                    )}
                  </td>
                  <td>
                    <CopyCell value={r.employerName} />
                  </td>
                  <td>
                    <CopyCell
                      value={uiEmploymentTypeLabel(lang, r.employmentType)}
                    />
                  </td>
                  <td className="nowrap">
                    <CopyCell value={r.appliedAt} />
                  </td>
                  <td>
                    <CopyCell value={uiSurveyLabel(lang, r.surveyAnswered)} />
                  </td>
                  <td>
                    <CopyCell value={r.municipality} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
