import usePagination from "@mui/material/usePagination";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowLeftIcon, ArrowRightIcon } from "../../icons";
import { textPath } from "../../paths";

export default function Pager({
  slug,
  page,
  total,
}: {
  slug: string;
  page: number;
  total: number;
}) {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.resolvedLanguage);
  const { items } = usePagination({
    count: total,
    page,
    hidePrevButton: true,
    hideNextButton: true,
  });

  return (
    <nav className="pager" aria-label={t("text.pagination")}>
      {page > 1 && (
        <Link
          className="pager-step pager-previous"
          to={textPath(slug, page - 1)}
          rel="prev"
        >
          <ArrowLeftIcon />
          {t("text.previous")}
        </Link>
      )}
      <ol className="pager-pages">
        {items.map((item) =>
          item.page === null || item.type !== "page" ? (
            <li key={item.type} className="pager-gap" aria-hidden="true" />
          ) : (
            <li key={item.page}>
              <Link
                to={textPath(slug, item.page)}
                aria-label={t("text.page", { page: item.page })}
                aria-current={item.selected ? "page" : undefined}
              >
                {number.format(item.page)}
              </Link>
            </li>
          ),
        )}
      </ol>
      {page < total && (
        <Link
          className="pager-step pager-next"
          to={textPath(slug, page + 1)}
          rel="next"
        >
          {t("text.next")}
          <ArrowRightIcon />
        </Link>
      )}
    </nav>
  );
}
