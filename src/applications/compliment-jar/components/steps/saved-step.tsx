"use client";

import { PartyPopper, Plus } from "lucide-react";

import { COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON } from "@/server/features/compliment-jar/compliment-jar.config";

import styles from "../../compliment-jar.module.css";
import { handwritingFont } from "../../logic/handwriting-font";
import type { JarPhysicsWorld } from "../../logic/jar-physics";
import JarScene from "../jar-scene";
import NoteProgressPips from "../note-progress-pips";

type SavedStepProps = {
  jarWorld: JarPhysicsWorld;
  authorName: string;
  recipientName: string;
  submittedMessages: string[];
  totalNotes: number;
  onAddAnother: () => void;
  onFinish: () => void;
};

function encouragement(submittedCount: number, recipientName: string): string {
  if (submittedCount === 1) return `Lovely! ${recipientName} is going to smile at that one. Got another?`;
  if (submittedCount < COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON) return "Two down! One more makes it a hat trick.";
  if (submittedCount === COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON) return "Hat trick! You're officially a legend.";
  return "Overachiever! The jar thanks you.";
}

export default function SavedStep({
  jarWorld,
  authorName,
  recipientName,
  submittedMessages,
  totalNotes,
  onAddAnother,
  onFinish,
}: SavedStepProps) {
  const submittedCount = submittedMessages.length;
  const hasReachedSuggestion = submittedCount >= COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON;

  return (
    <div className={`flex w-full flex-col items-center text-center ${styles.stepEnter}`}>
      <JarScene world={jarWorld} className="h-64 w-full max-w-sm sm:h-80" />
      <h2 className={`mt-3 text-3xl font-extrabold sm:text-4xl ${styles.headline}`}>Into the jar!</h2>
      <p className="mt-2 max-w-sm text-sm text-white/70">{encouragement(submittedCount, recipientName)}</p>
      <div className="mt-4">
        <NoteProgressPips submittedCount={submittedCount} />
      </div>

      <ul className="mt-6 flex w-full max-w-md flex-col gap-3">
        {submittedMessages.map((message, messageIndex) => (
          <li
            key={messageIndex}
            style={{ transform: `rotate(${messageIndex % 2 === 0 ? -0.8 : 0.8}deg)` }}
            className={`${styles.paperSlip} rounded-md px-5 py-3 text-left`}
          >
            <p className={`${handwritingFont.className} whitespace-pre-wrap text-[22px] leading-7 text-[#2b2140]`}>
              {message}
            </p>
            <p className="mt-1 text-right text-[11px] font-semibold uppercase tracking-wider text-[#2b2140]/45">
              {authorName}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={onAddAnother}
          className={`flex items-center justify-center gap-2 rounded-full px-7 py-4 text-lg font-bold ${
            hasReachedSuggestion ? "border border-white/20 bg-white/10 !text-white backdrop-blur" : styles.primaryButton
          }`}
        >
          <Plus className="h-5 w-5" />
          Write another
        </button>
        <button
          type="button"
          onClick={onFinish}
          className={`flex items-center justify-center gap-2 rounded-full px-7 py-4 text-lg font-bold ${
            hasReachedSuggestion ? `${styles.primaryButton}` : "border border-white/20 bg-white/10 text-white backdrop-blur"
          }`}
        >
          <PartyPopper className="h-5 w-5" />
          I&apos;m done
        </button>
      </div>
    </div>
  );
}
