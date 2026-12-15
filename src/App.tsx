import Button from "@mui/material/Button";
import { useLayoutEffect, useRef } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from "react-router";
import { Trans, useTranslation } from "react-i18next";
import coast from "./assets/coast.webp";
import FieldRecordPage from "./features/field-records/FieldRecordPage";
import FieldRecords from "./features/field-records/FieldRecords";
import Preferences from "./Preferences";

export default function App() {
  const { t } = useTranslation();

  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(location.pathname);
  const isHome = location.pathname === "/";

  useLayoutEffect(() => {
    const changedPage = previousPath.current !== location.pathname;
    const returningToRecords =
      changedPage && isHome && navigationType === "POP" && !location.hash;
    const targetId =
      location.hash.slice(1) || (returningToRecords ? "records" : "");
    previousPath.current = location.pathname;

    if (isHome && targetId) {
      const target = document.getElementById(targetId);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView();
    } else if (changedPage) {
      window.scrollTo(0, 0);
      document.querySelector("main")?.focus({ preventScroll: true });
    }
  }, [isHome, location.hash, location.pathname, navigationType]);

  return (
    <div className="site-shell" id="top">
      <header className="site-header">
        <Link
          className="wordmark"
          to={isHome ? "#top" : "/"}
          reloadDocument={isHome}
        >
          <span className="wordmark-mark" aria-hidden="true" />
          {t("siteTitle")}
        </Link>
        <div className="header-actions">
          {isHome && (
            <a className="header-link note-link" href="#note">
              {t("navigation.note")} <span aria-hidden="true">↓</span>
            </a>
          )}
          {isHome ? (
            <a className="header-link records-link" href="#records">
              {t("records.title")} <span aria-hidden="true">↓</span>
            </a>
          ) : (
            <Link className="header-link records-link" to="/#records">
              <span aria-hidden="true">←</span> {t("records.title")}
            </Link>
          )}
          <Preferences />
        </div>
      </header>

      <Routes>
        <Route index element={<HomePage />} />
        <Route path="records/:recordId" element={<FieldRecordPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <footer className="site-footer">
        <span>{t("siteTitle")}</span>
        <a href="#top">
          {t("navigation.backToTop")} <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </div>
  );
}

function HomePage() {
  const { t } = useTranslation();

  return (
    <main tabIndex={-1}>
      <title>{t("siteTitle")}</title>
      <meta name="description" content={t("pageDescription")} />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">
            <span aria-hidden="true" /> {t("hero.region")}
          </p>
          <h1 id="hero-title">
            <Trans
              t={t}
              i18nKey="hero.title"
              components={{ lineBreak: <br />, emphasis: <em /> }}
            />
          </h1>
          <p className="intro">{t("hero.intro")}</p>
          <Button
            variant="contained"
            href="#note"
            endIcon={<span aria-hidden="true">↓</span>}
          >
            {t("hero.readNote")}
          </Button>
        </div>

        <figure className="hero-figure">
          <img
            src={coast}
            alt={t("hero.imageAlt")}
            width="1536"
            height="1024"
            fetchPriority="high"
          />
          <figcaption>{t("hero.caption")}</figcaption>
        </figure>
      </section>

      <article
        className="field-note"
        id="note"
        aria-labelledby="note-title"
        tabIndex={-1}
      >
        <h2 id="note-title">{t("note.title")}</h2>
        <p>{t("note.body")}</p>
      </article>
      <FieldRecords />
    </main>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="page-status" tabIndex={-1}>
      <title>
        {t("pageTitle", { page: t("notFound.title"), journal: t("siteTitle") })}
      </title>
      <meta name="description" content={t("notFound.description")} />
      <h1>{t("notFound.title")}</h1>
      <p>{t("notFound.description")}</p>
      <Link className="back-link" to="/">
        <span aria-hidden="true">←</span> {t("notFound.back")}
      </Link>
    </main>
  );
}
