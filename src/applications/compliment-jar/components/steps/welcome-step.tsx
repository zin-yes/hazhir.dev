"use client";

import { Clock, Sparkles } from "lucide-react";

import styles from "../../compliment-jar.module.css";
import type { JarPhysicsWorld } from "../../logic/jar-physics";
import JarScene from "../jar-scene";

type WelcomeStepProps = {
  jarWorld: JarPhysicsWorld;
  recipientName: string;
  totalNotes: number;
  timeLeftLabel: string;
  returningAuthorName: string;
  onStart: () => void;
};

export default function WelcomeStep({
  jarWorld,
  recipientName,
  totalNotes,
  timeLeftLabel,
  returningAuthorName,
  onStart,
}: WelcomeStepProps) {
  return (
    <div className={`flex flex-col items-center text-center ${styles.stepEnter}`}>
      <JarScene world={jarWorld} className="h-64 w-full max-w-sm sm:h-80" />

      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#ffd166]/80">Secret Santa</p>
      <h1 className={`mt-2 text-4xl font-extrabold leading-tight sm:text-5xl ${styles.headline}`}>
        Fill {recipientName}&apos;s jar
      </h1>
      <p className="mt-4 max-w-sm text-base leading-relaxed text-white/75">
        Share <span className="font-semibold text-white">2 or 3</span> compliments or fun memories about{" "}
        {recipientName}. Each one gets handwritten on a paper slip and dropped into a real jar.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-white/70">
        <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
          {totalNotes === 1 ? "1 note" : `${totalNotes} notes`} in the jar
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
          <Clock className="h-3.5 w-3.5" />
          {timeLeftLabel}
        </span>
      </div>

      <button
        type="button"
        onClick={onStart}
        className={`mt-8 flex items-center gap-2 rounded-full px-8 py-4 text-lg font-bold ${styles.primaryButton}`}
      >
        <Sparkles className="h-5 w-5" />
        {returningAuthorName ? `Keep going, ${returningAuthorName}` : "Let's go"}
      </button>
      <p className="mt-3 text-xs text-white/45">No account needed. Takes about a minute.</p>
    </div>
  );
}
