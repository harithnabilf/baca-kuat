import { describe, expect, it } from "vitest";
import { rungs } from "../shared/curriculum";
import { choicesFor, keyWordOf, oneLetterApart } from "../shared/choices";

describe("tap step choices (LEARNING_SYSTEM 4)", () => {
  const echo = rungs.filter((r) => r.mode === "echo");
  it("three different texts including the target, for every echo item", () => {
    for (const r of echo)
      for (const it of r.items)
        for (let k = 0; k < 5; k++) {
          const c = choicesFor(it, r);
          expect(c).toHaveLength(3);
          expect(new Set(c).size).toBe(3);
          expect(c).toContain(it.text);
        }
  });
  it("at least one choice is a single letter away when the level allows it", () => {
    for (const r of echo)
      for (const it of r.items) {
        const others = new Set(r.items.map((x) => x.text).filter((t) => t !== it.text));
        if (![...others].some((o) => oneLetterApart(o, it.text))) continue;
        const c = choicesFor(it, r).filter((x) => x !== it.text);
        expect(c.some((o) => oneLetterApart(o, it.text))).toBe(true);
      }
  });
  it("the key word is the word after the comma", () => {
    expect(keyWordOf({ id: "x", text: "ba", say: "ba, baju" } as never)).toBe("baju");
    expect(keyWordOf({ id: "y", text: "a" } as never)).toBe("a");
  });
});
