// Types and helpers for content/curriculum.json (format frozen in BUILD_SPEC 3.1).
// Never hard-code item ids here: everything is derived from the file.
import raw from "../content/curriculum.json";

export type Mode = "echo" | "listen";
export type Unit = "letter" | "syllable" | "word" | "sentence" | "passage";
export type Lang = "ms" | "en" | "zh" | "ta";

export interface Localised { ms?: string; en?: string; [k: string]: string | undefined }

export interface Question { prompt: Localised; options: string[]; answer: number }

export interface Item {
  id: string;
  text: string;
  say?: string;
  syllables?: string[] | string[][];
  gloss?: Localised;
  emoji?: string;
  focus?: string[];
  question?: Question;
  [k: string]: unknown;
}

export interface Rung {
  id: string;
  order: number;
  name: Localised;
  skill?: Localised;
  mode: Mode;
  unit: Unit;
  passMark: number;
  items: Item[];
  [k: string]: unknown;
}

export interface Confusion { id: string; label: Localised; tip?: Localised; [k: string]: unknown }

export interface Curriculum { version: number; rungs: Rung[]; confusions: Confusion[]; [k: string]: unknown }

export const curriculum = raw as unknown as Curriculum;

export const rungs: Rung[] = [...curriculum.rungs].sort((a, b) => a.order - b.order);

const itemIndex = new Map<string, { item: Item; rung: Rung }>();
for (const rung of rungs) for (const item of rung.items) itemIndex.set(item.id, { item, rung });

export function findItem(id: string): { item: Item; rung: Rung } | undefined {
  return itemIndex.get(id);
}

/** In the app only: make a made-up item (a "Cerita saya" story, id "story-...") findable while it is read. */
export function registerItem(item: Item, rung: Rung): void {
  itemIndex.set(item.id, { item, rung });
}

export function findRung(id: string): Rung | undefined {
  return rungs.find((r) => r.id === id);
}

export function rungIndex(id: string): number {
  return rungs.findIndex((r) => r.id === id);
}

export function findConfusion(id: string): Confusion | undefined {
  return curriculum.confusions.find((c) => c.id === id);
}

export function loc(l: Localised | undefined, lang: string): string {
  if (!l) return "";
  return l[lang] ?? l.ms ?? l.en ?? Object.values(l).find(Boolean) ?? "";
}

/** Split shown text into word tokens, keeping the original form for display. */
export function splitWords(text: string): string[] {
  return text.split(/\s+/).map((w) => w.trim()).filter((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length > 0);
}

/** Lower-case, strip punctuation (keep letters, digits and inner hyphens). */
export function normWord(w: string): string {
  let s = w.toLowerCase().normalize("NFC");
  s = s.replace(/[^\p{L}\p{N}-]/gu, "").replace(/^-+|-+$/g, "");
  // Malay informal reduplication "kupu2" means "kupu-kupu"
  const m = /^(\p{L}+)2$/u.exec(s);
  if (m) s = `${m[1]}-${m[1]}`;
  return s;
}

/** Comparison key: hyphens removed so "kupu-kupu" == "kupu kupu" joined. */
export function keyOf(w: string): string {
  return normWord(w).replace(/-/g, "");
}

/** Syllables for word number `w` of an item, whatever shape `syllables` has. */
export function syllablesFor(item: Item, w: number): string[] {
  const s = item.syllables;
  const words = splitWords(item.text);
  if (!s || s.length === 0) return [words[w] ?? item.text];
  if (Array.isArray(s[0])) {
    const list = (s as string[][])[w];
    return list && list.length ? list : [words[w] ?? ""];
  }
  if (words.length <= 1) return s as string[];
  // Flat syllables on a multi-word item: no per-word split is known.
  return [words[w] ?? ""];
}

/** Text the voice speaks for the whole item, or for one word of it. */
export function sayText(item: Item, w?: number): string {
  const full = (item.say && String(item.say).trim()) || item.text;
  if (w === undefined || w === null) return full;
  const shown = splitWords(item.text);
  const said = splitWords(full);
  const src = said.length === shown.length ? said : shown;
  const word = src[w];
  return word ? word.replace(/[^\p{L}\p{N}'-]/gu, "") : full;
}

/** A level's skill line in plain words: the "Konstruk 1:" / "Construct 1:" prefix means nothing to a parent. */
export function plainSkill(text: string): string {
  const s = text.replace(/^\s*(Konstruk|Construct)\s*\d+\s*:\s*/i, "");
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function wordCount(item: Item): number {
  return splitWords(item.text).length;
}

/** Short stable hash (FNV-1a, hex) used to version cached audio URLs. */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export const ALLOWED_SPEEDS = [0.8, 1] as const;

export function middleRungIndex(): number {
  return Math.floor((rungs.length - 1) / 2);
}

/** How many items go on one card for this unit. */
export function cardSizeFor(unit: Unit): number {
  switch (unit) {
    case "letter":
    case "syllable":
      return 5;
    case "word":
      return 5;
    case "sentence":
      return 1;
    case "passage":
      return 1;
    default:
      return 4;
  }
}

// ---------- calibrated aliases (content/heard-as.json, made by scripts/calibrate.mjs) ----------
import heardAsRaw from "../content/heard-as.json";

const heardAs = heardAsRaw as unknown as Record<string, Record<string, string[]>>;

/** What the listener returns when this word of this item is read correctly, if it is not the word itself. */
export function aliasesFor(itemId: string, word: string): string[] {
  const forItem = heardAs[itemId];
  if (!forItem) return itemId.startsWith("story-") ? aliasesForWord(word) : [];
  const k = keyOf(word);
  for (const [w, list] of Object.entries(forItem)) if (keyOf(w) === k) return list;
  return [];
}

/** A story word's calibrated heard forms, from any card that holds the same word. */
export function aliasesForWord(word: string): string[] {
  const k = keyOf(word);
  const out = new Set<string>();
  for (const forItem of Object.values(heardAs)) for (const [w, list] of Object.entries(forItem)) if (keyOf(w) === k) for (const a of list) out.add(a);
  return [...out];
}

// ---------- heard forms of the key words on letter and syllable levels (content/heard-key.json, made by scripts/hear-keywords.ts) ----------
import heardKeyRaw from "../content/heard-key.json";

const heardKey = heardKeyRaw as unknown as Record<string, string[]>;

/** What the listener writes when this key word is said, from both calibration files. Used only for the say-the-word practice step. */
export function keyAliasesFor(word: string): string[] {
  const k = keyOf(word);
  const out = new Set<string>(heardKey[k] ?? []);
  for (const forItem of Object.values(heardAs)) for (const [w, list] of Object.entries(forItem)) if (keyOf(w) === k) for (const a of list) out.add(a);
  return [...out];
}

/** Sentences of a passage (split at full stops), as lists of word indices into splitWords(text). */
export function segmentsOf(item: Item, unit: Unit): number[][] {
  const words = splitWords(item.text);
  if (unit !== "passage") return [words.map((_, i) => i)];
  const segs: number[][] = [];
  let cur: number[] = [];
  words.forEach((w, i) => {
    cur.push(i);
    if (/[.!?]["”']?$/.test(w)) {
      segs.push(cur);
      cur = [];
    }
  });
  if (cur.length) segs.push(cur);
  return segs;
}

/** All distinct words on a rung, used as the listener's `prompt` on word rungs (LEARNING_SYSTEM 8.4). */
export function rungWordList(rung: Rung): string {
  const seen = new Set<string>();
  for (const it of rung.items) for (const w of splitWords(it.text)) seen.add(normWord(w));
  return [...seen].join(", ");
}
