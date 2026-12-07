import type { Metadata } from "next";

import OperatingSystemPage from "../../page";

export const metadata: Metadata = {
  title: "Sai's jar",
  robots: { index: false, follow: false },
};

export default function ComplimentJarNotesPage() {
  return <OperatingSystemPage />;
}
