import { useEffect, useState } from "react";
import { fetchFieldRecords, type FieldRecord } from "./fieldRecordsApi";

type RecordsState =
  { status: "loading" | "error" } | { status: "ready"; records: FieldRecord[] };

export function useFieldRecords() {
  const [state, setState] = useState<RecordsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void fetchFieldRecords(controller.signal).then(
      (records) => {
        if (!controller.signal.aborted) setState({ status: "ready", records });
      },
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  return { state, retry };
}
