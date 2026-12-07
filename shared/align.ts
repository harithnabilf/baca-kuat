// Line up what the speech model heard with the words on the card.
// Rules: BUILD_SPEC 3.2 as updated by spec/LEARNING_SYSTEM.md section 8.
// - A heard word matches only if it equals the target or is a calibrated alias (content/heard-as.json).
// - No letter edit-distance matching: beginner words are one-letter neighbours (buku, buka, bulu).
// - Sounded-out reading counts: neighbouring heard pieces are joined ("bu ku" -> "buku").
// - Fillers, repeats and stray extra words are ignored and never turn a word amber.
// - A target word with no match is amber: "not heard clearly", not "wrong".
import { keyOf } from "./curriculum";

export interface TargetWord {
  /** The word as shown on the card. */
  text: string;
  /** Calibrated aliases: what the listener returns when this word is read correctly. */
  aliases?: string[];
}

export interface AlignOutput {
  /** true = heard clearly (green), false = try again (amber). One per target word. */
  matched: boolean[];
  /** Heard tokens after cleaning, for showing the parent what the AI heard. */
  heard: string[];
}

const FILLER = /^(a{2,}|e+m+|e+r+m*|h+m+|m{2,}|u+m+|u+h+|a+h+|e+h+|e{2,}|o+h+|ha+)$/;
const MAX_JOIN = 4;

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

