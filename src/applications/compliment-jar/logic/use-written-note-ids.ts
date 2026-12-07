"use client";

import { useCallback, useEffect, useState } from "react";

const WRITTEN_NOTES_STORAGE_KEY = "compliment-jar:written-note-ids";

// Tracks which notes the owner has already copied onto paper, on this device.
export function useWrittenNoteIds() {
  const [writtenNoteIds, setWrittenNoteIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(WRITTEN_NOTES_STORAGE_KEY);
      if (stored) setWrittenNoteIds(new Set(JSON.parse(stored) as string[]));
    } catch {
      // Ignore unreadable storage and start fresh.
    }
  }, []);

  const toggleWritten = useCallback((noteId: string) => {
    setWrittenNoteIds((current) => {
      const next = new Set(current);
      if (next.has(noteId)) next.delete(noteId);
      else next.add(noteId);
      try {
        window.localStorage.setItem(WRITTEN_NOTES_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Storage can be blocked; the checkmarks just won't survive a reload.
      }
      return next;
    });
  }, []);

  return { writtenNoteIds, toggleWritten };
}
