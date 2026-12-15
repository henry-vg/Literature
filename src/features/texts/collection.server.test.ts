import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  loadCollection,
  parseText,
  parseTextFiles,
  readCollection,
} from "./collection.server";

const prose = {
  slug: "a-casa",
  title: " A casa ",
  type: "prose",
  date: "2026-12-18",
  content: ["Primeiro parágrafo.", "  Segundo parágrafo, mais longo.  "],
};

const poem = {
  slug: "tarde",
  title: "Tarde",
  type: "poem",
  date: "2026-12",
  content: [["A tarde se desfaz", "    nos contornos  "], ["da janela."]],
};

function file(slug: string) {
  return {
    slug,
    title: "Título",
    type: "prose",
    date: "2026",
    content: ["Um."],
  };
}

describe("parseText", () => {
  it("reads prose paragraphs as a single untitled section", () => {
    expect(parseText("casa.json", prose)).toEqual({
      slug: "a-casa",
      title: "A casa",
      type: "prose",
      date: "2026-12-18",
      sections: [
        {
          blocks: [
            { kind: "paragraph", text: "Primeiro parágrafo." },
            { kind: "paragraph", text: "Segundo parágrafo, mais longo." },
          ],
        },
      ],
      wordCount: 6,
    });
  });

  it("reads poem stanzas and keeps the indentation of verses", () => {
    const text = parseText("tarde.json", poem);

    expect(text.sections[0].blocks).toEqual([
      { kind: "stanza", verses: ["A tarde se desfaz", "    nos contornos"] },
      { kind: "stanza", verses: ["da janela."] },
    ]);
    expect(text.wordCount).toBe(8);
  });

  it("reads paragraphs and stanzas in the same text", () => {
    const text = parseText("epigrafe.json", {
      ...prose,
      content: [["Um verso,", "  outro verso."], "Um parágrafo."],
    });

    expect(text.sections[0].blocks).toEqual([
      { kind: "stanza", verses: ["Um verso,", "  outro verso."] },
      { kind: "paragraph", text: "Um parágrafo." },
    ]);
  });

  it("reads chapters with optional titles", () => {
    const text = parseText("partes.json", {
      slug: "partes",
      title: "Partes",
      type: "prose",
      date: "2025",
      chapters: [{ title: " I ", content: ["Um."] }, { content: ["Dois."] }],
    });

    expect(text.sections).toEqual([
      { title: "I", blocks: [{ kind: "paragraph", text: "Um." }] },
      { blocks: [{ kind: "paragraph", text: "Dois." }] },
    ]);
  });

  it("normalizes decomposed accents", () => {
    const text = parseText("silencio.json", {
      ...prose,
      title: "Sile\u0302ncio",
      content: ["Cora\u00e7a\u0303o"],
    });

    expect(text.title).toBe("Silêncio");
    expect(text.sections[0].blocks[0]).toEqual({
      kind: "paragraph",
      text: "Coração",
    });
  });

  it("accepts a JSON schema reference", () => {
    expect(() =>
      parseText("casa.json", { ...prose, $schema: "../text.schema.json" }),
    ).not.toThrow();
  });

  it.each([
    ["a non-object", [], /^Invalid text "texto.json": \//],
    ["a missing slug", { ...prose, slug: undefined }, /property 'slug'/],
    ["an invalid slug", { ...prose, slug: "A Casa" }, /\/slug must match/],
    [
      "an unknown property",
      { ...prose, author: "H" },
      /additional properties: "author"/,
    ],
    ["a blank title", { ...prose, title: " " }, /\/title must match/],
    [
      "an unknown type",
      { ...prose, type: "essay" },
      /\/type must be equal to one of the allowed values: prose, poem/,
    ],
    [
      "an impossible date",
      { ...prose, date: "2026-02-30" },
      /\/date must be a calendar date/,
    ],
    ["a malformed date", { ...prose, date: "18/12/2026" }, /\/date must match/],
    ["a missing body", { ...prose, content: undefined }, /property 'content'/],
    [
      "both content and chapters",
      { ...prose, chapters: [{ content: ["Um."] }] },
      /exactly one schema/,
    ],
    ["empty content", { ...prose, content: [] }, /\/content must NOT have/],
    ["a blank paragraph", { ...prose, content: [" "] }, /\/content\/0 /],
    [
      "an empty stanza",
      { ...poem, content: [["Verso."], []] },
      /\/content\/1 /,
    ],
    ["a blank verse", { ...poem, content: [["Verso.", " "]] }, /\/content\/0 /],
    [
      "empty chapters",
      { ...prose, content: undefined, chapters: [] },
      /\/chapters must NOT have/,
    ],
    [
      "a blank chapter title",
      {
        ...prose,
        content: undefined,
        chapters: [{ title: "", content: ["Um."] }],
      },
      /\/chapters\/0\/title must match/,
    ],
    [
      "an unknown chapter property",
      {
        ...prose,
        content: undefined,
        chapters: [{ content: ["Um."], notes: "" }],
      },
      /\/chapters\/0 must NOT have additional properties: "notes"/,
    ],
  ])("rejects %s", (_, value, message) => {
    expect(() =>
      parseText("texto.json", JSON.parse(JSON.stringify(value)) as unknown),
    ).toThrow(message);
  });

  it("names the file in its errors", () => {
    expect(() => parseText("rascunho.json", { ...prose, title: "" })).toThrow(
      'Invalid text "rascunho.json"',
    );
  });
});

describe("parseTextFiles", () => {
  it("takes the address of each text from its slug", () => {
    const texts = parseTextFiles({ "qualquer-nome.json": file("o-endereco") });

    expect(texts.map((text) => text.slug)).toEqual(["o-endereco"]);
  });

  it("rejects two texts with the same slug", () => {
    expect(() =>
      parseTextFiles({
        "um.json": file("repetido"),
        "dois.json": file("repetido"),
      }),
    ).toThrow('Duplicate slug "repetido" in "um.json" and "dois.json"');
  });
});

describe("readCollection", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "texts-"));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true });
  });

  it("reads the JSON files of a directory sorted by slug", async () => {
    await writeFile(join(directory, "b.json"), JSON.stringify(file("beta")));
    await writeFile(join(directory, "a.json"), JSON.stringify(file("gama")));
    await writeFile(join(directory, "notas.txt"), "ignored");

    const { texts, bySlug } = await readCollection(directory);

    expect(texts.map((text) => text.slug)).toEqual(["beta", "gama"]);
    expect(bySlug.get("gama")).toBe(texts[1]);
  });

  it("names the file that is not valid JSON", async () => {
    await writeFile(join(directory, "quebrado.json"), "{");

    await expect(readCollection(directory)).rejects.toThrow(
      'Invalid text "quebrado.json"',
    );
  });
});

describe("loadCollection", () => {
  it("reads the content directory", async () => {
    const { bySlug } = await loadCollection();

    expect(bySlug.get("zelus")?.title).toBe("Zelus");
  });
});
