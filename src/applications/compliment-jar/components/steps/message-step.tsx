"use client";

import { Loader2, Send, Shuffle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
} from "@/server/features/compliment-jar/compliment-jar.config";
import { normalizeNoteText } from "@/server/features/compliment-jar/compliment-jar.text-rules";

import styles from "../../compliment-jar.module.css";
import { handwritingFont } from "../../logic/handwriting-font";
import { usePenFriendlyText } from "../../logic/use-pen-friendly-text";
import EmojiHint from "../emoji-hint";
import NoteProgressPips from "../note-progress-pips";

const WRITING_PROMPTS = [
  "A time {name} made you laugh",
  "Something {name} is secretly great at",
  "Your favourite memory with {name}",
  "Why the office is better with {name} in it",
  "The best advice {name} ever gave you",
  "Something {name} did that you never thanked them for",
];

type MessageStepProps = {
  authorName: string;
  recipientName: string;
  submittedCount: number;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (message: string) => Promise<boolean>;
  onSlipSent: () => void;
  onChangeName: () => void;
};

export default function MessageStep({
  authorName,
  recipientName,
  submittedCount,
  isSubmitting,
  errorMessage,
  onSubmit,
  onSlipSent,
  onChangeName,
}: MessageStepProps) {
  const [isSendingAway, setIsSendingAway] = useState(false);
  const messageInput = usePenFriendlyText();
  const [promptIndex, setPromptIndex] = useState(() => submittedCount % WRITING_PROMPTS.length);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cleanedMessage = normalizeNoteText(messageInput.text);
  const charactersLeft = MESSAGE_MAX_LENGTH - messageInput.text.length;
  const canSubmit = cleanedMessage.length >= MESSAGE_MIN_LENGTH && !isSubmitting;
  const currentPrompt = WRITING_PROMPTS[promptIndex]!.replace("{name}", recipientName);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSubmit) return;
    const wasSaved = await onSubmit(cleanedMessage);
    if (!wasSaved) return;
    setIsSendingAway(true);
  };

  const finishSendingAway = () => {
    messageInput.resetText("");
    setIsSendingAway(false);
    onSlipSent();
  };

  return (
    <form onSubmit={handleSubmit} className={`flex w-full flex-col items-center ${styles.stepEnter}`}>
      <div className="flex w-full max-w-md items-center justify-between text-xs text-white/60">
        <button type="button" onClick={onChangeName} className="rounded-full px-2 py-1 transition hover:bg-white/10 hover:text-white">
          From <span className="font-semibold text-white">{authorName}</span> (change)
        </button>
        <NoteProgressPips submittedCount={submittedCount} />
      </div>

      <h2 className="mt-5 text-center text-3xl font-extrabold text-white sm:text-4xl">
        Note #{submittedCount + 1}
      </h2>
      <button
        type="button"
        onClick={() => setPromptIndex((index) => (index + 1) % WRITING_PROMPTS.length)}
        className="mt-3 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
      >
        <Shuffle className="h-3.5 w-3.5 text-[#ffd166]" />
        Idea: {currentPrompt}
      </button>

      <div
        key={messageInput.emojiRejectionCount}
        onAnimationEnd={(event) => {
          if (event.animationName.includes("send-away")) finishSendingAway();
        }}
        className={`relative mt-6 w-full max-w-md -rotate-[0.6deg] rounded-md ${styles.paperSlip} ${styles.paperSlipAlignedToTextarea} ${
          isSendingAway ? styles.sendAway : messageInput.emojiRejectionCount ? styles.shake : ""
        }`}
      >
        <textarea
          ref={textareaRef}
          value={messageInput.text}
          onChange={(event) => messageInput.setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void handleSubmit();
          }}
          maxLength={MESSAGE_MAX_LENGTH}
          rows={6}
          placeholder={`Dear ${recipientName}...`}
          aria-label={`Your compliment or memory about ${recipientName}`}
          className={`${handwritingFont.className} ${styles.paperSlipTextarea} block w-full resize-none bg-transparent pb-4 pr-5 pt-4 text-[26px] text-[#2b2140] placeholder:text-[#2b2140]/35 outline-none`}
        />
        <span
          className={`absolute bottom-2 right-3 text-[11px] font-semibold tabular-nums ${
            charactersLeft < 40 ? "text-[#d6336c]" : "text-[#2b2140]/40"
          }`}
        >
          {charactersLeft}
        </span>
      </div>

      <div className="mt-3 flex h-8 items-center">
        {errorMessage ? (
          <p role="alert" className="text-sm font-medium text-[#ffb3c7]">
            {errorMessage}
          </p>
        ) : (
          <EmojiHint isVisible={messageInput.isEmojiHintVisible} />
        )}
      </div>

      <button
        type="submit"
        disabled={!canSubmit || isSendingAway}
        className={`mt-3 flex items-center gap-2 rounded-full px-8 py-4 text-lg font-bold ${styles.primaryButton}`}
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        Drop it in the jar
      </button>
    </form>
  );
}
