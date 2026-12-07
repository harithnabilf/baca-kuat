// The tap step on letter and syllable levels (LEARNING_SYSTEM 4): three choices from the same level,
// at least one a single letter away from the target when the level allows it (b and d, a and u).
import type { Item, Rung } from "./curriculum";

const LOOK_ALIKE: [string, string][] = [
  ["b", "d"],
  ["p", "b"],
  ["m", "n"],
  ["n", "u"],
  ["a", "e"],
  ["i", "l"],
  ["k", "h"],
  ["s", "z"],
];

export function oneLetterApart(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d === 1;
}

function lookAlike(a: string, b: string): boolean {
  if (!oneLetterApart(a, b)) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return LOOK_ALIKE.some(([x, y]) => (a[i] === x && b[i] === y) || (a[i] === y && b[i] === x));
  }
  return false;
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Three different texts: the target and two others from the same level. Deduplicated by text (r1 has two "e"). */
export function choicesFor(item: Item, rung: Rung, rnd: () => number = Math.random): string[] {
  const target = item.text;
  const others = shuffle([...new Set(rung.items.map((i) => i.text))].filter((t) => t !== target), rnd);
  const pick: string[] = [];
  const first = others.find((o) => lookAlike(o, target)) ?? others.find((o) => oneLetterApart(o, target)) ?? others[0];
  if (first) pick.push(first);
  const second = others.find((o) => !pick.includes(o) && oneLetterApart(o, target)) ?? others.find((o) => !pick.includes(o));
  if (second) pick.push(second);
  return shuffle([target, ...pick], rnd);
}

/** The key word an echo item is said with: "ba, baju" gives "baju". */
export function keyWordOf(item: Item): string {
  const said = String(item.say ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return said.length > 1 ? said[said.length - 1] : item.text;
}
