// Shared by the browser app and the server. Notes get handwritten onto paper,
// so only characters a pen can reproduce are allowed: letters, digits,
// punctuation, spaces, line breaks and plain math/currency symbols.

const PEN_FRIENDLY_CHARACTER = /[\p{L}\p{N}\p{P}\p{Zs}\p{Sm}\p{Sc}\n\r]/u;

// Combining marks are needed for accented letters, but these two only ever
// appear inside emoji sequences (emoji presentation selector, keycap ring).
const EMOJI_ONLY_COMBINING_MARK = /[️⃣]/u;
const COMBINING_MARK = /\p{M}/u;

function isPenFriendlyCharacter(character: string): boolean {
  if (EMOJI_ONLY_COMBINING_MARK.test(character)) return false;
  if (COMBINING_MARK.test(character)) return true;
  return PEN_FRIENDLY_CHARACTER.test(character);
}

export function containsNonPenFriendlyCharacters(text: string): boolean {
  for (const character of text) {
    if (!isPenFriendlyCharacter(character)) return true;
  }
  return false;
}

export function removeNonPenFriendlyCharacters(text: string): string {
  let cleanedText = "";
  for (const character of text) {
    if (isPenFriendlyCharacter(character)) cleanedText += character;
  }
  return cleanedText;
}

export function normalizeNoteText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
