"use client";

import { PenLine } from "lucide-react";

export default function EmojiHint({ isVisible }: { isVisible: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 rounded-full bg-[#ff6b9a]/20 px-3 py-1.5 text-xs font-medium text-[#ffd0de] transition-all duration-300 ${
        isVisible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
      }`}
    >
      <PenLine className="h-3.5 w-3.5" />
      No emojis please, every note gets handwritten on paper.
    </div>
  );
}
