import { describe, expect, test } from "bun:test";

import { submitComplimentValidator } from "./compliment-jar.input";
import {
  containsNonPenFriendlyCharacters,
  removeNonPenFriendlyCharacters,
} from "./compliment-jar.text-rules";

const startedAt = performance.now();
const reportDuration = (name: string) =>
  console.log(`${name}: ${(performance.now() - startedAt).toFixed(1)}ms`);

describe("pen-friendly text rules", () => {
  test("rejects every common emoji shape, including sequences and keycaps", () => {
    const emojiSamples = ["🎉", "❤️", "❤", "👍🏽", "👨‍👩‍👧", "🇸🇪", "1️⃣", "☺", "✨", "🫶"];
    for (const sample of emojiSamples) {
      expect(containsNonPenFriendlyCharacters(`Sai is great ${sample}`)).toBe(true);
    }
    reportDuration("rejects emoji");
  });

  test("keeps real writing: accents, other scripts, punctuation, emoticons, line breaks", () => {
    const realNotes = [
      "Sai brought fika to the 08:00 stand-up, every single Monday!",
      "Tack för allt, Sai - du är bäst. Åsa & Øyvind say hej too :)",
      "Café crème on the rooftop (2024), still laughing at the \"printer incident\"...",
      "साई बहुत अच्छे हैं\nSecond line, 100% true, costs $0 and €0 <3",
    ];
    for (const note of realNotes) {
      expect(containsNonPenFriendlyCharacters(note)).toBe(false);
    }
    reportDuration("keeps real writing");
  });

  test("stripping emoji leaves the surrounding words intact", () => {
    expect(removeNonPenFriendlyCharacters("Best 🎉 teammate ❤️ ever 👍🏽!")).toBe("Best  teammate  ever !");
    reportDuration("strips emoji");
  });

  test("the server-side validator refuses an emoji smuggled past the browser", () => {
    const result = submitComplimentValidator.safeParse({
      authorName: "Lina",
      message: "Thanks for always helping me debug 🐛",
    });
    expect(result.success).toBe(false);
    reportDuration("validator refuses emoji");
  });

  test("the validator tidies whitespace and rejects blank names", () => {
    const tidied = submitComplimentValidator.parse({
      authorName: "  Lina  ",
      message: "Line one   with   gaps\r\n\r\n\r\n\r\nLine two",
    });
    expect(tidied).toEqual({ authorName: "Lina", message: "Line one with gaps\n\nLine two" });
    expect(submitComplimentValidator.safeParse({ authorName: "   ", message: "Hello Sai" }).success).toBe(false);
    reportDuration("validator tidies");
  });
});
