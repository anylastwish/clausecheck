/** Reads and changes Word files. Works in the browser, on the server and in tests. */
import { DOMParser, XMLSerializer, type Document, type Element, type Node } from "@xmldom/xmldom";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { TextEdit } from "./textEdits.ts";

/** Its message is written for the user and never contains contract text. */
export class DocxError extends Error {}

/** Unpacked size. Stops a tiny file that unpacks to something huge. */
const largestUnpacked = 60 * 1024 * 1024;

type Files = Record<string, Uint8Array>;

function unpack(bytes: Uint8Array): Files {
  if (bytes.length === 0) throw new DocxError("The file is empty.");
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new DocxError("This file is password-protected or in the old .doc format. Save it as a normal .docx without a password.");
  }
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new DocxError("This is not a real Word file, or it is damaged.");
  let total = 0;
  try {
    return unzipSync(bytes, {
      filter: ({ originalSize }) => {
        total += originalSize;
        if (total > largestUnpacked) throw new DocxError("This file is too large after unpacking.");
        return true;
      },
    });
  } catch (error) {
    if (error instanceof DocxError) throw error;
    throw new DocxError("This file is damaged and cannot be opened.");
  }
}

function parseXml(bytes: Uint8Array | undefined): Document | null {
  if (!bytes) return null;
  const xml = strFromU8(bytes);
  if (/<!DOCTYPE/i.test(xml)) throw new DocxError("This file has content that a normal Word file does not have.");
  try {
    return new DOMParser({
      onError: (level) => {
        if (level !== "warning") throw new Error("bad xml");
      },
    }).parseFromString(xml, "text/xml");
  } catch {
    throw new DocxError("This file is damaged and cannot be opened.");
  }
}

const isElement = (node: Node): node is Element => node.nodeType === 1;
const childElements = (node: Node): Element[] => Array.from(node.childNodes).filter(isElement);
const child = (node: Node | undefined, name: string) =>
  node && childElements(node).find((element) => element.localName === name);
const all = (node: Document | Element | null, name: string): Element[] =>
  node ? Array.from(node.getElementsByTagName(`w:${name}`)) : [];
const val = (element: Element | undefined, name = "val") => element?.getAttribute(`w:${name}`) ?? undefined;

// ---------- automatic numbers ("1.", "2.1", "(a)") ----------
// Word stores these as settings, not as text. Without them, the clauses would have no numbers.

const roman = (value: number) => {
  let left = value;
  let text = "";
  for (const [size, sign] of [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]] as const)
    for (; left >= size; left -= size) text += sign;
  return text;
};
const letters = (value: number) => String.fromCharCode(97 + ((value - 1) % 26)).repeat(Math.ceil(value / 26));

function formatNumber(value: number, format: string): string {
  switch (format) {
    case "none":
      return "";
    case "lowerLetter":
      return letters(value);
    case "upperLetter":
      return letters(value).toUpperCase();
    case "lowerRoman":
      return roman(value);
    case "upperRoman":
      return roman(value).toUpperCase();
    case "decimalZero":
      return String(value).padStart(2, "0");
    default:
      return String(value);
  }
}

