import Paper from "@mui/material/Paper";
import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { recordDate, recordDistance } from "./recordFormatting";
import RecordsError from "./RecordsError";
import { useFieldRecords } from "./useFieldRecords";
import "./field-records.css";

export default function FieldRecords() {
  const { t, i18n } = useTranslation();
  const { state, retry } = useFieldRecords();
  const section = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    // The loading state can be too short to scroll the section into place.
    if (
      state.status !== "loading" &&
      document.activeElement === section.current
    ) {
      section.current?.scrollIntoView();
    }
  }, [state.status]);
  const date = recordDate(i18n.resolvedLanguage, "medium");
  const distance = recordDistance(i18n.resolvedLanguage);
  const count = state.status === "ready" ? state.records.length : 0;

  return (
    <section
      ref={section}
      className="field-records"
      id="records"
      aria-labelledby="records-title"
      tabIndex={-1}
    >
      <div className="records-heading">
        <h2 id="records-title">{t("records.title")}</h2>
        <p className="records-status" role="status">
          {state.status === "loading" && t("records.loading")}
          {state.status === "ready" &&
            (count === 0 ? t("records.empty") : t("records.count", { count }))}
        </p>
      </div>

      {state.status === "error" && <RecordsError retry={retry} />}

      {state.status === "ready" && count > 0 && (
        <Paper
          component="ul"
          variant="outlined"
          className="records-list"
          role="list"
        >
          {state.records.map((record) => (
            <li className="record-row" key={record.id}>
              <Link
                className="record-link"
                to={`/records/${encodeURIComponent(record.id)}`}
              >
                <span className="record-id">{record.id}</span>
                <span className="record-kind">
                  {t(`records.kind.${record.kind}`)}
                </span>
                <time dateTime={record.observedOn}>
                  {date.format(new Date(record.observedOn))}
                </time>
                <span className="record-distance">
                  {distance.format(record.distanceKm)}
                  <span className="record-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </Paper>
      )}
    </section>
  );
}
