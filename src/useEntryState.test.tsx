import { act, fireEvent, render, screen } from "@testing-library/react";
import { use } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { useEntryState } from "./useEntryState";

let ready = Promise.resolve();

function Counter() {
  const [count, setCount, pending] = useEntryState<number>("counter");
  if (count === 3) use(ready);
  return (
    <>
      <button type="button" onClick={() => setCount((count ?? 0) + 1)}>
        {count ?? "none"}
      </button>
      <p>{pending ? "pending" : "idle"}</p>
    </>
  );
}

function renderCounter() {
  const router = createMemoryRouter(
    [
      { path: "/", Component: Counter },
      { path: "/other", Component: Counter },
    ],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe("useEntryState", () => {
  it("keeps a value for each history entry", async () => {
    const router = renderCounter();

    fireEvent.click(screen.getByRole("button", { name: "none" }));
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(screen.getByRole("button").textContent).toBe("2");

    await act(() => router.navigate("/other"));
    expect(screen.getByRole("button").textContent).toBe("none");

    await act(() => router.navigate(-1));
    expect(screen.getByRole("button").textContent).toBe("2");
  });

  it("keeps the value when the entry is replaced on its behalf", async () => {
    const router = renderCounter();
    fireEvent.click(screen.getByRole("button", { name: "none" }));
    const entry = router.state.location.key;

    await act(() =>
      router.navigate("/?a=1", { replace: true, state: { entry } }),
    );

    expect(router.state.location.key).not.toBe(entry);
    expect(screen.getByRole("button").textContent).toBe("1");
  });

  it("keeps showing the previous value while the new one is not ready", async () => {
    let release = () => {};
    ready = new Promise((resolve) => {
      release = resolve;
    });
    renderCounter();
    fireEvent.click(screen.getByRole("button", { name: "none" }));
    fireEvent.click(screen.getByRole("button", { name: "1" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "2" }));
    });

    expect(screen.getByRole("button").textContent).toBe("2");
    expect(screen.getByText("pending")).toBeTruthy();

    await act(async () => release());

    expect(screen.getByRole("button").textContent).toBe("3");
    expect(screen.getByText("idle")).toBeTruthy();
  });
});
