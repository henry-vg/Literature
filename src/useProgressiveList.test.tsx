import { act, fireEvent, render, screen } from "@testing-library/react";
import { use } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useProgressiveList } from "./useProgressiveList";

const items = ["a", "b", "c", "d", "e"];
let revealSentinel: () => void;
let ready: Promise<void>;
let release: () => void;

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    revealSentinel = () =>
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
  }
  observe() {}
  disconnect() {}
}

function Item({ item }: { item: string }) {
  if (item === "c") use(ready);
  return (
    <li id={`item-${item}`} tabIndex={-1}>
      {item}
    </li>
  );
}

function List() {
  const { visibleItems, hasMore, pending, sentinelRef, showMore } =
    useProgressiveList(items, {
      scope: "list",
      batchSize: 2,
      itemId: (item) => `item-${item}`,
    });
  return (
    <>
      <p>{pending ? "pending" : "idle"}</p>
      <ul>
        {visibleItems.map((item) => (
          <Item key={item} item={item} />
        ))}
      </ul>
      {hasMore && (
        <div ref={sentinelRef}>
          <button type="button" onClick={showMore}>
            More
          </button>
        </div>
      )}
    </>
  );
}

function renderList() {
  const router = createMemoryRouter(
    [
      { path: "/", Component: List },
      { path: "/other", Component: () => null },
    ],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function shownItems() {
  return screen.getAllByRole("listitem").map((item) => item.textContent);
}

async function showMore() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "More" }));
  });
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  ready = Promise.resolve();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useProgressiveList", () => {
  it("shows the first batch", () => {
    renderList();

    expect(shownItems()).toEqual(["a", "b"]);
  });

  it("shows the next batch on request and focuses its first item", async () => {
    renderList();

    await showMore();

    expect(shownItems()).toEqual(["a", "b", "c", "d"]);
    expect(document.activeElement?.id).toBe("item-c");
  });

  it("shows the next batch when the end comes near", async () => {
    renderList();

    await act(async () => revealSentinel());

    expect(shownItems()).toEqual(["a", "b", "c", "d"]);
    expect(document.activeElement).toBe(document.body);
  });

  it("stops offering more at the end of the list", async () => {
    renderList();

    await showMore();
    await showMore();

    expect(shownItems()).toEqual(items);
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  });

  it("keeps the shown items for each history entry", async () => {
    const router = renderList();

    await showMore();
    await act(() => router.navigate("/other"));
    await act(() => router.navigate(-1));

    expect(shownItems()).toEqual(["a", "b", "c", "d"]);
  });

  it("keeps the current items while the next batch loads", async () => {
    ready = new Promise((resolve) => {
      release = resolve;
    });
    renderList();

    await showMore();

    expect(screen.getByText("pending")).toBeTruthy();
    expect(shownItems()).toEqual(["a", "b"]);

    await act(async () => release());

    expect(screen.getByText("idle")).toBeTruthy();
    expect(shownItems()).toEqual(["a", "b", "c", "d"]);
  });
});
