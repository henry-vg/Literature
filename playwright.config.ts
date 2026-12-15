import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4175";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "artifacts/playwright",
  use: {
    browserName: "chromium",
    baseURL,
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "npm run build && npx sirv artifacts/e2e-build/client --single 404.html --host 127.0.0.1 --port 4175",
    env: {
      CONTENT_DIR: "tests/fixtures/texts",
      BUILD_DIRECTORY: "artifacts/e2e-build",
    },
    url: baseURL,
  },
});
