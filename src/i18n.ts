import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import brazilianPortuguese from "./locales/pt-BR.json";

export const language = "pt-BR";

void i18next.use(initReactI18next).init({
  resources: { [language]: { translation: brazilianPortuguese } },
  lng: language,
  fallbackLng: language,
  initAsync: false,
  interpolation: { escapeValue: false },
});

export { i18next as i18n };
