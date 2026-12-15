import { delay, http, HttpResponse } from "msw";
import {
  fieldRecordsUrl,
  type FieldRecord,
} from "../features/field-records/fieldRecordsApi";

const sampleRecords: FieldRecord[] = [
  {
    id: "ATL-021",
    kind: "headland",
    observedOn: "2026-05-23",
    distanceKm: 3.4,
  },
  {
    id: "ATL-020",
    kind: "coastalTrail",
    observedOn: "2026-05-21",
    distanceKm: 5.1,
  },
];

export const handlers = [
  http.get(fieldRecordsUrl.href, async () => {
    await delay(350);
    return HttpResponse.json(sampleRecords);
  }),
];
