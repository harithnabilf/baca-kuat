// A card becomes a short run of exercises, one action each (LEARNING_SYSTEM 3a, owner's request 8 Dec):
// the child is never asked to do two things on one screen ("say it, then tap it").
// Pure functions: which exercises a card holds, their choices, and how the answers become one outcome per item.
import { findItem, findRung, syllablesFor, splitWords, type Item, type Rung } from "./curriculum";
import { choicesFor, keyWordOf, oneLetterApart } from "./choices";
import type { Card } from "./scheduler";

/**
 * Letter and syllable levels:
 * - meet: see the letter, its picture and key word, and hear the word. Nothing to answer.
 * - hear: hear the key word ("ayam"), tap what it starts with (a, i, u).
 * - pick: see the letter, tap the picture word that starts with it.
 * - say: say the key word. Practice only: it never moves a review gap.
 * Word levels:
 * - read: read the word aloud; the listener marks it. This is the exercise that moves the review gap.
 * - build: hear the word, put its syllables in order.
 * - picture: see the picture, tap the word that names it.
 * - hearWord: hear the word, tap it among near neighbours (buku, buka, bulu).
 * Sentences and passages: read (with the question, if the item has one).
 */
export type ExKind = "meet" | "hear" | "pick" | "say" | "read" | "build" | "picture" | "hearWord";

export interface Exercise {
  kind: ExKind;
  itemId: string;
  /** Tap exercises: the choices in display order. Texts, except "pick", which holds item ids. */
  options?: string[];
  /** build: the syllable tiles in display order (the word's own syllables and one extra). */
  tiles?: string[];
  /** This exercise already came back once after a wrong answer: no further second chance. */
  again?: boolean;
}

/** Exercises with a right and a wrong answer the app can be sure of (a tap), or the listener's mark (read). */
export function isGraded(kind: ExKind): boolean {
  return kind !== "meet" && kind !== "say";
}