function numberReader(files: Files): (paragraph: Element) => string {
  const numbering = parseXml(files["word/numbering.xml"]);
  if (!numbering) return () => "";
  const styles = new Map(all(parseXml(files["word/styles.xml"]), "style").map((style) => [val(style, "styleId") ?? "", style]));
  const lists = new Map(all(numbering, "abstractNum").map((list) => [val(list, "abstractNumId"), list]));
  const numbers = new Map(all(numbering, "num").map((number) => [val(number, "numId"), number]));
  const counters = new Map<Element, (number | undefined)[]>();
  const started = new Set<string>();

  const numPrOf = (holder: Element | undefined) => child(child(holder, "pPr"), "numPr");
  function styleNumber(styleId: string | undefined): { numId?: string; level?: string; styleId?: string } {
    const seen = new Set<string>();
    for (let id = styleId; id && !seen.has(id); id = val(child(styles.get(id), "basedOn"))) {
      seen.add(id);
      const numPr = numPrOf(styles.get(id));
      if (numPr) return { numId: val(child(numPr, "numId")), level: val(child(numPr, "ilvl")), styleId: id };
    }
    return {};
  }
  const defaultStyle = [...styles].find(([, style]) => val(style, "type") === "paragraph" && val(style, "default") === "1")?.[0];

  return (paragraph) => {
    const direct = numPrOf(paragraph);
    const byStyle = styleNumber(val(child(child(paragraph, "pPr"), "pStyle")) ?? defaultStyle);
    const numId = val(child(direct, "numId")) ?? byStyle.numId;
    if (!numId || numId === "0") return "";
    const number = numbers.get(numId);
    let list = lists.get(val(child(number, "abstractNumId")));
    const link = val(child(list, "numStyleLink"));
    if (link) list = lists.get(val(child(numbers.get(styleNumber(link).numId), "abstractNumId"))) ?? list;
    if (!number || !list) return "";

    const levels = childElements(list).filter(({ localName }) => localName === "lvl");
    const levelOfStyle = levels.find((level) => byStyle.styleId && val(child(level, "pStyle")) === byStyle.styleId);
    const level = Number(val(child(direct, "ilvl")) ?? byStyle.level ?? val(levelOfStyle, "ilvl") ?? 0);
    const overrides = childElements(number).filter(({ localName }) => localName === "lvlOverride");
    const override = (index: number) => overrides.find((item) => val(item, "ilvl") === String(index));
    const settings = (index: number) =>
      child(override(index), "lvl") ?? levels.find((item) => val(item, "ilvl") === String(index));
    const startOf = (index: number) =>
      Number(val(child(override(index), "startOverride")) ?? val(child(settings(index), "start")) ?? 1);

    const counter = counters.get(list) ?? [];
    counters.set(list, counter);
    if (!started.has(numId)) {
      started.add(numId);
      overrides.forEach((item) => {
        if (child(item, "startOverride")) counter[Number(val(item, "ilvl"))] = undefined;
      });
    }
    for (let index = 0; index < level; index++) counter[index] ??= startOf(index);
    counter[level] = counter[level] === undefined ? startOf(level) : counter[level] + 1;
    counter.length = level + 1;

    const format = val(child(settings(level), "numFmt")) ?? "decimal";
    if (format === "bullet") return "\u2022 ";
    const legal = child(settings(level), "isLgl");
    const label = (val(child(settings(level), "lvlText")) ?? "").replace(/%(\d)/g, (_, digit) => {
      const index = Number(digit) - 1;
      const own = val(child(settings(index), "numFmt")) ?? "decimal";
      return formatNumber(counter[index] ?? startOf(index), legal ? "decimal" : own);
    });
    return label.trim() ? `${label.trim()} ` : "";
  };
}

// ---------- text ----------

/** A piece of text and the place in the file it comes from. `node` is null for automatic numbers. */
type Piece = { node: Element | null; paragraph: Element; start: number; end: number; editable: boolean };

type Opened = { files: Files; path: string; document: Document; text: string; pieces: Piece[]; warnings: string[] };

/** Not contract text: settings, removed text, and copies of the same text for old Word versions. */
const skipped = new Set(["pPr", "rPr", "del", "moveFrom", "instrText", "delText", "Fallback", "sectPr", "tblPr", "trPr", "tcPr", "sdtPr"]);

