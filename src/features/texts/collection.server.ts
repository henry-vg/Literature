import { Ajv, type ErrorObject } from "ajv";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import textSchema from "../../../content/text.schema.json";
import {
  blockText,
  countWords,
  type Block,
  type LiteraryText,
  type Section,
} from "./literaryText";

export type Collection = {
  texts: LiteraryText[];
  bySlug: Map<string, LiteraryText>;
};

type BlockFile = string | string[];

type TextFile = {
  slug: string;
  title: string;
  type: string;
  date: string;
} & (
  | { content: BlockFile[] }
  | { chapters: { title?: string; content: BlockFile[] }[] }
);

export const contentDirectory = process.env.CONTENT_DIR ?? "content/texts";

const validateTextFile = new Ajv().compile<TextFile>(textSchema);

let cachedCollection: Promise<Collection> | undefined;

export function loadCollection() {
  if (import.meta.env.DEV) return readCollection(contentDirectory);
  cachedCollection ??= readCollection(contentDirectory);
  return cachedCollection;
}

export async function readCollection(directory: string): Promise<Collection> {
  const files: Record<string, unknown> = {};
  const names = (await readdir(directory)).filter((name) =>
    name.endsWith(".json"),
  );
  for (const name of names.sort()) {
    const source = await readFile(join(directory, name), "utf8");
    try {
      files[name] = JSON.parse(source);
    } catch (error) {
      throw new Error(`Invalid text "${name}": ${(error as Error).message}`, {
        cause: error,
      });
    }
  }
  const texts = parseTextFiles(files).sort((a, b) =>
    a.slug < b.slug ? -1 : 1,
  );
  return { texts, bySlug: new Map(texts.map((text) => [text.slug, text])) };
}

export function parseTextFiles(files: Record<string, unknown>) {
  const filesBySlug = new Map<string, string>();
  return Object.entries(files).map(([file, value]) => {
    const text = parseText(file, value);
    const previousFile = filesBySlug.get(text.slug);
    if (previousFile) {
      throw new Error(
        `Duplicate slug "${text.slug}" in "${previousFile}" and "${file}"`,
      );
    }
    filesBySlug.set(text.slug, file);
    return text;
  });
}

export function parseText(file: string, value: unknown): LiteraryText {
  const invalid = (reason: string) =>
    new Error(`Invalid text "${file}": ${reason}`);

  if (!validateTextFile(value)) {
    throw invalid(describeError(validateTextFile.errors![0]));
  }
  if (!isCalendarDate(value.date)) {
    throw invalid("/date must be a calendar date");
  }

  const sections: Section[] =
    "chapters" in value
      ? value.chapters.map(({ title, content }) =>
          title === undefined
            ? { blocks: parseBlocks(content) }
            : { title: normalize(title), blocks: parseBlocks(content) },
        )
      : [{ blocks: parseBlocks(value.content) }];

  return {
    slug: value.slug,
    title: normalize(value.title),
    type: value.type,
    date: value.date,
    sections,
    wordCount: sections
      .flatMap((section) => section.blocks)
      .reduce((total, block) => total + countWords(blockText(block)), 0),
  };
}

function parseBlocks(blocks: BlockFile[]): Block[] {
  return blocks.map((block) =>
    typeof block === "string"
      ? { kind: "paragraph", text: normalize(block) }
      : {
          kind: "stanza",
          verses: block.map((verse) => verse.trimEnd().normalize("NFC")),
        },
  );
}

function normalize(value: string) {
  return value.trim().normalize("NFC");
}

function describeError({ instancePath, message, params }: ErrorObject) {
  const detail =
    "allowedValues" in params
      ? `: ${(params.allowedValues as string[]).join(", ")}`
      : "additionalProperty" in params
        ? `: "${params.additionalProperty}"`
        : "";
  return `${instancePath || "/"} ${message}${detail}`;
}

function isCalendarDate(value: string) {
  const [year, month = "01", day = "01"] = value.split("-");
  const isoDate = `${year}-${month}-${day}`;
  const date = new Date(`${isoDate}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(isoDate)
  );
}
