import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { LoadingBarProvider, useLoadingBar } from "./LoadingBar";

function Page() {
  const [pending, setPending] = useState(false);
  useLoadingBar(pending);
  return (
    <button type="button" onClick={() => setPending(!pending)}>
      Toggle
    </button>
  );
}

function renderSite(loadOther: () => Promise<null>) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <LoadingBarProvider>
            <Outlet />
          </LoadingBarProvider>
        ),
        children: [
          { path: "/", Component: Page },
          { path: "/other", loader: loadOther, Component: () => null },
        ],
      },
    ],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function loadingBar() {
  return screen.queryByRole("progressbar", { name: "Carregando" });
}

describe("LoadingBar", () => {
  it("shows while a page reports pending work", () => {
    renderSite(async () => null);
    expect(loadingBar()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(loadingBar()).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(loadingBar()).toBeNull();
  });

  it("shows while navigating to another page", async () => {
    let release = () => {};
    const router = renderSite(
      () =>
        new Promise((resolve) => {
          release = () => resolve(null);
        }),
    );

    act(() => {
      void router.navigate("/other");
    });
    expect(loadingBar()).toBeTruthy();

    await act(async () => release());
    expect(loadingBar()).toBeNull();
  });
});
