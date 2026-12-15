import MenuItem from "@mui/material/MenuItem";
import type { MenuProps } from "@mui/material/Menu";
import Select from "@mui/material/Select";
import { useColorScheme, useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { supportedLanguages } from "./i18n";

const modes = ["light", "dark", "system"] as const;
type Mode = (typeof modes)[number];

function ModeIcon({ mode }: { mode: Mode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {mode === "light" && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      )}
      {mode === "dark" && <path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z" />}
      {mode === "system" && (
        <>
          <rect x="2" y="4" width="20" height="14" rx="2" />
          <path d="M12 18v3m-4 0h8" />
        </>
      )}
    </svg>
  );
}

function menuProps(label: string): Partial<MenuProps> {
  return {
    transitionDuration: 0,
    anchorOrigin: { vertical: "bottom", horizontal: "right" },
    transformOrigin: { vertical: "top", horizontal: "right" },
    slotProps: {
      paper: {
        className: "preference-menu",
        elevation: 3,
        role: "region",
        "aria-label": label,
      },
      list: { "aria-label": label },
    },
  };
}

export default function Preferences() {
  const { t, i18n } = useTranslation();
  const { mode = "system", setMode, colorScheme } = useColorScheme();
  const theme = useTheme();
  const appearance = t("appearance.label");
  const language = t("language.label");

  return (
    <div className="preferences">
      {colorScheme && (
        <meta
          name="theme-color"
          content={theme.colorSchemes[colorScheme]?.palette.background.default}
        />
      )}
      <Select<Mode>
        variant="standard"
        disableUnderline
        value={mode}
        inputProps={{
          "aria-label": t("appearance.current", {
            label: appearance,
            mode: t(`appearance.${mode}`),
          }),
        }}
        renderValue={(value) => (
          <>
            <ModeIcon mode={value} />
            <span>{t(`appearance.${value}`)}</span>
          </>
        )}
        onChange={(event) => setMode(event.target.value as Mode)}
        MenuProps={menuProps(appearance)}
      >
        {modes.map((item) => (
          <MenuItem key={item} value={item}>
            <ModeIcon mode={item} /> {t(`appearance.${item}`)}
          </MenuItem>
        ))}
      </Select>
      <Select
        variant="standard"
        disableUnderline
        value={i18n.resolvedLanguage}
        inputProps={{
          "aria-label": t("language.current", {
            label: language,
            short: t("language.short"),
            name: t("language.name"),
          }),
        }}
        renderValue={() => t("language.short")}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        MenuProps={menuProps(language)}
      >
        {supportedLanguages.map((lng) => (
          <MenuItem key={lng} value={lng} lang={lng}>
            {t("language.name", { lng })}
          </MenuItem>
        ))}
      </Select>
    </div>
  );
}
