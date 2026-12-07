"use client";

import { Heart, PartyPopper, Plus } from "lucide-react";

import styles from "../../compliment-jar.module.css";
import type { JarPhysicsWorld } from "../../logic/jar-physics";
import JarScene from "../jar-scene";

type DoneStepProps = {
  jarWorld: JarPhysicsWorld;
  authorName: string;
  recipientName: string;
  totalNotes: number;
  onCelebrateAgain: () => void;
  onWriteAnother: () => void;
};

export default function DoneStep({
  jarWorld,
  authorName,
  recipientName,
  totalNotes,
  onCelebrateAgain,
  onWriteAnother,
}: DoneStepProps) {
  return (
    <div className={`flex flex-col items-center text-center ${styles.stepEnter}`}>
      <button type="button" onClick={onCelebrateAgain} aria-label="Celebrate again" className="flex w-full justify-center transition active:scale-95">
        <JarScene world={jarWorld} className="h-64 w-full max-w-sm sm:h-80" />
      </button>
      <h2 className={`mt-4 text-4xl font-extrabold sm:text-5xl ${styles.headline}`}>Thank you, {authorName}!</h2>
      <p className="mt-4 max-w-sm text-base leading-relaxed text-white/75">
        Your notes are safely in the jar with {totalNotes - 1 === 1 ? "1 other" : `${Math.max(totalNotes - 1, 0)} others`}.
        Keep it a secret from {recipientName}
        <Heart className="ml-1 inline h-4 w-4 fill-[#ff6b9a] text-[#ff6b9a]" />
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onCelebrateAgain}
          className={`flex items-center justify-center gap-2 rounded-full px-7 py-4 text-lg font-bold ${styles.primaryButton}`}
        >
          <PartyPopper className="h-5 w-5" />
          Pop again
        </button>
        <button
          type="button"
          onClick={onWriteAnother}
          className={`flex items-center justify-center gap-2 rounded-full border border-[#ffd166]/60 bg-[#ffd166]/15 px-7 py-4 text-lg font-bold text-[#ffe7a8] transition hover:bg-[#ffd166]/25 ${styles.attentionBlink}`}
        >
          <Plus className="h-5 w-5" />
          I thought of another
        </button>
      </div>
    </div>
  );
}
