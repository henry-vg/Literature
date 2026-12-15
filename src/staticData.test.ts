import { afterEach, describe, expect, it, vi } from "vitest";
import { loadData } from "./staticData";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(...responses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const response of responses) fetch.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("loadData", () => {
  it("fetches each file once", async () => {
    const fetch = stubFetch(Response.json({ value: 1 }));

    await expect(loadData("/once.json")).resolves.toEqual({ value: 1 });
    await expect(loadData("/once.json")).resolves.toEqual({ value: 1 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("fetches again after a failure", async () => {
    stubFetch(new Response(null, { status: 500 }), Response.json({ value: 2 }));

    await expect(loadData("/flaky.json")).rejects.toThrow(
      'Failed to load "/flaky.json": 500',
    );
    await expect(loadData("/flaky.json")).resolves.toEqual({ value: 2 });
  });
});
