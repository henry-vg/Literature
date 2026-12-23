import { describe, expect, it } from "vitest";
import { clipHeight, type ContentBox } from "./useLineClip";

const lineHeight = 20;
const limit = 5 * lineHeight;

function box(kind: ContentBox["kind"], top: number, bottom: number) {
  return { kind, top, bottom };
}

describe("clipHeight", () => {
  it("leaves content that fits within the limit unclipped", () => {
    const boxes = [box("paragraph", 0, 60), box("paragraph", 76, 100.4)];

    expect(clipHeight(boxes, lineHeight, limit)).toBeUndefined();
  });

  it("ends at the last whole line of a paragraph within the limit", () => {
    const boxes = [box("paragraph", 0, 60), box("paragraph", 76, 156)];

    expect(clipHeight(boxes, lineHeight, limit)).toBe(96);
  });

  it("ends at the previous block when no line of a paragraph fits", () => {
    const boxes = [box("paragraph", 0, 80), box("paragraph", 96, 136)];

    expect(clipHeight(boxes, lineHeight, limit)).toBe(80);
  });

  it("keeps a wrapped verse whole", () => {
    const boxes = [
      box("verse", 0, 40),
      box("verse", 40, 80),
      box("verse", 80, 120),
    ];

    expect(clipHeight(boxes, lineHeight, limit)).toBe(80);
  });

  it("splits a first verse taller than the limit at a line", () => {
    const boxes = [box("verse", 0, 140)];

    expect(clipHeight(boxes, lineHeight, limit)).toBe(100);
  });

  it("never ends at a chapter title or section break", () => {
    const boxes = [
      box("paragraph", 0, 60),
      box("section", 84, 94),
      box("paragraph", 106, 146),
    ];

    expect(clipHeight(boxes, lineHeight, limit)).toBe(60);
  });
});
