import Link from "next/link";
import { appConfig } from "@/lib/config";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16">
      <h1 className="text-4xl font-semibold">{appConfig.name}</h1>
      <p className="mt-4 text-lg text-muted">{appConfig.tagline}</p>
      <Link
        href="/review"
        className="mt-8 w-fit rounded-md bg-accent px-5 py-3 font-medium text-white hover:opacity-90"
      >
        Review a contract
      </Link>
      <p className="mt-8 text-sm text-muted">Setup complete. This page is a placeholder.</p>
    </main>
  );
}
