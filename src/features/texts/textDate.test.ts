import { expect, it } from "vitest";
import { formatTextDate } from "./textDate";

it.each([
  ["2026-12-04", "04 dez. 2026"],
  ["2026-01-31", "31 jan. 2026"],
  ["2026-11", "nov. 2026"],
  ["2025", "2025"],
])("formats %s as a marginal date", (date, expected) => {
  expect(formatTextDate(date, "pt-BR")).toBe(expected);
});
