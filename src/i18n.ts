import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import english from "./locales/en.json";
import brazilianPortuguese from "./locales/pt-BR.json";

const resources = {
  en: { translation: english },
  "pt-BR": { translation: brazilianPortuguese },
};

export const supportedLanguages = Object.keys(resources);
const fallbackLanguage = "en";

export { i18next as i18n };

i18next.on("languageChanged", () => {
  document.documentElement.lang = i18next.resolvedLanguage ?? fallbackLanguage;
});

export const i18nReady = i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: supportedLanguages,
    fallbackLng: fallbackLanguage,
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "frontend-engine-language",
    },
    interpolation: { escapeValue: false },
  });
