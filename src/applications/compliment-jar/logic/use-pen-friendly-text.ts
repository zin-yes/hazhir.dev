"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  containsNonPenFriendlyCharacters,
  removeNonPenFriendlyCharacters,
} from "@/server/features/compliment-jar/compliment-jar.text-rules";

const HINT_VISIBLE_MILLISECONDS = 2600;

// Text state that quietly drops emojis as they are typed or pasted and
// raises a short-lived flag so the UI can shake and explain why.
export function usePenFriendlyText(initialText = "") {
  const [text, setText] = useState(initialText);
  const [emojiRejectionCount, setEmojiRejectionCount] = useState(0);
  const [isEmojiHintVisible, setIsEmojiHintVisible] = useState(false);
  const hintTimeoutRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (hintTimeoutRef.current !== null) window.clearTimeout(hintTimeoutRef.current);
  }, []);

  const updateText = useCallback((nextText: string) => {
    if (!containsNonPenFriendlyCharacters(nextText)) {
      setText(nextText);
      return;
    }
    setText(removeNonPenFriendlyCharacters(nextText));
    setEmojiRejectionCount((count) => count + 1);
    setIsEmojiHintVisible(true);
    if (hintTimeoutRef.current !== null) window.clearTimeout(hintTimeoutRef.current);
    hintTimeoutRef.current = window.setTimeout(() => setIsEmojiHintVisible(false), HINT_VISIBLE_MILLISECONDS);
  }, []);

  return { text, setText: updateText, resetText: setText, emojiRejectionCount, isEmojiHintVisible };
}
