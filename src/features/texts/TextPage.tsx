import { useTranslation } from "react-i18next";
import {
  data,
  isRouteErrorResponse,
  useLoaderData,
  useRouteError,
  type ClientLoaderFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import PageMeta from "../../PageMeta";
import { archivePath } from "../../paths";
import StatusPage from "../../StatusPage";
import { loadCollection } from "./collection.server";
import { readingMinutes, textEntry } from "./literaryText";
import Pager from "./Pager";
import { paginate } from "./pagination";
import TextBody from "./TextBody";
import TextMeta from "./TextMeta";
import { textSummary } from "./textSummary";

export async function loader({ params }: LoaderFunctionArgs) {
  const { bySlug } = await loadCollection();
  const text = bySlug.get(params.slug ?? "");
  const pages = text ? paginate(text) : [];
  const page =
    params.page === undefined
      ? 1
      : /^([2-9]|[1-9]\d+)$/.test(params.page)
        ? Number(params.page)
        : 0;
  if (!text || page < 1 || page > pages.length) {
    throw data(null, { status: 404 });
  }
  return {
    text: textEntry(text),
    summary: textSummary(text),
    page,
    total: pages.length,
    sections: pages[page - 1],
  };
}

export function clientLoader({ serverLoader }: ClientLoaderFunctionArgs) {
  return serverLoader<typeof loader>();
}

export default function TextPage() {
  const { t } = useTranslation();
  const { text, summary, page, total, sections } =
    useLoaderData<typeof loader>();

  return (
    <article className="reading" aria-labelledby="text-title">
      <PageMeta title={text.title} description={summary} type="article" />
      <TextMeta text={text}>
        <span>{t("text.readingTime", { count: readingMinutes(text) })}</span>
        {total > 1 && <span>{t("text.pageOf", { page, total })}</span>}
      </TextMeta>
      <div className="reading-main">
        <h1 id="text-title" className="reading-title">
          {text.title}
        </h1>
        <TextBody textType={text.type} sections={sections} headingLevel={2} />
        {total > 1 && <Pager slug={text.slug} page={page} total={total} />}
      </div>
    </article>
  );
}

export function ErrorBoundary() {
  const { t } = useTranslation();
  const error = useRouteError();
  if (!isRouteErrorResponse(error) || error.status !== 404) throw error;
  return (
    <StatusPage
      title={t("text.notFound")}
      description={t("text.notFoundDescription")}
      linkTo={archivePath}
      linkLabel={t("text.toArchive")}
    />
  );
}
