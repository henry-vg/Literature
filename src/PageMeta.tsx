import { useTranslation } from "react-i18next";

export default function PageMeta({
  title,
  description,
  type = "website",
}: {
  title?: string;
  description: string;
  type?: "website" | "article";
}) {
  const { t } = useTranslation();
  const site = t("site.title");

  return (
    <>
      <title>
        {title === undefined
          ? t("site.documentTitle", { site, tagline: t("site.tagline") })
          : t("site.pageTitle", { page: title, site })}
      </title>
      <meta name="description" content={description} />
      <meta property="og:site_name" content={site} />
      <meta property="og:title" content={title ?? site} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
    </>
  );
}
