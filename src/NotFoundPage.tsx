import { useTranslation } from "react-i18next";
import StatusPage from "./StatusPage";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <StatusPage
      title={t("notFound.title")}
      description={t("notFound.description")}
      linkTo="/"
      linkLabel={t("notFound.back")}
    />
  );
}
