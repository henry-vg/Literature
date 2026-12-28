import { index, route, type RouteConfig } from "@react-router/dev/routes";
import { openingDataRoutePath, searchDataPath, textRoutePath } from "./paths";

export default [
  index("features/collection/CollectionPage.tsx"),
  route(textRoutePath, "features/texts/TextPage.tsx"),
  route(openingDataRoutePath, "features/collection/openingFile.ts"),
  route(searchDataPath, "features/collection/searchContentFile.ts"),
  route("*", "NotFoundPage.tsx"),
] satisfies RouteConfig;
