// "Cerita saya" (NEXT_BUILD slice 5): ILMU writes two or three short sentences from words this child has
// already read, and the app checks every word mechanically before a child sees it. Pure functions, shared by
// the Worker (which asks the model and checks the answer) and the app (which reads the story aloud).
// Only item ids go to the Worker; no name, nickname or free text reaches the model.
import { findItem, keyOf, normWord, rungs, splitWords, type Item, type Rung } from "./curriculum";

export const STORY = { minChildWords: 6, minUsed: 3, minSentences: 2, maxSentences: 3, maxWords: 6, maxPrompt: 12, ask: 4 };

const WORD_UNITS = new Set(["word", "sentence", "passage"]);

/** Every word in the app's own reading cards (words, sentences, passages), as comparison keys. No digits. */
export const storyWordList: Set<string> = (() => {
  const out = new Set<string>();
  for (const r of rungs) {
    if (!WORD_UNITS.has(r.unit)) continue;
    for (const it of r.items) for (const w of splitWords(it.text)) {
      const k = keyOf(w);
      if (k && !/\d/.test(k)) out.add(k);
    }
  }
  return out;
})();

/** The allowed words written as the cards write them (lower case, hyphens kept), for the model's prompt. */
export function storyWordsForPrompt(): string[] {
  const out = new Map<string, string>();
  for (const r of rungs) {
    if (!WORD_UNITS.has(r.unit)) continue;
    for (const it of r.items) for (const w of splitWords(it.text)) {
      const n = normWord(w);
      if (n && !/\d/.test(n) && !out.has(keyOf(n))) out.set(keyOf(n), n);
    }
  }
  return [...out.values()].sort();
}

/** The child's words: single-word cards (word levels) among the given item ids, in order, without repeats. */
export function childWords(ids: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (typeof id !== "string") continue;
    const f = findItem(id);
    if (!f || f.rung.unit !== "word" || splitWords(f.item.text).length !== 1) continue;
    const w = normWord(f.item.text);
    if (!w || seen.has(keyOf(w))) continue;
    seen.add(keyOf(w));
    out.push(w);
  }
  return out;
}

/** Ids of single-word cards read at least once (from the saved review state), most recently first read first. */
export function readWordIds(boxes: Record<string, { seen: number; first?: string }>): string[] {
  return Object.entries(boxes)
    .filter(([id, s]) => s.seen > 0 && findItem(id)?.rung.unit === "word")
    .sort((a, b) => ((a[1].first ?? "") < (b[1].first ?? "") ? 1 : -1))
    .map(([id]) => id);
}

/** "Cerita saya" appears once the child has read this many different words. */
export function storyReady(boxes: Record<string, { seen: number; first?: string }>): boolean {
  return childWords(readWordIds(boxes)).length >= STORY.minChildWords;
}

export type StoryCheck = { ok: true; sentences: string[]; used: string[] } | { ok: false; why: string; refused: string[] };

