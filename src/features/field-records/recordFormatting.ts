export function recordDate(
  locale: string | undefined,
  dateStyle: "medium" | "long",
) {
  return new Intl.DateTimeFormat(locale, { dateStyle, timeZone: "UTC" });
}

export function recordDistance(locale: string | undefined) {
  return new Intl.NumberFormat(locale, { style: "unit", unit: "kilometer" });
}
