"use client";

import { ArrowRight } from "lucide-react";
import { type FormEvent, useEffect, useRef } from "react";

import { AUTHOR_NAME_MAX_LENGTH } from "@/server/features/compliment-jar/compliment-jar.config";
import { normalizeNoteText } from "@/server/features/compliment-jar/compliment-jar.text-rules";

import styles from "../../compliment-jar.module.css";
import { usePenFriendlyText } from "../../logic/use-pen-friendly-text";
import EmojiHint from "../emoji-hint";

type NameStepProps = {
  initialName: string;
  recipientName: string;
  onSubmit: (authorName: string) => void;
};

export default function NameStep({ initialName, recipientName, onSubmit }: NameStepProps) {
  const nameInput = usePenFriendlyText(initialName);
  const inputRef = useRef<HTMLInputElement>(null);
  const cleanedName = normalizeNoteText(nameInput.text);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (cleanedName) onSubmit(cleanedName);
  };

  return (
    <form onSubmit={handleSubmit} className={`flex w-full flex-col items-center text-center ${styles.stepEnter}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#ffd166]/80">Step 1 of 2</p>
      <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">Who are you?</h2>
      <p className="mt-3 max-w-xs text-sm text-white/65">
        Your name goes on the slip so {recipientName} knows who it&apos;s from.
      </p>

      <div key={nameInput.emojiRejectionCount} className={`mt-8 w-full max-w-sm ${nameInput.emojiRejectionCount ? styles.shake : ""}`}>
        <input
          ref={inputRef}
          value={nameInput.text}
          onChange={(event) => nameInput.setText(event.target.value)}
          maxLength={AUTHOR_NAME_MAX_LENGTH}
          autoComplete="given-name"
          enterKeyHint="next"
          placeholder="Your name"
          aria-label="Your name"
          className="w-full rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-center text-2xl font-semibold text-white placeholder:text-white/30 outline-none backdrop-blur transition focus:border-[#ffd166]/70 focus:bg-white/15 focus:ring-4 focus:ring-[#ffd166]/20"
        />
      </div>
      <div className="mt-3 h-8">
        <EmojiHint isVisible={nameInput.isEmojiHintVisible} />
      </div>

      <button
        type="submit"
        disabled={!cleanedName}
        className={`mt-4 flex items-center gap-2 rounded-full px-8 py-4 text-lg font-bold ${styles.primaryButton}`}
      >
        Next
        <ArrowRight className="h-5 w-5" />
      </button>
    </form>
  );
}
