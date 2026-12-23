import { cleanup } from "@testing-library/react";
import { matchRoutes } from "react-router";
import { afterEach } from "vitest";
import "./i18n";
import { loadRouteModule } from "./routeModules";
import routeConfig from "./routes";

const routes = routeConfig.map(({ path, index, file }) => ({
  path,
  index,
  id: file,
}));

window.scrollTo = () => {};
globalThis.IntersectionObserver ??= class {
  observe() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

globalThis.fetch = async (input) => {
  const url = new URL(String(input), "http://localhost");
  const [match] = matchRoutes(routes, url.pathname) ?? [];
  const module = match && (await loadRouteModule(match.route.id));
  if (!module?.loader || module.default) {
    return new Response(null, { status: 404 });
  }
  try {
    return (await module.loader({
      request: new Request(url),
      url,
      pattern: match.route.path ?? "",
      params: match.params,
      context: {},
    })) as Response;
  } catch {
    return new Response(null, { status: 404 });
  }
};

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});
