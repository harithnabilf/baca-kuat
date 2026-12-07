import { describe, expect, it } from "vitest";
import { rungs } from "../shared/curriculum";
import { sanitizeLineInput, templateLine, validateRewrite, withName, NAME_TOKEN } from "../shared/line";

const r = rungs.find((x) => x.unit === "word")!;
const practice = r.items.slice(0, 3).map((i) => i.id);
const words = r.items.slice(0, 3).map((i) => i.text);
const conf = r.items[0].focus?.[0] ?? null;

describe("parent line", () => {
  it("template names the practice items in every language", () => {
    for (const lang of ["ms", "en", "zh", "ta"] as const) {
      const input = sanitizeLineInput({ lang, read: 8, firstTry: 6, confusion: conf, practice, unit: "word", streak: 3 })!;
      const line = templateLine(input);
      for (const w of words) expect(line).toContain(w);
      expect(line).toContain(NAME_TOKEN);
      expect(line).not.toMatch(/lemah|salah/i);
    }
  });
  it("sanitize drops unknown ids and free text", () => {
    const x = sanitizeLineInput({ lang: "xx", read: "9", firstTry: 99, confusion: "<script>", practice: ["nope", practice[0]], unit: "zzz", streak: -1 })!;
    expect(x.lang).toBe("ms");
    expect(x.firstTry).toBe(9);
    expect(x.confusion).toBeNull();
    expect(x.practice).toEqual([practice[0]]);
  });
  it("a rewrite missing a practice item or with a label is rejected", () => {
    const input = sanitizeLineInput({ lang: "ms", read: 8, firstTry: 6, confusion: null, practice, unit: "word", streak: 0 })!;
    expect(validateRewrite(`${NAME_TOKEN} baca 8 perkataan, 6 betul. Latih "${words[0]}".`, input)).toBe(false);
    expect(validateRewrite(`${NAME_TOKEN} lemah tetapi baca 8, 6 betul: ${words.join(", ")}.`, input)).toBe(false);
    expect(validateRewrite(`${NAME_TOKEN} baca 8 perkataan dan 6 betul. Latih ${words.map((w) => `"${w}"`).join(", ")}.`, input)).toBe(true);
  });
  it("name is filled in on the phone only", () => {
    expect(withName(`${NAME_TOKEN} baca`, "Aina<b>")).toBe("Ainab baca");
  });
});
