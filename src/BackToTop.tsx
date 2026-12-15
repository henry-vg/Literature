import useMediaQuery from "@mui/material/useMediaQuery";
import useScrollTrigger from "@mui/material/useScrollTrigger";
import { useTranslation } from "react-i18next";
import { ArrowUpIcon } from "./icons";

export default function BackToTop() {
  const { t } = useTranslation();
  const awayFromTop = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  if (!awayFromTop) return null;

  return (
    <button
      type="button"
      className="back-to-top"
      onClick={() => {
        document.getElementById("content")?.focus({ preventScroll: true });
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }}
    >
      <ArrowUpIcon />
      <span className="back-to-top-label">{t("navigation.backToTop")}</span>
    </button>
  );
}
