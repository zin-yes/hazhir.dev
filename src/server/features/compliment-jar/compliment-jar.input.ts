import { z } from "zod";

import {
  AUTHOR_NAME_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
} from "./compliment-jar.config";
import {
  containsNonPenFriendlyCharacters,
  normalizeNoteText,
} from "./compliment-jar.text-rules";

const NO_EMOJI_MESSAGE =
  "No emojis or special symbols please, this gets written on paper.";

export const submitComplimentValidator = z.object({
  authorName: z
    .string()
    .transform(normalizeNoteText)
    .pipe(
      z
        .string()
        .min(1, "Tell us who you are.")
        .max(AUTHOR_NAME_MAX_LENGTH, "That name is a bit long.")
        .refine((name) => !containsNonPenFriendlyCharacters(name), NO_EMOJI_MESSAGE),
    ),
  message: z
    .string()
    .transform(normalizeNoteText)
    .pipe(
      z
        .string()
        .min(MESSAGE_MIN_LENGTH, "Write a little more.")
        .max(MESSAGE_MAX_LENGTH, `Keep it under ${MESSAGE_MAX_LENGTH} characters so it fits on a slip.`)
        .refine((message) => !containsNonPenFriendlyCharacters(message), NO_EMOJI_MESSAGE),
    ),
});

export type SubmitComplimentInput = z.infer<typeof submitComplimentValidator>;
