import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import AppearanceToggle from "./AppearanceToggle";
import BackToTop from "./BackToTop";
import { LoadingBarProvider } from "./LoadingBar";

export default function SiteFrame({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.getElementById("content")?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <LoadingBarProvider>
      <div className="site">
        <header className="masthead">
          <Link className="wordmark" to="/">
            <span className="brand-mark" aria-hidden="true" />
            <span className="wordmark-type">
              <span className="wordmark-name">
                <SmallCapitals text={t("site.title")} />
              </span>
              <span className="wordmark-tagline">{t("site.tagline")}</span>
            </span>
          </Link>
          <AppearanceToggle />
        </header>
        <main id="content" className="site-content" tabIndex={-1}>
          {children}
        </main>
        <BackToTop />
      </div>
    </LoadingBarProvider>
  );
}

function SmallCapitals({ text }: { text: string }) {
  return text.split(/(\s+)/).map((part, index) =>
    part.trim() === "" ? (
      part
    ) : (
      <Fragment key={index}>
        {part[0]}
        <span className="small-capitals">{part.slice(1)}</span>
      </Fragment>
    ),
  );
}
