import { index, route, type RouteConfig } from "@react-router/dev/routes";
import {
  openingDataRoutePath,
  searchDataRoutePath,
  textDataRoutePath,
  textRoutePath,
} from "./paths";

export default [
  index("features/collection/CollectionPage.tsx"),
  route(textRoutePath, "features/texts/TextPage.tsx"),
  route(textDataRoutePath, "features/texts/textPageFile.ts"),
  route(openingDataRoutePath, "features/collection/openingFile.ts"),
  route(searchDataRoutePath, "features/collection/searchShardFile.ts"),
  route("*", "NotFoundPage.tsx"),
] satisfies RouteConfig;
