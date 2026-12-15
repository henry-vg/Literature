import "@fontsource-variable/inter";
import "@fontsource-variable/literata/opsz.css";
import "@fontsource-variable/newsreader/opsz.css";
import CssBaseline from "@mui/material/CssBaseline";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import { ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  isRouteErrorResponse,
  Links,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteError,
} from "react-router";
import { language } from "./i18n";
import NotFoundPage from "./NotFoundPage";
import SiteFrame from "./SiteFrame";
import StatusPage from "./StatusPage";
import { theme } from "./theme";
import "./styles.css";

const appearance = {
  defaultMode: "system",
  modeStorageKey: "henry-galletto-appearance",
  colorSchemeStorageKey: "henry-galletto-color-scheme",
} as const;

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <Links />
      </head>
      <body>
        <InitColorSchemeScript attribute="data" {...appearance} />
        <ThemeProvider theme={theme} {...appearance}>
          <CssBaseline enableColorScheme />
          <SiteFrame>{children}</SiteFrame>
        </ThemeProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function HydrateFallback() {
  return <NotFoundPage />;
}

export function ErrorBoundary() {
  const { t } = useTranslation();
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }
  return (
    <StatusPage
      title={t("error.title")}
      description={t("error.description")}
      linkTo="/"
      linkLabel={t("notFound.back")}
    />
  );
}