/** One sentence: ends with a single full stop, 2 to 6 words, letters only, every word in the app's word list. */
function sentenceProblem(s: unknown, allowed: Set<string>, refused: Set<string>): string | null {
  if (typeof s !== "string") return "not text";
  const t = s.trim().replace(/\s+/g, " ");
  if (!t.endsWith(".")) return "no full stop";
  if (/\d/.test(t)) return "digits";
  if (/[^\p{L}\s.,'-]/u.test(t)) return "symbols";
  if ((t.match(/\./g) ?? []).length !== 1) return "one sentence each";
  const ws = splitWords(t);
  if (ws.length < 2 || ws.length > STORY.maxWords) return "sentence length";
  const bad = ws.filter((w) => !allowed.has(keyOf(w)));
  for (const w of bad) refused.add(normWord(w));
  return bad.length ? `not in the word list: ${bad.map(normWord).join(", ")}` : null;
}

/**
 * Mechanical check of the model's answer. Nothing here trusts the model: a sentence that breaks a rule is
 * dropped, the first three that pass are kept, and the story stands only with at least two sentences and at
 * least three of the child's words.
 */
export function checkStory(answer: unknown, words: string[], allowed: Set<string> = storyWordList): StoryCheck {
  const list = (answer as { sentences?: unknown } | null)?.sentences;
  const refused = new Set<string>();
  if (!Array.isArray(list)) return { ok: false, why: "no sentences", refused: [] };
  const mine = new Set(words.map(keyOf));
  const valid: { t: string; i: number; mineCount: number }[] = [];
  const whys: string[] = [];
  list.forEach((s, i) => {
    const why = sentenceProblem(s, allowed, refused);
    if (why) return void whys.push(why);
    const t = (s as string).trim().replace(/\s+/g, " ");
    valid.push({ t: t[0].toUpperCase() + t.slice(1), i, mineCount: splitWords(t).filter((w) => mine.has(keyOf(w))).length });
  });
  // Up to three, those with more of the child's words first, then back in the model's order.
  const kept = [...valid].sort((a, b) => b.mineCount - a.mineCount || a.i - b.i).slice(0, STORY.maxSentences).sort((a, b) => a.i - b.i).map((v) => v.t);
  if (kept.length < STORY.minSentences) return { ok: false, why: whys[0] ?? "too few sentences", refused: [...refused] };
  const used = new Set<string>();
  for (const t of kept) for (const w of splitWords(t)) if (mine.has(keyOf(w))) used.add(keyOf(w));
  if (used.size < Math.min(STORY.minUsed, mine.size)) return { ok: false, why: "too few of the child's words", refused: [...refused] };
  return { ok: true, sentences: kept, used: [...used] };
}

/** When the model's story fails the check: a sentence from level 12 that holds one of the child's words. */
export function fallbackStory(words: string[]): { sentences: string[]; itemId: string } {
  const r12 = rungs.find((r) => r.order === 12) ?? rungs.find((r) => r.unit === "sentence")!;
  const mine = new Set(words.map(keyOf));
  const hit = r12.items.find((it) => splitWords(it.text).some((w) => mine.has(keyOf(w)))) ?? r12.items[0];
  return { sentences: [hit.text], itemId: hit.id };
}

/** Small everyday words from the sentence and passage cards (ini, itu, suka, di...), most used first. */
export function helperWords(n = 40): string[] {
  const count = new Map<string, number>();
  for (const r of rungs) {
    if (r.unit !== "sentence" && r.unit !== "passage") continue;
    for (const it of r.items) for (const w of splitWords(it.text)) {
      const k = normWord(w);
      if (k && !/\d/.test(k)) count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
}

export function storySystemPrompt(): string {
  return [
    "Anda menulis cerita yang sangat pendek dalam Bahasa Melayu untuk murid Tahun Satu yang baru belajar membaca.",
    'Jawab dengan JSON sahaja: {"sentences": ["...", "...", "...", "..."]}.',
    `Tulis ${STORY.ask} ayat pendek. Setiap ayat 3 hingga 5 perkataan sahaja dan berakhir dengan noktah.`,
    "Guna HANYA perkataan daripada dua senarai yang diberi, dieja tepat seperti dalam senarai. Jangan tambah imbuhan. Tiada perkataan lain, tiada nombor, tiada tanda seru atau tanda soal.",
    `Guna sekurang-kurangnya ${STORY.minUsed} perkataan anak. Cerita yang ceria dan mudah.`,
  ].join(" ");
}

export function storyUserPrompt(words: string[], refused: string[] = []): string {
  const helpers = helperWords().filter((w) => !words.includes(w));
  const no = refused.length ? `\nJangan guna perkataan ini, kerana ia tiada dalam senarai: ${refused.join(", ")}.` : "";
  return `Perkataan anak: ${words.join(", ")}.\nPerkataan lain yang boleh digunakan: ${helpers.join(", ")}.${no}`;
}

// ---------- reading the story in the app ----------

const sylByWord: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  for (const r of rungs) {
    if (!WORD_UNITS.has(r.unit)) continue;
    for (const it of r.items) {
      const ws = splitWords(it.text);
      const s = it.syllables;
      if (!s || !s.length) continue;
      if (ws.length === 1 && !Array.isArray(s[0])) {
        if (!m.has(keyOf(ws[0]))) m.set(keyOf(ws[0]), s as string[]);
      } else if (Array.isArray(s[0])) {
        ws.forEach((w, i) => {
          const list = (s as string[][])[i];
          if (list?.length && !m.has(keyOf(w))) m.set(keyOf(w), list);
        });
      }
    }
  }
  return m;
})();

export const STORY_RUNG_ID = "story";

/** The story as a made-up passage item, with each word's syllables looked up by word. */
export function storyItem(sentences: string[]): { item: Item; rung: Rung } {
  const text = sentences.join(" ");
  const ws = splitWords(text);
  const syllables = ws.map((w) => sylByWord.get(keyOf(w)) ?? [w.replace(/[^\p{L}-]/gu, "")]);
  const item: Item = { id: `story-${keyOf(text).slice(0, 40)}`, text, say: text, syllables } as Item;
  const base = rungs.find((r) => r.unit === "passage") ?? rungs[rungs.length - 1];
  const rung: Rung = { ...base, id: STORY_RUNG_ID, unit: "passage", mode: "listen", items: [item] };
  return { item, rung };
}
