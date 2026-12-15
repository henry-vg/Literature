import { render } from "@testing-library/react";
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  type RouteObject,
} from "react-router";
import { ErrorBoundary } from "./root";
import { loadRouteModule } from "./routeModules";
import routeConfig from "./routes";
import SiteFrame from "./SiteFrame";

const routeModules = await Promise.all(
  routeConfig.map(async (route) => ({
    ...route,
    module: await loadRouteModule(route.file),
  })),
);

const pageRoutes: RouteObject[] = routeModules
  .filter(({ module }) => module.default)
  .map(({ path, index, module }) => {
    const route = {
      Component: module.default,
      loader: module.loader,
      shouldRevalidate: module.shouldRevalidate,
      ErrorBoundary: module.ErrorBoundary,
    };
    return index ? { index: true, ...route } : { path, ...route };
  });

const routes: RouteObject[] = [
  {
    element: (
      <SiteFrame>
        <Outlet />
      </SiteFrame>
    ),
    HydrateFallback: () => null,
    ErrorBoundary,
    children: pageRoutes,
  },
];

export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}
