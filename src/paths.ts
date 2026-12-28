export const textRoutePath = "/texts/:slug/:page?";
export const openingDataRoutePath = "/data/openings/:file";
export const searchDataPath = "/data/search/content.json";

export function textPath(slug: string, page = 1) {
  return page > 1 ? `/texts/${slug}/${page}` : `/texts/${slug}`;
}

export function openingDataPath(slug: string) {
  return `/data/openings/${slug}.json`;
}
