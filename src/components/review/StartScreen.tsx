"use client";

import { useState, type DragEvent } from "react";
import { inputLimits } from "@/lib/inputLimits";
import type { ReviewInput } from "@/lib/reviewTypes";
import { AppButton, appButtonClass } from "./AppButton";
import { AppLink } from "./AppLink";
import { Icon } from "./Icon";
import { Screen } from "./Screen";

const characterLimit = inputLimits.textCharacters.toLocaleString("en-US");

function fileProblem(files: FileList): string | null {
  if (files.length > 1) return "Add one contract at a time.";
  const file = files[0];
  if (!file.name.toLowerCase().endsWith(".docx"))
    return `"${file.name}" is not a .docx file. Save the contract as .docx, or paste its text.`;
  if (file.size === 0) return `"${file.name}" is empty. Choose another file.`;
  if (file.size > inputLimits.fileBytes)
    return `"${file.name}" is larger than ${inputLimits.fileText}. Paste its text instead.`;
  return null;
}

export function StartScreen({
  text,
  onText,
  onStart,
}: {
  text: string;
  onText: (text: string) => void;
  onStart: (input: ReviewInput) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [textError, setTextError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function choose(files: FileList | null) {
    if (!files?.length) return;
    const problem = fileProblem(files);
    setFileError(problem);
    setFile(problem ? null : files[0]);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files);
  }

  function reviewText() {
    if (!text.trim()) return setTextError("Paste the contract text first.");
    if (text.length > inputLimits.textCharacters)
      return setTextError(`The text is over the limit of ${characterLimit} characters.`);
    onStart({ kind: "text", text });
  }

  return (
    <Screen
      wide
      title="Review a contract"
      intro="Add the contract your vendor sent you, or open the sample to see how a review looks."
    >
        <div className="rounded-md border-2 border-ink bg-white p-4">
          <p className="font-semibold">Do not upload confidential contracts.</p>
          <p className="mt-1">
            Your contract text is sent to Google Gemini. This demo uses its free tier, so
            Google may use the text to improve its products, and people at Google may read it. This app does
            not store it.
          </p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <section aria-labelledby="upload-title" className="card flex flex-col p-5 md:p-6">
            <h2 id="upload-title" className="font-serif text-2xl">
              Upload a Word file
            </h2>
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
              className={`mt-4 flex min-h-52 flex-1 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-5 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-(--focus) ${
                dragging ? "border-coral bg-coral-soft" : "border-control hover:bg-page"
              }`}
            >
              <Icon name="upload" className="size-7 text-ink" />
              <span className="mt-3 max-w-full font-semibold wrap-anywhere">
                {file ? file.name : "Drop a .docx file here, or choose one"}
              </span>
              <span className="mt-1 text-sm text-muted">
                {file ? "Choose another file to replace it" : `One file, up to ${inputLimits.fileText}`}
              </span>
              <input
                type="file"
                accept=".docx"
                className="sr-only"
                aria-describedby="file-error"
                onChange={(event) => {
                  choose(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <p id="file-error" role="alert" className="mt-2 text-sm font-medium text-label-red empty:hidden">
              {fileError}
            </p>
            <AppButton
              variant="primary"
              className="mt-4 self-start"
              onClick={() =>
                file ? onStart({ kind: "file", file }) : setFileError((now) => now ?? "Choose a .docx file first.")
              }
            >
              Review this file
            </AppButton>
          </section>

          <section aria-labelledby="paste-title" className="card flex flex-col p-5 md:p-6">
            <h2 id="paste-title" className="font-serif text-2xl">
              <label htmlFor="contract-text">Paste the contract text</label>
            </h2>
            <textarea
              id="contract-text"
              value={text}
              aria-describedby="text-count text-error"
              onChange={(event) => {
                onText(event.target.value);
                setTextError(null);
              }}
              className="mt-4 min-h-52 w-full flex-1 resize-y rounded-md border border-control p-3"
            />
            <p id="text-count" className="mt-2 text-sm text-muted">
              {text.length.toLocaleString("en-US")} of {characterLimit} characters
            </p>
            <p id="text-error" role="alert" className="mt-2 text-sm font-medium text-label-red empty:hidden">
              {textError}
            </p>
            <AppButton variant="primary" className="mt-4 self-start" onClick={reviewText}>
              Review this text
            </AppButton>
          </section>
        </div>

        <section
          aria-labelledby="sample-title"
          className="card mt-4 flex flex-wrap items-center justify-between gap-4 p-5 md:p-6"
        >
          <div className="max-w-xl">
            <h2 id="sample-title" className="font-serif text-2xl">
              No contract at hand?
            </h2>
            <p className="mt-1 text-muted">
              The sample is a short vendor agreement. It gets the same live review as your own contract.
            </p>
          </div>
          <AppLink href="/review?sample=1" className={appButtonClass()}>
            Try the sample contract
          </AppLink>
        </section>
    </Screen>
  );
}