export function tokenize(text: string): string[] {
  return text
    .split(/[\s,.;:!?"“”()[\]{}…/，。！？、；：]+/)
    .map((t) => keyOf(t))
    .filter((t) => t.length > 0);
}

export function align(targets: TargetWord[], transcript: string): AlignOutput {
  const tKeys = targets.map((t) => keyOf(t.text));
  const tAlias = targets.map((t) => new Set((t.aliases ?? []).map((a) => keyOf(a.replace(/\s+/g, ""))).filter(Boolean)));
  const targetSet = new Set(tKeys);
  // Fillers are dropped unless they are themselves a word on the card.
  const heard = tokenize(transcript).filter((h) => targetSet.has(h) || !FILLER.test(h));

  const n = tKeys.length;
  const m = heard.length;
  const matchSpan = (i: number, j: number, k: number): boolean => {
    if (j + k > m) return false;
    const joined = heard.slice(j, j + k).join("");
    return joined === tKeys[i] || tAlias[i].has(joined);
  };

  // best[i][j] = most target words matched using targets i.. and heard j..
  const best: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const choice: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  // choice: 0 = skip target, -1 = skip heard, k>0 = match k heard tokens joined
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

  const matched = new Array<boolean>(n).fill(false);
  const used = new Array<boolean>(m).fill(false);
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

/**
 * For calibration: given a correct reading's transcript, return the heard form for each target word
 * that did not match exactly. Uses exact anchors; a gap of one unmatched target and some unmatched
 * heard tokens gives an alias (the closest token, or the joined gap when it is short).
 */
export function aliasesFromTranscript(targets: string[], transcript: string): Record<string, string> {
  const res = align(targets.map((t) => ({ text: t })), transcript);
  const heard = res.heard;
  const out: Record<string, string> = {};
  if (!heard.length) return out;
  // Re-run anchoring to find which heard indices were used by exact matches.
  const tKeys = targets.map((t) => keyOf(t));
  const usedBy: number[] = new Array(heard.length).fill(-1);
  let j = 0;
  for (let i = 0; i < tKeys.length; i++) {
    if (!res.matched[i]) continue;
    for (let s = j; s < heard.length; s++) {
      let joined = "";
      let found = -1;
      for (let k = 0; k < MAX_JOIN && s + k < heard.length; k++) {
        joined += heard[s + k];
        if (joined === tKeys[i]) {
          found = k;
          break;
        }
      }
      if (found >= 0) {
        for (let q = s; q <= s + found; q++) usedBy[q] = i;
        j = s + found + 1;
        break;
      }
    }
  }
  for (let i = 0; i < tKeys.length; i++) {
    if (res.matched[i]) continue;
    // heard tokens between the previous and next matched target words
    let lo = 0;
    let hi = heard.length;
    for (let q = 0; q < heard.length; q++) if (usedBy[q] >= 0 && usedBy[q] < i) lo = q + 1;
    for (let q = heard.length - 1; q >= 0; q--) if (usedBy[q] > i) hi = q;
    const gapTargets = tKeys.filter((_, x) => !res.matched[x] && x > (usedBy[lo - 1] ?? -1) && (hi >= heard.length || x < usedBy[hi]));
    const gap = heard.slice(lo, hi).filter((_, q) => usedBy[lo + q] < 0);
    if (!gap.length) continue;
    if (gapTargets.length === 1) {
      const joined = gap.join("");
      const closest = [...gap].sort((a, b) => levenshtein(a, tKeys[i]) - levenshtein(b, tKeys[i]) || b.length - a.length)[0];
      out[targets[i]] = gap.length <= 2 && levenshtein(joined, tKeys[i]) <= levenshtein(closest, tKeys[i]) ? joined : closest;
    }
  }
  return out;
}

// ---------- which calibrated aliases are safe to keep ----------
// An alias exists because the listener wrote a correct reading another way ("buku" -> "book"). It must not
// also be what a child says when they misread the word, or a real misreading would turn green.
/** Real words, or near-misses of the target, that came back in calibration and would hide a misreading. */
const RISKY_ALIASES = new Set(["semua", "sampai", "lapor", "ban", "bil", "stay", "stop", "stra", "lao", "kaba"]);
/** Consonants children swap at the start of a word (b/d, p/b, t/d). */
const SWAPPABLE = "bpdtf";

/** true if `alias` could be a child's misreading of `target`, so it must not be used as an alias. */
export function riskyAlias(target: string, alias: string): boolean {
  const t = keyOf(target);
  const a = keyOf(alias.replace(/\s+/g, ""));
  if (!a || a === t) return true;
  // Transcriptions in another script (Chinese characters) cannot be a child's Malay misreading.
  if (!/^[a-z]+$/.test(a)) return false;
  if (RISKY_ALIASES.has(a)) return true;
  // Dropped ending ("kaca" for "kacang", "rambu" for "rambut"). A final "h" is nearly silent, so "ruma" stays.
  if (a.length < t.length && t.startsWith(a) && t.slice(a.length) !== "h") return true;
  // First consonant swapped ("bintu" for "pintu", "pandas" for "tandas").
  if (a.length === t.length && a.slice(1) === t.slice(1) && SWAPPABLE.includes(a[0]) && SWAPPABLE.includes(t[0])) return true;
  // The rung's sound is missing ("banku" for "bangku", "yani" for "nyanyi").
  for (const dg of ["ng", "ny"]) if (t.includes(dg) && !a.includes(dg)) return true;
  return false;
}

// ---------- say the key word (letter and syllable levels) ----------
// The child hears a key word ("ayam") and says it. This step is practice: it never moves a review gap, so it
// can be forgiving where reading cannot. The listener often writes a Malay word the English way ("I am" for
// "ayam", "wow" for "wau"), so besides the exact word and its calibrated heard forms (content/heard-key.json)
// a word also counts when it sounds the same or is one sound away. Never use this for reading levels: there a
// one-letter neighbour ("buka" for "buku") is a real misreading (rule 2 above).

/** A rough sound key: English and Malay spellings of the same sounds fold together. */
export function soundKey(tokens: string[]): string {
  return tokens
    .map((t) => (t === "i" ? "ai" : t)) // the English word "I"
    .join("")
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/ch/g, "c")
    .replace(/c(?=[aou]|$)/g, "k") // the English hard c ("co"); folded on both sides, so "cawan" still equals itself
    .replace(/ee|ea|ie/g, "i")
    .replace(/oo/g, "u")
    .replace(/ow/g, "au")
    .replace(/[ae]y/g, "ai")
    .replace(/y/g, "i")
    .replace(/w/g, "u")
    .replace(/r(?![aeiou])/g, "")
    .replace(/h(?![aeiou])/g, "")
    .replace(/(.)\1+/g, "$1");
}

/** true if the transcript holds `word`: exactly, as a calibrated heard form, or sounding the same. */
export function saidWord(word: string, transcript: string, aliases: string[] = []): boolean {
  if (align([{ text: word, aliases }], transcript).matched[0]) return true;
  const heard = tokenize(transcript);
  const target = soundKey([keyOf(word)]);
  if (!target) return false;
  const slack = target.length >= 7 ? 2 : target.length >= 4 ? 1 : 0;
  for (let s = 0; s < heard.length; s++) {
    for (let k = 1; k <= MAX_JOIN && s + k <= heard.length; k++) {
      const key = soundKey(heard.slice(s, s + k));
      if (key === target || (slack > 0 && Math.abs(key.length - target.length) <= slack && levenshtein(key, target) <= slack)) return true;
    }
  }
  return false;
}

// ---------- what "Heard:" may print (8 Dec) ----------
// ILMU's listener is built for mixed English, Malay and Mandarin speech, and on a single Malay word it sometimes
// answers in Chinese script ("低gate" for "tiga", "学校" for "sekolah") or in English ("the gay", "scholar").
// Request settings did not stop it (planning session, 8 Dec), so the app decides what a child's screen shows.

export type HeardLine = { kind: "none" } | { kind: "silent" } | { kind: "unclear" } | { kind: "text"; text: string };

/** Close enough to a card word to be worth showing: one letter apart for short words (3 or fewer), else two. */
function nearCardWord(token: string, card: string[]): boolean {
  return card.some((c) => token === c || levenshtein(token, c) <= (Math.min(token.length, c.length) <= 3 ? 1 : 2));
}

/**
 * What to print under a reading or saying attempt.
 * - none: every word on the card was matched (a green word needs no "Heard: book" beside it).
 * - silent: nothing came back (the "No voice heard" line).
 * - text: the transcript, only if it is Latin letters and at least half its words are card words or near misses.
 * - unclear: anything else (another script, unrelated English): show a neutral "Not heard clearly." instead.
 * Never changes a mark: matching is align()'s and saidWord()'s job.
 */
export function heardLine(cardWords: string[], transcript: string, allMatched: boolean): HeardLine {
  if (allMatched) return { kind: "none" };
  const text = transcript.trim();
  if (!text) return { kind: "silent" };
  if (!/^[\p{Script=Latin}\s.,!?;:'"’‘“”()-]+$/u.test(text)) return { kind: "unclear" };
  const heard = tokenize(text);
  if (!heard.length) return { kind: "unclear" };
  const card = cardWords.map((w) => keyOf(w)).filter(Boolean);
  const near = heard.filter((t) => nearCardWord(t, card)).length;
  return near * 2 >= heard.length ? { kind: "text", text } : { kind: "unclear" };
}
