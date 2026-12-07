"use client";

import { useRef } from "react";

import CelebrationCanvas, { type CelebrationHandle } from "./components/celebration-canvas";
import NotesViewer from "./components/notes-viewer";
import WriteFlow from "./components/write-flow";
import styles from "./compliment-jar.module.css";

export type ComplimentJarMode = "write" | "read";

export default function ComplimentJarApplication({ mode = "write" }: { mode?: ComplimentJarMode }) {
  const celebrationRef = useRef<CelebrationHandle>(null);

  return (
    <div data-compliment-jar-root className={`relative h-full w-full overflow-hidden text-white ${styles.backdrop}`}>
      <CelebrationCanvas layer="ambient-sparkles" />
      <div className="relative z-10 h-full w-full overflow-y-auto overscroll-contain">
        <div className="relative flex min-h-full w-full flex-col items-center justify-center px-5 py-10 sm:px-8">
          {mode === "read" ? <NotesViewer celebration={celebrationRef} /> : <WriteFlow celebration={celebrationRef} />}
        </div>
      </div>
      <CelebrationCanvas ref={celebrationRef} layer="confetti" />
    </div>
  );
}
