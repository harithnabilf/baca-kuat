// Line up what the speech model heard with the words on the card (BUILD_SPEC 3.2).
// Pure and unit-tested. No timings or confidence come back from the model, so this is all we have.
import { keyOf } from "./curriculum";

export interface TargetWord {
  /** The word as shown on the card. */
  text: string;
  /** Optional English gloss: the model sometimes translates a lone Malay word ("buku" -> "book"). */
  gloss?: string;
}

export interface AlignOutput {
  /** true = heard right (green), false = try again (amber). One per target word. */
  matched: boolean[];
  /** Heard tokens after cleaning, for showing the parent what the AI heard. */
  heard: string[];
}

const FILLER = /^(a{2,}|e+m+|e+r+m*|h+m+|m{2,}|u+m+|u+h+|a+h+|e+h+|e{2,}|o+h+|ha+)$/;

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Two words match if equal, or one letter apart when the target has 4+ letters. Never fuzzy on 3 letters or fewer. */
export function wordsMatch(target: string, heard: string): boolean {
  if (!target || !heard) return false;
  if (target === heard) return true;
  if (target.length >= 4 && Math.abs(target.length - heard.length) <= 1) return levenshtein(target, heard) <= 1;
  return false;
}

export function tokenize(text: string): string[] {
  return text
    .split(/[\s,.;:!?"“”()[\]{}…]+/)
    .map((t) => keyOf(t))
    .filter((t) => t.length > 0);
}

const MAX_JOIN = 4;

export function align(targets: TargetWord[], transcript: string): AlignOutput {
  const tKeys = targets.map((t) => keyOf(t.text));
  const tGloss = targets.map((t) => (t.gloss && !/\s/.test(t.gloss.trim()) ? keyOf(t.gloss) : ""));
  const targetSet = new Set(tKeys);
  // Fillers are dropped unless they are themselves a word on the card.
  const heard = tokenize(transcript).filter((h) => targetSet.has(h) || !FILLER.test(h));

  const n = tKeys.length;
  const m = heard.length;
  const matchSpan = (i: number, j: number, k: number): boolean => {
    if (j + k > m) return false;
    const joined = heard.slice(j, j + k).join("");
    if (wordsMatch(tKeys[i], joined)) return true;
    return k === 1 && tGloss[i] !== "" && heard[j] === tGloss[i];
  };

  // best[i][j] = most target words matched using targets i.. and heard j..
  const best: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const choice: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  // choice: 0 = skip target, -1 = skip heard, k>0 = match k heard tokens
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      let b = best[i + 1][j];
      let c = 0;
      if (j < m && best[i][j + 1] > b) {
        b = best[i][j + 1];
        c = -1;
      }
      for (let k = 1; k <= MAX_JOIN && j + k <= m; k++) {
        if (matchSpan(i, j, k) && 1 + best[i + 1][j + k] > b) {
          b = 1 + best[i + 1][j + k];
          c = k;
        }
      }
      best[i][j] = b;
      choice[i][j] = c;
    }
  }

  const matched = new Array(n).fill(false);
  const used = new Array(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n) {
    const c = choice[i][j];
    if (c > 0) {
      matched[i] = true;
      for (let k = 0; k < c; k++) used[j + k] = true;
      i++;
      j += c;
    } else if (c === -1) {
      j++;
    } else {
      i++;
    }
  }

  // Second pass: a word read out of order still counts, using only heard tokens not yet used.
  for (let t = 0; t < n; t++) {
    if (matched[t]) continue;
    outer: for (let s = 0; s < m; s++) {
      for (let k = 1; k <= MAX_JOIN && s + k <= m; k++) {
        let free = true;
        for (let q = s; q < s + k; q++) if (used[q]) free = false;
        if (!free) break;
        if (matchSpan(t, s, k)) {
          matched[t] = true;
          for (let q = s; q < s + k; q++) used[q] = true;
          break outer;
        }
      }
    }
  }

  return { matched, heard };
}
