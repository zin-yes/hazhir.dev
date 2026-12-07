"use client";

import { Loader2, PartyPopper, Send, Shuffle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
} from "@/server/features/compliment-jar/compliment-jar.config";
import { normalizeNoteText } from "@/server/features/compliment-jar/compliment-jar.text-rules";

import styles from "../../compliment-jar.module.css";
import { foldSlipIntoJar } from "../../logic/fold-slip-into-jar";
import { handwritingFont } from "../../logic/handwriting-font";
import type { JarPhysicsWorld } from "../../logic/jar-physics";
import { usePenFriendlyText } from "../../logic/use-pen-friendly-text";
import EmojiHint from "../emoji-hint";
import JarScene from "../jar-scene";
import NoteProgressPips from "../note-progress-pips";

const WRITING_PROMPTS = [
  "A time {name} made you laugh",
  "Something {name} is secretly great at",
  "Your favourite memory with {name}",
  "Why the office is better with {name} in it",
  "The best advice {name} ever gave you",
  "Something {name} did that you never thanked them for",
];

const LID_OPEN_LEAD_SECONDS = 2.2;

type WriteStepProps = {
  jarWorld: JarPhysicsWorld;
  authorName: string;
  recipientName: string;
  submittedMessages: string[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (message: string) => Promise<boolean>;
  onSlipReachedJar: () => void;
  onChangeName: () => void;
  onFinish: () => void;
};

export default function WriteStep({
  jarWorld,
  authorName,
  recipientName,
  submittedMessages,
  isSubmitting,
  errorMessage,
  onSubmit,
  onSlipReachedJar,
  onChangeName,
  onFinish,
}: WriteStepProps) {
  const messageInput = usePenFriendlyText();
  const submittedCount = submittedMessages.length;
  const [promptIndex, setPromptIndex] = useState(() => submittedCount % WRITING_PROMPTS.length);
  const [slipGeneration, setSlipGeneration] = useState(0);
  const [isFolding, setIsFolding] = useState(false);

  const jarRef = useRef<HTMLDivElement>(null);
  const packetRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);
  const topFlapRef = useRef<HTMLDivElement>(null);
  const leftFlapRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const cleanedMessage = normalizeNoteText(messageInput.text);
  const charactersLeft = MESSAGE_MAX_LENGTH - messageInput.text.length;
  const canSubmit = cleanedMessage.length >= MESSAGE_MIN_LENGTH && !isSubmitting && !isFolding;
  const currentPrompt = WRITING_PROMPTS[promptIndex]!.replace("{name}", recipientName);
  const shouldInviteAnother = submittedCount > 0 && messageInput.text.length === 0;

  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true });
  }, [slipGeneration]);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSubmit) return;
    const wasSaved = await onSubmit(cleanedMessage);
    if (!wasSaved) return;

    const elements = {
      packet: packetRef.current,
      paper: paperRef.current,
      ink: inkRef.current,
      topFlap: topFlapRef.current,
      leftFlap: leftFlapRef.current,
    };
    setIsFolding(true);
    jarWorld.holdLidOpen(LID_OPEN_LEAD_SECONDS);
    if (jarRef.current && elements.packet && elements.paper && elements.ink && elements.topFlap && elements.leftFlap) {
      await foldSlipIntoJar(
        {
          packet: elements.packet,
          paper: elements.paper,
          ink: elements.ink,
          topFlap: elements.topFlap,
          leftFlap: elements.leftFlap,
        },
        jarRef.current,
      );
    }
    onSlipReachedJar();
    messageInput.resetText("");
    setPromptIndex((index) => (index + 1) % WRITING_PROMPTS.length);
    setSlipGeneration((generation) => generation + 1);
    setIsFolding(false);
  };

  return (
    <form onSubmit={handleSubmit} className={`flex w-full flex-col items-center ${styles.stepEnter}`}>
      <div ref={jarRef} className="flex w-full justify-center">
        <JarScene world={jarWorld} className="h-48 w-full max-w-[18rem] sm:h-60" />
      </div>

      <div className="mt-1 flex w-full max-w-md items-center justify-between text-xs text-white/60">
        <button
          type="button"
          onClick={onChangeName}
          className="rounded-full px-2 py-1 transition hover:bg-white/10 hover:text-white"
        >
          From <span className="font-semibold text-white">{authorName}</span> (change)
        </button>
        <NoteProgressPips submittedCount={submittedCount} />
      </div>

      <div className="mt-3 flex h-11 items-center">
        {shouldInviteAnother ? (
          <span
            className={`rounded-full border border-[#ffd166]/60 bg-[#ffd166]/15 px-5 py-2 text-lg font-extrabold text-[#ffe7a8] ${styles.attentionBlink}`}
          >
            Write another!
          </span>
        ) : (
          <h2 className={`text-3xl font-extrabold ${styles.headline}`}>Note #{submittedCount + 1}</h2>
        )}
      </div>

      <button
        type="button"
        onClick={() => setPromptIndex((index) => (index + 1) % WRITING_PROMPTS.length)}
        className="mt-2 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
      >
        <Shuffle className="h-3.5 w-3.5 text-[#ffd166]" />
        Idea: {currentPrompt}
      </button>

      <div
        key={slipGeneration}
        ref={packetRef}
        className={`relative mt-5 w-full max-w-md ${slipGeneration > 0 ? styles.slipEnter : "-rotate-[0.6deg]"}`}
      >
        <div
          key={messageInput.emojiRejectionCount}
          ref={paperRef}
          className={`relative rounded-md ${styles.paperSlip} ${styles.paperSlipAlignedToTextarea} ${
            messageInput.emojiRejectionCount ? styles.shake : ""
          }`}
        >
          <div ref={inkRef}>
            <textarea
              ref={textareaRef}
              value={messageInput.text}
              onChange={(event) => messageInput.setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void handleSubmit();
              }}
              readOnly={isFolding}
              maxLength={MESSAGE_MAX_LENGTH}
              rows={5}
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
        </div>
        <div
          ref={topFlapRef}
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-md opacity-0 ${styles.paperBack}`}
          style={{ transformOrigin: "50% 100%" }}
        />
        <div
          ref={leftFlapRef}
          aria-hidden
          className={`pointer-events-none absolute bottom-0 left-0 h-1/2 w-1/2 rounded-bl-md opacity-0 ${styles.paperBack}`}
          style={{ transformOrigin: "100% 50%" }}
        />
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
        disabled={!canSubmit}
        className={`mt-2 flex items-center gap-2 rounded-full px-8 py-4 text-lg font-bold ${styles.primaryButton}`}
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        Fold it into the jar
      </button>

      {submittedCount > 0 && (
        <>
          <button
            type="button"
            onClick={onFinish}
            disabled={isFolding}
            className="mt-4 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <PartyPopper className="h-4 w-4" />
            I&apos;m done, {submittedCount === 1 ? "1 note" : `${submittedCount} notes`} in
          </button>
          <ul className="mt-6 flex w-full max-w-md flex-col gap-2">
            {submittedMessages.map((message, messageIndex) => (
              <li
                key={messageIndex}
                className={`${handwritingFont.className} rounded-md bg-white/5 px-4 py-2 text-lg leading-6 text-white/70`}
              >
                {message}
              </li>
            ))}
          </ul>
        </>
      )}
    </form>
  );
}
