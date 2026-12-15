import {
  blockText,
  countWords,
  type Block,
  type LiteraryText,
  type TextEntry,
} from "./literaryText";

export const longTextWords = 4000;
export const pageTargetWords = 2500;
export const excerptWords = 250;

export type PageSection = {
  index: number;
  title?: string;
  blocks: Block[];
  continued: boolean;
};

export function isLongText(text: TextEntry) {
  return text.wordCount > longTextWords;
}

export function fullText(text: LiteraryText): PageSection[] {
  return text.sections.map((section, index) => ({
    ...section,
    index,
    continued: false,
  }));
}

export function paginate(text: LiteraryText): PageSection[][] {
  if (!isLongText(text)) return [fullText(text)];

  const pages: PageSection[][] = [];
  let page: PageSection[] = [];
  let pageWords = 0;
  let remainingWords = text.wordCount;
  let target = balancedTarget(remainingWords);

  text.sections.forEach((section, index) => {
    section.blocks.forEach((block, blockIndex) => {
      const words = countWords(blockText(block));
      const startsSection = blockIndex === 0;
      const pageIsFull =
        (startsSection && pageWords >= target / 2) ||
        pageWords + words / 2 > target;
      if (pageWords > 0 && pageIsFull) {
        pages.push(page);
        remainingWords -= pageWords;
        target = balancedTarget(remainingWords);
        page = [];
        pageWords = 0;
      }
      appendBlock(page, section.title, index, block, !startsSection);
      pageWords += words;
    });
  });
  pages.push(page);
  return pages;
}

export function excerpt(firstPage: PageSection[]): PageSection[] {
  const result: PageSection[] = [];
  let words = 0;

  for (const section of firstPage) {
    for (const block of section.blocks) {
      if (words >= excerptWords) return result;
      appendBlock(result, section.title, section.index, block, false);
      words += countWords(blockText(block));
    }
  }
  return result;
}

function balancedTarget(words: number) {
  return words / Math.max(1, Math.round(words / pageTargetWords));
}

function appendBlock(
  page: PageSection[],
  title: string | undefined,
  index: number,
  block: Block,
  continued: boolean,
) {
  const current = page.at(-1);
  if (current?.index === index) {
    current.blocks.push(block);
  } else {
    page.push({ index, title, blocks: [block], continued });
  }
}
