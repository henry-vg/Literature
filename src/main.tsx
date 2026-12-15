import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import { i18n, i18nReady } from "./i18n";
import { theme } from "./theme";
import "./styles.css";

async function renderApp() {
  await i18nReady;

  const root = createRoot(document.getElementById("root")!);

  try {
    if (import.meta.env.DEV && import.meta.env.VITE_API_MODE === "mock") {
      const [{ setupWorker }, { handlers }] = await Promise.all([
        import("msw/browser"),
        import("./mocks/handlers"),
      ]);
      await setupWorker(...handlers).start({ onUnhandledFrame: "bypass" });
    }
  } catch (error) {
    console.error(error);
    root.render(
      <>
        <title>{i18n.t("siteTitle")}</title>
        <p role="alert">{i18n.t("startup.mockError")}</p>
      </>,
    );
    return;
  }

  root.render(
    <StrictMode>
      <ThemeProvider
        theme={theme}
        defaultMode="system"
        modeStorageKey="frontend-engine-appearance"
        noSsr
      >
        <CssBaseline enableColorScheme />
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
    </StrictMode>,
  );
}

void renderApp();
