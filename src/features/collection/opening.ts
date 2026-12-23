import type { Block, LiteraryText } from "../texts/literaryText";
import { fullText, type PageSection } from "../texts/pagination";

export type TextOpening = { sections: PageSection[]; complete: boolean };

export const openingCharacters = 1000;
export const openingVerses = 16;
const wholeTextShare = 1.25;
const naturalEndShare = 0.5;
const sentenceEnd = /[.!?…]+["'”’»)\]]*(?=\s+["'“‘«(—–-]?[\p{Lu}\p{N}])/gu;
const verseSentenceEnd = /[.!?…]+["'”’»)\]]*$/u;

export function textOpening(text: LiteraryText): TextOpening {
  const totalShare = text.sections
    .flatMap((section) => section.blocks)
    .reduce((total, block) => total + openingShare(block), 0);
  if (totalShare <= wholeTextShare) {
    return { sections: fullText(text), complete: true };
  }

  const sections: PageSection[] = [];
  let share = 0;
  for (const [index, section] of text.sections.entries()) {
    for (const block of section.blocks) {
      const blockShare = openingShare(block);
      if (share + blockShare > 1) {
        if (share < naturalEndShare) {
          appendBlock(
            sections,
            index,
            section.title,
            cutBlock(block, 1 - share),
          );
        }
        return { sections, complete: false };
      }
      appendBlock(sections, index, section.title, block);
      share += blockShare;
    }
  }
  return { sections, complete: false };
}

function openingShare(block: Block) {
  return block.kind === "paragraph"
    ? block.text.length / openingCharacters
    : block.verses.length / openingVerses;
}

function cutBlock(block: Block, share: number): Block {
  return block.kind === "paragraph"
    ? {
        kind: "paragraph",
        text: cutParagraph(block.text, Math.floor(share * openingCharacters)),
      }
    : {
        kind: "stanza",
        verses: cutStanza(block.verses, Math.floor(share * openingVerses)),
      };
}

function cutStanza(verses: string[], count: number) {
  for (let end = count; end >= count / 2; end--) {
    if (verseSentenceEnd.test(verses[end - 1].trimEnd())) {
      return verses.slice(0, end);
    }
  }
  return verses.slice(0, count);
}

function cutParagraph(text: string, length: number) {
  let end = 0;
  for (const match of text.matchAll(sentenceEnd)) {
    const position = match.index + match[0].length;
    if (position > length) break;
    end = position;
  }
  if (end >= length / 2) return text.slice(0, end);

  const space = text.lastIndexOf(" ", length);
  const words = text.slice(0, space > 0 ? space : length);
  return `${words.replace(/[\s,;:/—–-]+$/, "")}…`;
}

function appendBlock(
  sections: PageSection[],
  index: number,
  title: string | undefined,
  block: Block,
) {
  const current = sections.at(-1);
  if (current?.index === index) current.blocks.push(block);
  else sections.push({ index, title, blocks: [block], continued: false });
}