/** Exercises answered with a tap: a wrong one comes back once at the end of the card. */
export function isTap(kind: ExKind): boolean {
  return kind === "hear" || kind === "pick" || kind === "build" || kind === "picture" || kind === "hearWord";
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** hear: the letter or syllable and two others from the level that the key word does not start with. */
export function hearOptions(item: Item, rung: Rung, rnd: () => number = Math.random): string[] {
  const key = keyWordOf(item).toLowerCase();
  const safe: Rung = { ...rung, items: rung.items.filter((it) => it.text === item.text || !key.startsWith(it.text.toLowerCase())) };
  return choicesFor(item, safe, rnd);
}

/**
 * pick: this item and two others from the level whose key words start with something else. Item ids.
 * Every choice has a picture (a child who cannot read yet chooses by the picture), so an item without one,
 * or a level without two other pictured words, gets no pick (empty).
 */
export function pickOptions(item: Item, rung: Rung, rnd: () => number = Math.random): string[] {
  if (!item.emoji) return [];
  const start = item.text.toLowerCase();
  const seen = new Set<string>([keyWordOf(item)]);
  const pics = new Set<string>([item.emoji]);
  const others: Item[] = [];
  for (const it of shuffle(rung.items, rnd)) {
    const k = keyWordOf(it);
    if (it.id === item.id || !it.emoji || pics.has(it.emoji) || seen.has(k) || k.toLowerCase().startsWith(start)) continue;
    seen.add(k);
    pics.add(it.emoji);
    others.push(it);
  }
  if (others.length < 2) return [];
  // Prefer a look-alike start (b and d, ba and da): that is where the learning is.
  others.sort((a, b) => Number(oneLetterApart(b.text, item.text)) - Number(oneLetterApart(a.text, item.text)));
  return shuffle([item, ...others.slice(0, 2)], rnd).map((it) => it.id);
}

/** picture: the word and two others from the level with a different picture. Empty if the item has no picture. */
export function pictureOptions(item: Item, rung: Rung, rnd: () => number = Math.random): string[] {
  if (!item.emoji) return [];
  const pool: Rung = { ...rung, items: rung.items.filter((it) => it.id === item.id || (it.text !== item.text && it.emoji !== item.emoji)) };
  const out = choicesFor(item, pool, rnd);
  return out.length === 3 ? out : [];
}

/** build: the word's syllables and one syllable from another word, shuffled. Empty for one-syllable words. */
export function buildTiles(item: Item, rung: Rung, rnd: () => number = Math.random): string[] {
  if (splitWords(item.text).length !== 1) return [];
  const syls = syllablesFor(item, 0).map((s) => s.toLowerCase());
  if (syls.length < 2 || syls.join("") !== item.text.toLowerCase()) return [];
  const extras = shuffle(
    [...new Set(rung.items.flatMap((it) => (it.id === item.id || splitWords(it.text).length !== 1 ? [] : syllablesFor(it, 0).map((s) => s.toLowerCase()))))].filter((s) => !syls.includes(s)),
    rnd,
  );
  // An extra one letter away from a real syllable when there is one (bu and ba), never one that also spells the word.
  const extra = extras.find((e) => syls.some((s) => oneLetterApart(e, s))) ?? extras[0];
  const tiles = extra ? [...syls, extra] : [...syls];
  for (let tries = 0; tries < 6; tries++) {
    const out = shuffle(tiles, rnd);
    if (out.slice(0, syls.length).join("") !== syls.join("")) return out;
  }
  return [...tiles].reverse();
}

/** true if the tapped tiles spell the word. */
export function buildRight(item: Item, picked: string[]): boolean {
  return picked.join("").toLowerCase() === item.text.toLowerCase();
}

export interface PlanOptions {
  /** Not read before today: it gets a "meet" first. */
  isNew: (itemId: string) => boolean;
  /** A listener is available for the say-the-word practice step. */
  canListen: boolean;
  rnd?: () => number;
}

/** The exercises for one card, in order. */
export function exercisesFor(card: Card, opts: PlanOptions): Exercise[] {
  const rung = findRung(card.rungId);
  if (!rung) return [];
  const rnd = opts.rnd ?? Math.random;
  const items = card.itemIds.map((id) => findItem(id)?.item).filter((x): x is Item => !!x);
  const quick = card.kind === "placement" || card.kind === "reread";

  if (rung.mode === "echo") {
    const hear = (it: Item): Exercise => ({ kind: "hear", itemId: it.id, options: hearOptions(it, rung, rnd) });
    const pick = (it: Item): Exercise | null => {
      const options = pickOptions(it, rung, rnd);
      return options.length === 3 ? { kind: "pick", itemId: it.id, options } : null;
    };
    if (quick) return items.map(hear);
    const out: Exercise[] = [];
    // Two at a time: meet (if new) and one tap each, then come back to both another way.
    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      const firsts = pair.map((it) => (opts.isNew(it.id) || (i / 2) % 2 === 0 ? hear(it) : pick(it) ?? hear(it)));
      pair.forEach((it, j) => {
        if (opts.isNew(it.id)) out.push({ kind: "meet", itemId: it.id });
        out.push(firsts[j]);
      });
      pair.forEach((it, j) => {
        const first = firsts[j].kind;
        // The second time: say the word (practice), except a new first item, which gets the other tap.
        const wantSay = opts.canListen && !(j === 0 && opts.isNew(it.id));
        let second: Exercise | null = wantSay ? { kind: "say", itemId: it.id } : first === "hear" ? pick(it) : hear(it);
        if (!second && opts.canListen) second = { kind: "say", itemId: it.id };
        if (second && second.kind !== first) out.push(second);
      });
    }
    return out;
  }

  const read = (it: Item): Exercise => ({ kind: "read", itemId: it.id });
  if (quick || card.kind === "review" || rung.unit !== "word") return items.map(read);

  // New word card: read each word first (so "right first time" means unprompted), then meet it again another way.
  const other = (it: Item, n: number): Exercise | null => {
    const tiles = buildTiles(it, rung, rnd);
    const pics = pictureOptions(it, rung, rnd);
    const kinds: Exercise[] = [];
    if (tiles.length) kinds.push({ kind: "build", itemId: it.id, tiles });
    if (pics.length) kinds.push({ kind: "picture", itemId: it.id, options: pics });
    const near = choicesFor(it, rung, rnd);
    if (near.length === 3) kinds.push({ kind: "hearWord", itemId: it.id, options: near });
    return kinds.length ? kinds[n % kinds.length] : null;
  };
  const out: Exercise[] = [];
  items.forEach((it, n) => {
    out.push(read(it));
    if (n > 0) {
      const o = other(items[n - 1], n - 1);
      if (o) out.push(o);
    }
  });
  if (items.length) {
    const o = other(items[items.length - 1], items.length - 1);
    if (o) out.push(o);
  }
  return out;
}

export interface Answer {
  kind: ExKind;
  itemId: string;
  right: boolean;
  /** read: right without help and on the first try. */
  firstTry?: boolean;
}

/**
 * One outcome per item from its graded answers in a card.
 * - Letter and syllable levels: the taps decide. Right every time: right first time. A wrong tap that was right
 *   when it came back: right after help. Still wrong when it came back: not yet.
 * - Reading levels: reading aloud decides (the listener's mark, or the parent's). A wrong tap on the same word
 *   means it was not "right first time", so its review gap grows more slowly.
 * Returns null when the item had no graded answer.
 */
export function outcomeFor(itemId: string, answers: Answer[]): { good: boolean; firstTry: boolean } | null {
  const mine = answers.filter((a) => a.itemId === itemId && isGraded(a.kind));
  if (!mine.length) return null;
  const read = [...mine].reverse().find((a) => a.kind === "read");
  const taps = mine.filter((a) => a.kind !== "read");
  const tapsClean = taps.every((a) => a.right);
  if (read) return { good: read.right, firstTry: read.right && !!read.firstTry && tapsClean };
  // The last answer to each kind of tap is the one that counts.
  const last = new Map<ExKind, boolean>();
  for (const a of taps) last.set(a.kind, a.right);
  const good = [...last.values()].every(Boolean);
  return { good, firstTry: good && tapsClean };
}
