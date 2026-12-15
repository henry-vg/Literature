import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { TextEntry } from "./literaryText";
import { formatTextDate } from "./textDate";
import "./text.css";

export default function TextMeta({
  text,
  children,
}: {
  text: TextEntry;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();

  return (
    <div className="text-meta">
      <time dateTime={text.date}>
        {formatTextDate(text.date, i18n.resolvedLanguage)}
      </time>
      <span>{t(`textType.${text.type}`)}</span>
      {children}
    </div>
  );
}
