import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { isComplimentJarOpen } from "@/server/features/compliment-jar/compliment-jar.config";

import OperatingSystemPage from "../page";

export const metadata: Metadata = {
  title: "A jar for Sai",
  description: "Secret Santa: drop 2-3 compliments or fun memories about Sai into the jar.",
  robots: { index: false, follow: false },
};

// The form disappears for good once the jar closes, so this route stops existing.
export default async function ComplimentJarPage() {
  await connection();
  if (!isComplimentJarOpen()) notFound();
  return <OperatingSystemPage />;
}
