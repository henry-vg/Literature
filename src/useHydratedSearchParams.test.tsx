import { act, fireEvent, render, screen } from "@testing-library/react";
import { use } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { useHydratedSearchParams } from "./useHydratedSearchParams";

let ready = Promise.resolve();

function Probe() {
  const [params, updateParams, pending] = useHydratedSearchParams();
  if (params.get("wait")) use(ready);
  return (
    <>
      <p>{params.toString() || "none"}</p>
      <p>{pending ? "pending" : "idle"}</p>
      <button type="button" onClick={() => updateParams({ a: "1", b: "" })}>
        Update
      </button>
      <button type="button" onClick={() => updateParams({ wait: "1" })}>
        Wait
      </button>
    </>
  );
}

function createRouter(path: string) {
  return createMemoryRouter([{ path: "/", Component: Probe }], {
    initialEntries: [path],
  });
}

function renderProbe(path: string) {
  const router = createRouter(path);
  render(<RouterProvider router={router} />);
  return router;
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("useHydratedSearchParams", () => {
  it("applies the address only after hydration", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <RouterProvider router={createRouter("/?b=2")} />,
    );
    expect(container.querySelector("p")?.textContent).toBe("none");

    await act(async () => {
      hydrateRoot(container, <RouterProvider router={createRouter("/?b=2")} />);
    });

    expect(container.querySelector("p")?.textContent).toBe("b=2");
  });

  it("sets and removes params, keeping the others, without a new history entry", async () => {
    const router = renderProbe("/?b=2&c=3");

    await click("Update");

    expect(router.state.location.search).toBe("?c=3&a=1");
    expect(router.state.historyAction).toBe("REPLACE");
    expect(screen.getByText("c=3&a=1")).toBeTruthy();
  });

  it("keeps representing the same history entry across updates", async () => {
    const router = renderProbe("/");
    const entry = router.state.location.key;

    await click("Update");
    await click("Wait");

    expect(router.state.location.key).not.toBe(entry);
    expect(router.state.location.state).toEqual({ entry });
  });

  it("reports the change as pending until the page is ready", async () => {
    let release = () => {};
    ready = new Promise((resolve) => {
      release = resolve;
    });
    renderProbe("/");

    await click("Wait");

    expect(screen.getByText("pending")).toBeTruthy();
    expect(screen.getByText("none")).toBeTruthy();

    await click("Update");

    expect(screen.getByText("pending")).toBeTruthy();
    expect(screen.getByText("none")).toBeTruthy();

    await act(async () => release());

    expect(screen.getByText("idle")).toBeTruthy();
    expect(screen.getByText("wait=1&a=1")).toBeTruthy();
  });
});
