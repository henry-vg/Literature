export function formatTextDate(date: string, locale: string | undefined) {
  const [year, month, day] = date.split("-").map(Number);
  const options: Intl.DateTimeFormatOptions = day
    ? { day: "2-digit", month: "short", year: "numeric" }
    : month
      ? { month: "short", year: "numeric" }
      : { year: "numeric" };

  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })
    .formatToParts(Date.UTC(year, (month ?? 1) - 1, day ?? 1))
    .filter((part) => part.type !== "literal")
    .map((part) => part.value)
    .join(" ");
}
