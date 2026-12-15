import { useColorScheme, useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { MoonIcon, SunIcon } from "./icons";

export default function AppearanceToggle() {
  const { t } = useTranslation();
  const { colorScheme, setMode } = useColorScheme();
  const theme = useTheme();
  const target = colorScheme === "dark" ? "light" : "dark";

  return (
    <>
      {colorScheme !== "dark" && (
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      )}
      {colorScheme !== "light" && (
        <link
          rel="icon"
          type="image/svg+xml"
          href="/favicon-dark.svg"
          media={colorScheme ? undefined : "(prefers-color-scheme: dark)"}
        />
      )}
      {colorScheme && (
        <>
          <meta
            name="theme-color"
            content={
              theme.colorSchemes[colorScheme]?.palette.background.default
            }
          />
          <button
            type="button"
            className="appearance-toggle"
            onClick={() => setMode(target)}
          >
            {target === "light" ? <SunIcon /> : <MoonIcon />}
            <span className="appearance-label">
              {t(`appearance.${target}`)}
            </span>
          </button>
        </>
      )}
    </>
  );
}
