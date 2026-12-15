import { index, route, type RouteConfig } from "@react-router/dev/routes";
import {
  archivePath,
  searchDataRoutePath,
  textDataRoutePath,
  textRoutePath,
} from "./paths";

export default [
  index("features/reading/ReadingPage.tsx"),
  route(archivePath, "features/archive/ArchivePage.tsx"),
  route(textRoutePath, "features/texts/TextPage.tsx"),
  route(textDataRoutePath, "features/texts/textPageFile.ts"),
  route(searchDataRoutePath, "features/archive/searchShardFile.ts"),
  route("*", "NotFoundPage.tsx"),
] satisfies RouteConfig;
