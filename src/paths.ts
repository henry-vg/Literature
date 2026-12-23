import {
  searchIndexFields,
  type SearchIndexField,
} from "./features/collection/search";

export const textRoutePath = "/texts/:slug/:page?";
export const textDataRoutePath = "/data/texts/:slug/:file";
export const openingDataRoutePath = "/data/openings/:file";
export const searchDataRoutePath = "/data/search/:field/:file";

export function textPath(slug: string, page = 1) {
  return page > 1 ? `/texts/${slug}/${page}` : `/texts/${slug}`;
}

export function textDataPath(slug: string, page: number) {
  return `/data/texts/${slug}/${page}.json`;
}

export function openingDataPath(slug: string) {
  return `/data/openings/${slug}.json`;
}

export function searchDataPath(field: SearchIndexField, key: string) {
  return `/data/search/${field}/${key}.json`;
}

export function searchFieldFromSegment(segment: string | undefined) {
  return searchIndexFields.find((field) => field === segment);
}
