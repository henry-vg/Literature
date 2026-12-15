import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import { useTranslation } from "react-i18next";

export default function RecordsError({ retry }: { retry: () => void }) {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" className="records-feedback">
      <p role="alert">{t("records.error")}</p>
      <Button variant="outlined" onClick={retry}>
        {t("records.retry")}
      </Button>
    </Paper>
  );
}