function open(bytes: Uint8Array): Opened {
  const files = unpack(bytes);
  const relations = parseXml(files["_rels/.rels"]);
  const target = relations
    ? Array.from(relations.getElementsByTagName("Relationship")).find((item) => item.getAttribute("Type")?.endsWith("/officeDocument"))
    : undefined;
  const path = (target?.getAttribute("Target") ?? "word/document.xml").replace(/^\//, "");
  const document = parseXml(files[path]);
  const body = all(document, "body")[0];
  if (!document || !body) throw new DocxError("This is not a real Word file, or it is damaged.");

  const label = numberReader(files);
  const pieces: Piece[] = [];
  let text = "";
  let hasTextBox = false;

  function add(node: Element | null, paragraph: Element, value: string, editable: boolean) {
    if (!value) return;
    pieces.push({ node, paragraph, start: text.length, end: text.length + value.length, editable });
    text += value;
  }
  function walk(node: Element, paragraph: Element | null) {
    const name = node.localName ?? "";
    if (skipped.has(name)) return;
    if (name === "txbxContent") {
      hasTextBox ||= all(node, "t").some((item) => item.textContent?.trim());
      return;
    }
    if (name === "p" && !paragraph) {
      add(null, node, label(node), false);
      childElements(node).forEach((item) => walk(item, node));
      text += "\n";
      return;
    }
    if (paragraph) {
      if (name === "t") return add(node, paragraph, node.textContent ?? "", true);
      if (name === "tab") return add(node, paragraph, "\t", false);
      if (name === "br" || name === "cr") return add(node, paragraph, "\n", false);
      if (name === "noBreakHyphen") return add(node, paragraph, "-", false);
    }
    childElements(node).forEach((item) => walk(item, paragraph));
  }
  walk(body, null);

  const warnings: string[] = [];
  const hasNotes = ["word/footnotes.xml", "word/endnotes.xml"].some((file) =>
    all(parseXml(files[file]), "t").some((item) => item.textContent?.trim()),
  );
  if (hasTextBox) warnings.push("This file has text inside text boxes. That text was not checked, so read it yourself.");
  if (hasNotes) warnings.push("This file has footnotes or endnotes. They were not checked, so read them yourself.");
  if (all(document, "ins").length + all(document, "del").length > 0) {
    warnings.push("This file already has tracked changes. The review reads it as if they were all accepted.");
  }
  return { files, path, document, text, pieces, warnings };
}

/** All text of a Word file, one line per paragraph, with automatic numbers written out. */
export function readDocx(bytes: Uint8Array): { text: string; warnings: string[] } {
  const { text, warnings } = open(bytes);
  if (!text.trim()) throw new DocxError("No text was found in this file. If it is a scan or a picture, paste the text instead.");
  return { text, warnings };
}

const setText = (node: Element, value: string) => {
  node.textContent = value;
  node.setAttribute("xml:space", "preserve");
};

/** Changes only the given passages. Everything else in the file stays as it was. */
export function editDocx(bytes: Uint8Array, edits: TextEdit[]): Uint8Array {
  const { files, path, document, pieces } = open(bytes);
  const changed = new Set<Element>();

  // From last to first, so earlier positions stay correct.
  for (const edit of [...edits].sort((x, y) => y.start - x.start || y.end - x.end)) {
    const { start, end, text } = edit;
    const touched = pieces.filter((piece) => piece.start < end && start < piece.end);
    const target =
      touched.find(({ editable }) => editable) ??
      pieces.find((piece) => piece.editable && piece.start < start && start <= piece.end) ??
      pieces.find((piece) => piece.editable && piece.start === start);
    if (!target?.node && text) throw new DocxError("A change could not be placed in the Word file.");
    for (const piece of touched) {
      if (!piece.node || piece === target) continue;
      if (piece.editable) {
        const now = piece.node.textContent ?? "";
        setText(piece.node, now.slice(0, Math.max(0, start - piece.start)) + now.slice(Math.max(0, end - piece.start)));
        changed.add(piece.paragraph);
      } else piece.node.parentNode?.removeChild(piece.node);
    }
    if (target?.node) {
      const now = target.node.textContent ?? "";
      const from = Math.max(0, start - target.start);
      const to = Math.max(from, Math.min(end, target.end) - target.start);
      setText(target.node, now.slice(0, from) + text + now.slice(to));
      changed.add(target.paragraph);
    }
  }

  for (const paragraph of changed) {
    const texts = all(paragraph, "t");
    // A paragraph that lost all its text would leave an empty line, maybe with a number.
    if (texts.every((node) => !node.textContent)) {
      const parent = paragraph.parentNode;
      const isLast = parent && childElements(parent).filter(({ localName }) => localName === "p").length === 1;
      if (parent && !isLast && all(paragraph, "sectPr").length === 0) parent.removeChild(paragraph);
      continue;
    }
    // Word ignores a line break inside text, so it needs its own element.
    for (const node of texts) {
      const [first, ...rest] = (node.textContent ?? "").split("\n");
      if (rest.length === 0) continue;
      setText(node, first);
      let last: Element = node;
      for (const line of rest) {
        const lineBreak = document.createElement("w:br");
        const next = document.createElement("w:t");
        setText(next, line);
        last.parentNode?.insertBefore(lineBreak, last.nextSibling);
        last.parentNode?.insertBefore(next, lineBreak.nextSibling);
        last = next;
      }
    }
  }

  return zipSync({ ...files, [path]: strToU8(new XMLSerializer().serializeToString(document)) });
}

// ---------- a new file, for pasted text ----------

export type Paragraph = { title?: boolean; runs: { text: string; bold?: boolean }[] };

const escape = (text: string) =>
  text
    // Characters that are not allowed in XML would make Word refuse the file.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function makeDocx(paragraphs: Paragraph[]): Uint8Array {
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const word = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const types = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  const run = ({ text, bold }: Paragraph["runs"][number]) =>
    `<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}${escape(text)
      .split("\t")
      .map((part) => `<w:t xml:space="preserve">${part}</w:t>`)
      .join("<w:tab/>")}</w:r>`;
  const body = paragraphs
    .map(({ title, runs }) => `<w:p>${title ? '<w:pPr><w:pStyle w:val="Title"/></w:pPr>' : ""}${runs.map(run).join("")}</w:p>`)
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${types}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${types}.styles+xml"/></Types>`,
    ),
    "_rels/.rels": strToU8(
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="word/document.xml"/></Relationships>`,
    ),
    "word/_rels/document.xml.rels": strToU8(
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
    ),
    "word/styles.xml": strToU8(
      `${head}<w:styles ${word}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style></w:styles>`,
    ),
    "word/document.xml": strToU8(
      `${head}<w:document ${word}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    ),
  });
}
