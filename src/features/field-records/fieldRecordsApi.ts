const fieldRecordKinds = ["headland", "tidalPool", "coastalTrail"] as const;

export type FieldRecord = {
  id: string;
  kind: (typeof fieldRecordKinds)[number];
  observedOn: string;
  distanceKm: number;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "/api";

export const fieldRecordsUrl = new URL(
  `${apiBaseUrl.replace(/\/+$/, "")}/field-records.json`,
  window.location.origin,
);

function isFieldRecord(value: unknown): value is FieldRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.trim() !== "" &&
    record.id !== "." &&
    record.id !== ".." &&
    // React Router decodes literal %2F as a slash. Lone surrogates cannot be URI-encoded.
    !/%2f|[\p{Cc}\p{Cs}]/iu.test(record.id) &&
    fieldRecordKinds.some((kind) => kind === record.kind) &&
    typeof record.observedOn === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.observedOn) &&
    Number.isFinite(Date.parse(record.observedOn)) &&
    new Date(record.observedOn).toISOString().slice(0, 10) ===
      record.observedOn &&
    typeof record.distanceKm === "number" &&
    Number.isFinite(record.distanceKm) &&
    record.distanceKm >= 0
  );
}

export async function fetchFieldRecords(signal: AbortSignal) {
  const response = await fetch(fieldRecordsUrl, { signal });
  if (!response.ok) {
    throw new Error(`Field records request failed (${response.status})`);
  }

  const records: unknown = await response.json();
  if (
    !Array.isArray(records) ||
    !records.every(isFieldRecord) ||
    new Set(records.map((record) => record.id)).size !== records.length
  ) {
    throw new Error("Invalid field records response");
  }

  return records;
}
