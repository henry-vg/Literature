import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { useHydrated } from "./useHydrated";

function Probe() {
  return <p>{String(useHydrated())}</p>;
}

it("reports the server state while hydrating and the client state afterwards", async () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  expect(container.textContent).toBe("false");

  await act(async () => {
    hydrateRoot(container, <Probe />);
  });

  expect(container.textContent).toBe("true");
});
