import type { Config } from "@react-router/dev/config";
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import { searchIndexFields } from "./src/features/collection/search";
import { buildSearchIndex } from "./src/features/collection/searchIndex.server";
import {
  contentDirectory,
  readCollection,
} from "./src/features/texts/collection.server";
import { paginate } from "./src/features/texts/pagination";
import {
  openingDataPath,
  searchDataPath,
  textDataPath,
  textPath,
} from "./src/paths";

export default {
  appDirectory: "src",
  buildDirectory: process.env.BUILD_DIRECTORY ?? "build",
  ssr: false,
  future: {
    v8_middleware: true,
    v8_passThroughRequests: true,
    v8_splitRouteModules: true,
    v8_trailingSlashAwareDataRequests: false,
    v8_viteEnvironmentApi: true,
  },
  prerender: {
    concurrency: 8,
    async paths() {
      const { texts } = await readCollection(contentDirectory);
      const searchIndex = buildSearchIndex(texts);
      return [
        "/",
        ...texts.map((text) => openingDataPath(text.slug)),
        ...texts.flatMap((text) =>
          paginate(text).flatMap((_, index) => [
            textPath(text.slug, index + 1),
            textDataPath(text.slug, index + 1),
          ]),
        ),
        ...searchIndexFields.flatMap((field) =>
          [...searchIndex[field].keys()].map((key) =>
            searchDataPath(field, key),
          ),
        ),
      ];
    },
  },
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");
    await copyFile(
      join(client, "__spa-fallback.html"),
      join(client, "404.html"),
    );
  },
} satisfies Config;
