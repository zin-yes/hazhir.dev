"use client";

import { COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON } from "@/server/features/compliment-jar/compliment-jar.config";

import styles from "../compliment-jar.module.css";

export default function NoteProgressPips({ submittedCount }: { submittedCount: number }) {
  const pipCount = Math.max(COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON, submittedCount);
  return (
    <div className="flex items-center gap-1.5" aria-label={`${submittedCount} notes written`}>
      {Array.from({ length: pipCount }, (_, pipIndex) => {
        const isFilled = pipIndex < submittedCount;
        return (
          <span
            key={pipIndex}
            className={`h-3 w-5 rounded-[3px] border transition-colors ${
              isFilled ? `border-transparent bg-[#fdf6e3] ${styles.pipFilled}` : "border-white/30 bg-white/5"
            }`}
          />
        );
      })}
    </div>
  );
}
