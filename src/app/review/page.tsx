import type { Metadata } from "next";
import { ReviewApp } from "@/components/review/ReviewApp";
import { ScreenPreview } from "@/components/review/ScreenPreview";
import { appConfig } from "@/lib/config";

export const metadata: Metadata = { title: `Review a contract | ${appConfig.name}` };

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { sample, preview } = await searchParams;

  // Lets us look at screens the missing engine cannot reach yet. Never in production.
  if (process.env.NODE_ENV === "development" && (preview === "working" || preview === "error")) {
    return <ScreenPreview name={preview} />;
  }

  const isSample = sample === "1";
  return <ReviewApp key={isSample ? "sample" : "start"} sample={isSample} />;
}
