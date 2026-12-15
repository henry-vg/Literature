import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import coast from "../../assets/coast.webp";
import { recordDate, recordDistance } from "./recordFormatting";
import RecordsError from "./RecordsError";
import { useFieldRecords } from "./useFieldRecords";
import "./field-record-page.css";

export default function FieldRecordPage() {
  const { t, i18n } = useTranslation();
  const { recordId } = useParams();
  const { state, retry } = useFieldRecords();
  const locale = i18n.resolvedLanguage;
  const record =
    state.status === "ready"
      ? state.records.find((entry) => entry.id === recordId)
      : undefined;
  const missing = state.status === "ready" && !record;
  const title = record
    ? t("recordDetail.title", {
        kind: t(`records.kind.${record.kind}`),
        id: record.id,
      })
    : missing
      ? t("recordDetail.notFound")
      : t("records.title");
  const description = record
    ? t(`recordDetail.kindNotes.${record.kind}`)
    : missing
      ? t("recordDetail.notFoundDescription")
      : t("pageDescription");

  return (
    <main className="record-page" tabIndex={-1} aria-labelledby="record-title">
      <title>{t("pageTitle", { page: title, journal: t("siteTitle") })}</title>
      <meta name="description" content={description} />
      {record ? (
        <article aria-labelledby="record-title">
          <header className="record-masthead">
            <div>
              <p className="eyebrow">
                <span aria-hidden="true" />
                {record.id}
              </p>
              <h1 id="record-title">{t(`records.kind.${record.kind}`)}</h1>
              <p className="record-deck">{description}</p>
            </div>
            <dl className="record-facts">
              <div>
                <dt>{t("recordDetail.date")}</dt>
                <dd>
                  <time dateTime={record.observedOn}>
                    {recordDate(locale, "long").format(
                      new Date(record.observedOn),
                    )}
                  </time>
                </dd>
              </div>
              <div>
                <dt>{t("recordDetail.distance")}</dt>
                <dd>{recordDistance(locale).format(record.distanceKm)}</dd>
              </div>
            </dl>
          </header>
          <figure className="record-panorama">
            <img
              src={coast}
              alt={t("hero.imageAlt")}
              width="1536"
              height="1024"
              fetchPriority="high"
            />
            <figcaption>{t("recordDetail.photoCaption")}</figcaption>
          </figure>
        </article>
      ) : (
        <div className="page-status">
          <h1 id="record-title">{title}</h1>
          {missing ? (
            <p>{description}</p>
          ) : state.status === "error" ? (
            <RecordsError retry={retry} />
          ) : (
            <p role="status">{t("records.loading")}</p>
          )}
        </div>
      )}
      <Link className="back-link" to="/#records">
        <span aria-hidden="true">←</span> {t("recordDetail.back")}
      </Link>
    </main>
  );
}
