/** Server-side check of what the browser sent. The browser checks too, but it cannot be trusted. */
import { DocxError, readDocx } from "./docx.ts";
import { inputLimits } from "./inputLimits.ts";
import type { ReviewError } from "./reviewTypes.ts";

type ReadInput = { ok: true; text: string; warnings: string[]; only: string[] | undefined } | { ok: false; error: ReviewError };

const refuse = (title: string, message: string): ReadInput => ({ ok: false, error: { title, message, canRetry: false } });

export async function readInput(form: FormData): Promise<ReadInput> {
  const file = form.get("file");
  const pasted = form.get("text");
  const ids = form.get("only");
  if (ids !== null && (typeof ids !== "string" || !/^c\d{1,3}(,c\d{1,3})*$/.test(ids))) {
    return refuse("This request is not valid", "Start the review again.");
  }
  const only = ids?.split(",");

  let text: string;
  let warnings: string[] = [];
  if (file instanceof File) {
    if (!file.name.toLowerCase().endsWith(".docx")) return refuse("This file type is not supported", "Use a .docx file, or paste the text.");
    if (file.size > inputLimits.fileBytes) return refuse("This file is too large", `The limit is ${inputLimits.fileText}. Paste the text instead.`);
    try {
      ({ text, warnings } = readDocx(new Uint8Array(await file.arrayBuffer())));
    } catch (error) {
      return refuse("This file could not be read", error instanceof DocxError ? error.message : "It may be damaged. Save it again in Word, or paste the text.");
    }
  } else if (typeof pasted === "string") {
    text = pasted;
  } else return refuse("There is no contract", "Add a .docx file or paste the text.");

  if (!text.trim()) return refuse("The contract is empty", "Add a .docx file with text, or paste the text.");
  if (text.length > inputLimits.textCharacters) {
    return refuse("This contract is too long", `The limit is ${inputLimits.textCharacters.toLocaleString("en-US")} characters. This one has ${text.length.toLocaleString("en-US")}.`);
  }
  return { ok: true, text, warnings, only };
}
