import type { ComponentType } from "react";
import type { LoaderFunction, ShouldRevalidateFunction } from "react-router";

export type RouteModule = {
  default?: ComponentType;
  loader?: LoaderFunction;
  shouldRevalidate?: ShouldRevalidateFunction;
  ErrorBoundary?: ComponentType;
};

export function loadRouteModule(file: string) {
  return import(/* @vite-ignore */ `./${file}`) as Promise<RouteModule>;
}
