import type { Metadata } from "next";
import Link from "next/link";
import { appConfig } from "@/lib/config";

export const metadata: Metadata = { title: `Review a contract | ${appConfig.name}` };

export default function ReviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16">
      <h1 className="text-3xl font-semibold">Review a contract</h1>
      <p className="mt-4 text-lg text-muted">The review tool is not built yet. It will appear here.</p>
      <Link href="/" className="mt-8 w-fit text-accent underline underline-offset-4">
        Back to home
      </Link>
    </main>
  );
}
