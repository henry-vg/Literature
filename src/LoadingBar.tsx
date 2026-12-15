import LinearProgress from "@mui/material/LinearProgress";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { useNavigation } from "react-router";

const PendingContext = createContext<(change: number) => void>(() => {});

export function LoadingBarProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigating = useNavigation().state !== "idle";
  const [pendingCount, setPendingCount] = useState(0);
  const changePending = useCallback(
    (change: number) => setPendingCount((count) => count + change),
    [],
  );

  return (
    <PendingContext value={changePending}>
      {(navigating || pendingCount > 0) && (
        <LinearProgress className="loading-bar" aria-label={t("loading")} />
      )}
      {children}
    </PendingContext>
  );
}

export function useLoadingBar(pending: boolean) {
  const changePending = use(PendingContext);

  useEffect(() => {
    if (!pending) return;
    changePending(1);
    return () => changePending(-1);
  }, [pending, changePending]);
}
