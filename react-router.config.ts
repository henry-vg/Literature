import type { Config } from "@react-router/dev/config";
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import {
  contentDirectory,
  readCollection,
} from "./src/features/texts/collection.server";
import { paginate } from "./src/features/texts/pagination";
import { openingDataPath, searchDataPath, textPath } from "./src/paths";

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
      return [
        "/",
        searchDataPath,
        ...texts.map((text) => openingDataPath(text.slug)),
        ...texts.flatMap((text) =>
          paginate(text).map((_, index) => textPath(text.slug, index + 1)),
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
