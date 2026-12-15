import {
  searchIndexFields,
  type SearchIndexField,
} from "./features/archive/search";

export const archivePath = "/arquivo";
export const textRoutePath = "/textos/:slug/:page?";
export const textDataRoutePath = "/dados/textos/:slug/:file";
export const searchDataRoutePath = "/dados/busca/:field/:file";

const searchFieldSegments: Record<SearchIndexField, string> = {
  title: "titulo",
  content: "conteudo",
};

export function textPath(slug: string, page = 1) {
  return page > 1 ? `/textos/${slug}/${page}` : `/textos/${slug}`;
}

export function textDataPath(slug: string, page: number) {
  return `/dados/textos/${slug}/${page}.json`;
}

export function searchDataPath(field: SearchIndexField, key: string) {
  return `/dados/busca/${searchFieldSegments[field]}/${key}.json`;
}

export function searchFieldFromSegment(segment: string | undefined) {
  return searchIndexFields.find(
    (field) => searchFieldSegments[field] === segment,
  );
}
