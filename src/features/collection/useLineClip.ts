import { useCallback, useState } from "react";
import { feedLines } from "./opening";

export type LineClip = { height?: number; matchHidden: boolean };

export type ContentBox = {
  top: number;
  bottom: number;
  kind: "paragraph" | "verse" | "section";
};

const tolerance = 0.5;

export function clipHeight(
  boxes: ContentBox[],
  lineHeight: number,
  limit: number,
) {
  if (boxes.every((box) => box.bottom <= limit + tolerance)) return undefined;

  let height = 0;
  for (const box of boxes) {
    if (box.bottom <= limit + tolerance) {
      if (box.kind !== "section") height = box.bottom;
      continue;
    }
    if (box.kind === "paragraph" || (box.kind === "verse" && height === 0)) {
      const lines = Math.floor((limit + tolerance - box.top) / lineHeight);
      if (lines > 0) height = box.top + lines * lineHeight;
    }
    break;
  }
  return height;
}

export function useLineClip(key: string) {
  const [measured, setMeasured] = useState<{ key: string; clip: LineClip }>();

  const ref = useCallback(
    (wrapper: HTMLElement | null) => {
      if (!wrapper) return;
      const update = () => {
        const clip = measureClip(wrapper);
        setMeasured((current) =>
          current?.key === key && sameClip(current.clip, clip)
            ? current
            : { key, clip },
        );
      };
      update();
      const observer = new ResizeObserver(update);
      for (const { element } of contentElements(wrapper)) {
        observer.observe(element);
      }
      return () => observer.disconnect();
    },
    [key],
  );

  return [measured?.key === key ? measured.clip : undefined, ref] as const;
}

function measureClip(wrapper: HTMLElement): LineClip {
  const lineHeight = parseFloat(getComputedStyle(wrapper).lineHeight);
  if (!(lineHeight > 0)) return { matchHidden: false };

  const top = wrapper.getBoundingClientRect().top;
  const boxes = contentElements(wrapper).map(({ element, kind }) => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top - top, bottom: rect.bottom - top, kind };
  });
  const height = clipHeight(boxes, lineHeight, feedLines * lineHeight);
  const match = wrapper.querySelector("mark");
  return {
    height,
    matchHidden:
      height !== undefined &&
      match !== null &&
      match.getBoundingClientRect().bottom - top > height + tolerance,
  };
}

function contentElements(wrapper: HTMLElement) {
  const elements: { element: Element; kind: ContentBox["kind"] }[] = [];
  for (const element of wrapper.querySelectorAll(".text-body > *")) {
    if (element.classList.contains("stanza")) {
      for (const verse of element.children) {
        elements.push({ element: verse, kind: "verse" });
      }
    } else {
      const kind = element.tagName === "P" ? "paragraph" : "section";
      elements.push({ element, kind });
    }
  }
  return elements;
}

function sameClip(current: LineClip, next: LineClip) {
  return (
    current.height === next.height && current.matchHidden === next.matchHidden
  );
}
