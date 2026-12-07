import { describe, expect, it } from "vitest";
import { rungs } from "../shared/curriculum";
import { STORY, checkStory, childWords, fallbackStory, storyItem, storyWordList, storyWordsForPrompt } from "../shared/story";

const r4 = rungs.find((r) => r.id === "r4")!;
const ids = r4.items.slice(0, 8).map((i) => i.id);
const words = childWords(ids);

describe("Cerita saya: the child's words and the word list", () => {
  it("takes single-word cards only, without repeats, and ignores unknown ids and letters", () => {
    expect(words.length).toBe(8);
    expect(childWords(["r1-a-ayam", "nope", 42, ids[0], ids[0]])).toEqual([words[0]]);
  });
  it("the word list holds the card words and the sentence words, never digits", () => {
    for (const w of words) expect(storyWordList.has(w)).toBe(true);
    expect(storyWordList.has("ini")).toBe(true);
    expect([...storyWordList].some((w) => /\d/.test(w))).toBe(false);
    expect(storyWordsForPrompt().length).toBe(storyWordList.size);
  });
});

describe("Cerita saya: the mechanical check", () => {
  const [a, b, c] = words; // buku, bola, mata ...
  const good = { sentences: [`Ini ${a} saya.`, `Itu ${b} dan ${c}.`] };

  it("accepts two or three short sentences of listed words with three of the child's words", () => {
    const r = checkStory(good, words);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.used.length).toBeGreaterThanOrEqual(STORY.minUsed);
  });
  it("refuses a word that is not in the app's word list", () => {
    expect(checkStory({ sentences: [`Ini ${a} saya.`, `Itu ${b} dan ${c} komputer.`] }, words)).toMatchObject({ ok: false });
  });
  it("refuses digits, a missing full stop, a long sentence, symbols, too many or too few sentences", () => {
    expect(checkStory({ sentences: [`Ini ${a} 2.`, `Itu ${b} dan ${c}.`] }, words).ok).toBe(false);
    expect(checkStory({ sentences: [`Ini ${a} saya`, `Itu ${b} dan ${c}.`] }, words).ok).toBe(false);
    expect(checkStory({ sentences: [`Ini ${a} saya ini ${a} saya ini.`, `Itu ${b} dan ${c}.`] }, words).ok).toBe(false);
    expect(checkStory({ sentences: [`Ini ${a} saya!`, `Itu ${b} dan ${c}.`] }, words).ok).toBe(false);
    expect(checkStory({ sentences: [`Ini ${a}, ${b} dan ${c}.`] }, words).ok).toBe(false); // one sentence only
    expect(checkStory({ sentences: [`Ini ${a}. Itu ${b}.`, `Itu ${c}.`] }, words).ok).toBe(false);
  });
  it("drops sentences that break a rule, keeps at most three, and names the refused words", () => {
    const r = checkStory({ sentences: [`Ini ${a} saya.`, `Mereka suka ${b}.`, `Itu ${b} dan ${c}.`, `Ini ${a}.`, `Ini ${c}.`] }, words);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.sentences).toHaveLength(3);
      expect(r.sentences.join(" ")).not.toContain("Mereka");
    }
    const bad = checkStory({ sentences: [`Mereka suka ${b}.`, `Itu ${c} komputer.`] }, words);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.refused).toEqual(expect.arrayContaining(["mereka", "komputer"]));
  });
  it("refuses a story with fewer than three of the child's words, and anything that is not the expected shape", () => {
    expect(checkStory({ sentences: [`Ini ${a} saya.`, `Itu ${a} saya.`] }, words).ok).toBe(false);
    expect(checkStory("Ini buku.", words).ok).toBe(false);
    expect(checkStory({ sentences: [1, 2] }, words).ok).toBe(false);
    expect(checkStory(null, words).ok).toBe(false);
  });
});

describe("Cerita saya: fallback and reading", () => {
  it("the fallback is a level-12 sentence holding one of the child's words when there is one", () => {
    const f = fallbackStory(["buku"]);
    expect(f.sentences).toHaveLength(1);
    expect(f.sentences[0].toLowerCase()).toContain("buku");
    expect(fallbackStory(["zzz"]).sentences).toHaveLength(1);
  });
  it("the story becomes a passage item with syllables for each word", () => {
    const { item, rung } = storyItem([`Ini ${words[0]} saya.`, `Itu ${words[1]}.`]);
    expect(rung.unit).toBe("passage");
    expect(item.id.startsWith("story-")).toBe(true);
    expect((item.syllables as string[][]).length).toBe(item.text.split(" ").length);
    expect((item.syllables as string[][])[1].length).toBeGreaterThanOrEqual(2);
  });
});
