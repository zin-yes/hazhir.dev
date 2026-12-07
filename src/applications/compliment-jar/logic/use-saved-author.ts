"use client";

import { useCallback, useEffect, useState } from "react";

const AUTHOR_STORAGE_KEY = "compliment-jar:author";

export type SavedAuthor = {
  authorName: string;
  submittedMessages: string[];
};

const EMPTY_AUTHOR: SavedAuthor = { authorName: "", submittedMessages: [] };

function readSavedAuthor(): SavedAuthor {
  try {
    const stored = window.localStorage.getItem(AUTHOR_STORAGE_KEY);
    if (!stored) return EMPTY_AUTHOR;
    const parsed = JSON.parse(stored) as Partial<SavedAuthor>;
    return {
      authorName: typeof parsed.authorName === "string" ? parsed.authorName : "",
      submittedMessages: Array.isArray(parsed.submittedMessages)
        ? parsed.submittedMessages.filter((message): message is string => typeof message === "string")
        : [],
    };
  } catch {
    return EMPTY_AUTHOR;
  }
}

// Remembers who you are and what you already dropped in, so a refresh or a
// second visit picks up where you left off.
export function useSavedAuthor() {
  const [savedAuthor, setSavedAuthor] = useState<SavedAuthor>(EMPTY_AUTHOR);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    setSavedAuthor(readSavedAuthor());
    setHasLoaded(true);
  }, []);

  const persist = useCallback((nextAuthor: SavedAuthor) => {
    setSavedAuthor(nextAuthor);
    try {
      window.localStorage.setItem(AUTHOR_STORAGE_KEY, JSON.stringify(nextAuthor));
    } catch {
      // Private browsing can block storage; the flow still works without it.
    }
  }, []);

  const setAuthorName = useCallback(
    (authorName: string) => {
      const current = readSavedAuthor();
      const isSamePerson = current.authorName.toLowerCase() === authorName.toLowerCase();
      persist({ authorName, submittedMessages: isSamePerson ? current.submittedMessages : [] });
    },
    [persist],
  );

  const recordSubmittedMessage = useCallback(
    (message: string) => {
      const current = readSavedAuthor();
      persist({ ...current, submittedMessages: [...current.submittedMessages, message] });
    },
    [persist],
  );

  return { savedAuthor, hasLoaded, setAuthorName, recordSubmittedMessage };
}
