"use client";

import { Check, Copy, EyeOff, Loader2, LogIn, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { signInWithGoogle } from "@/auth/client";
import { trpc } from "@/lib/trpc/client";
import { COMPLIMENT_JAR_RECIPIENT_NAME } from "@/server/features/compliment-jar/compliment-jar.config";

import styles from "../compliment-jar.module.css";
import { handwritingFont } from "../logic/handwriting-font";
import { useWrittenNoteIds } from "../logic/use-written-note-ids";
import type { CelebrationHandle } from "./celebration-canvas";
import { JarPhysicsWorld } from "../logic/jar-physics";
import JarScene from "./jar-scene";

const NOTES_REFRESH_MILLISECONDS = 20_000;

export default function NotesViewer({ celebration }: { celebration: React.RefObject<CelebrationHandle | null> }) {
  const accessQuery = trpc.complimentJar.viewerAccess.useQuery();
  const canViewNotes = accessQuery.data?.canViewNotes ?? false;
  const notesQuery = trpc.complimentJar.listNotes.useQuery(undefined, {
    enabled: canViewNotes,
    refetchInterval: NOTES_REFRESH_MILLISECONDS,
  });
  const { writtenNoteIds, toggleWritten } = useWrittenNoteIds();
  const [hideWritten, setHideWritten] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  const notes = notesQuery.data ?? [];
  const [jarWorld] = useState(() => new JarPhysicsWorld());

  useEffect(() => {
    jarWorld.syncToNoteCount(notesQuery.data?.length ?? (canViewNotes ? 0 : 12));
  }, [jarWorld, notesQuery.data, canViewNotes]);
  const authorCount = useMemo(
    () => new Set(notes.map((note) => note.authorName.toLowerCase())).size,
    [notes],
  );
  const writtenCount = notes.filter((note) => writtenNoteIds.has(note.id)).length;
  const visibleNotes = hideWritten ? notes.filter((note) => !writtenNoteIds.has(note.id)) : notes;

  if (accessQuery.isLoading) {
    return <Loader2 className="h-8 w-8 animate-spin text-white/60" />;
  }

  if (!canViewNotes) {
    return (
      <div className={`flex flex-col items-center text-center ${styles.stepEnter}`}>
        <JarScene world={jarWorld} className="h-60 w-full max-w-xs" />
        <h2 className="mt-4 text-3xl font-extrabold text-white">No peeking!</h2>
        <p className="mt-2 max-w-xs text-sm text-white/65">
          Only the jar keeper can read the notes for {COMPLIMENT_JAR_RECIPIENT_NAME}.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle({ callbackUrl: "/sai/jar" })}
          className={`mt-6 flex items-center gap-2 rounded-full px-7 py-3.5 font-bold ${styles.primaryButton}`}
        >
          <LogIn className="h-5 w-5" />
          Sign in with Google
        </button>
      </div>
    );
  }

  const copyAllNotes = async () => {
    const plainText = notes.map((note) => `${note.message}\n- ${note.authorName}`).join("\n\n");
    await navigator.clipboard.writeText(plainText);
    setHasCopied(true);
    window.setTimeout(() => setHasCopied(false), 1800);
  };

  return (
    <div className={`flex w-full max-w-4xl flex-col items-center ${styles.stepEnter}`}>
      <JarScene world={jarWorld} className="h-56 w-full max-w-xs" />
      <h1 className={`text-center text-4xl font-extrabold sm:text-5xl ${styles.headline}`}>
        {COMPLIMENT_JAR_RECIPIENT_NAME}&apos;s jar
      </h1>
      <p className="mt-2 text-center text-sm text-white/70">
        {notes.length} notes from {authorCount} people · {writtenCount} written on paper
      </p>

      <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => setHideWritten((value) => !value)}
          className={`flex items-center gap-1.5 rounded-full border px-4 py-2 transition ${
            hideWritten ? "border-[#ffd166]/60 bg-[#fdf6e3]/15 text-[#ffe7a8]" : "border-white/15 bg-white/5 text-white/80"
          }`}
        >
          <EyeOff className="h-4 w-4" />
          Hide written
        </button>
        <button
          type="button"
          onClick={() => void copyAllNotes()}
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-white/80 transition hover:bg-white/10"
        >
          {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {hasCopied ? "Copied" : "Copy all"}
        </button>
        <button
          type="button"
          onClick={() => void notesQuery.refetch()}
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-white/80 transition hover:bg-white/10"
        >
          <RefreshCw className={`h-4 w-4 ${notesQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {notes.length === 0 && !notesQuery.isLoading && (
        <p className="mt-12 text-white/60">The jar is empty so far. Share the link!</p>
      )}

      <ul className="mt-8 grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleNotes.map((note, noteIndex) => {
          const isWritten = writtenNoteIds.has(note.id);
          return (
            <li
              key={note.id}
              style={{ transform: `rotate(${((noteIndex * 37) % 5) - 2}deg)` }}
              className={`${styles.paperSlip} flex flex-col rounded-md px-5 pb-3 pt-4 transition ${isWritten ? "opacity-45" : ""}`}
            >
              <p className={`${handwritingFont.className} flex-1 whitespace-pre-wrap text-[22px] leading-7 text-[#2b2140]`}>
                {note.message}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#2b2140]/70">
                  <input
                    type="checkbox"
                    checked={isWritten}
                    onChange={(event) => {
                      toggleWritten(note.id);
                      if (!isWritten) {
                        const bounds = event.currentTarget.getBoundingClientRect();
                        const container = event.currentTarget.closest("[data-compliment-jar-root]")?.getBoundingClientRect();
                        celebration.current?.sparkleShower(bounds.x - (container?.x ?? 0), bounds.y - (container?.y ?? 0));
                      }
                    }}
                    className="h-4 w-4 accent-[#ff6b9a]"
                  />
                  Written
                </label>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2b2140]/50">
                  {note.authorName}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
