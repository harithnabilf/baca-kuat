// Score the voice stress run offline (spec/VOICE_STRESS.md). No network: it reads
// content/stress/transcripts.jsonl (written by scripts/stress-voices.ts) and scores every clip with the app's
// own matcher, exactly as the app would: align + aliasesFor on reading levels, saidWord + keyAliasesFor on the
// say-the-key-word step. It writes content/stress/summary.json, content/stress/alias-candidates.json and
// content/stress/tables.md. It never touches content/heard-as.json or content/heard-key.json.
//
// Usage: npx tsx scripts/stress-score.ts
// These are synthetic adult voices, not children: none of these figures belongs on the site.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aliasesFromTranscript, align, levenshtein, riskyAlias, saidWord, tokenize } from "../shared/align";
import { aliasesFor, keyAliasesFor, keyOf, rungs, splitWords } from "../shared/curriculum";

const REPO = fileURLToPath(new URL("../", import.meta.url));
const DIR = path.join(REPO, "content", "stress");

interface Line {
  key: string;
  step: "app" | "read" | "key";
  level: string;
  id: string;
  seg: number;
  text: string;
  said: string;
  source: "app" | "ilmu" | "gemini";
  voice: string;
  speed: number;
  prompt: boolean;
  heard: string;
  seconds: number | null;
  url?: string;
  at: string;
  stretch?: string;
}

const lines: Line[] = fs
  .readFileSync(path.join(DIR, "transcripts.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .flatMap((l) => {
    try {
      return [JSON.parse(l) as Line];
    } catch {
      return [];
    }
  });

const engineOf = (l: Line) => (l.source === "gemini" ? "gemini" : "ilmu");
/** A distinct voice: speeds and stretched copies of the same voice count once. The app's clips are ILMU voice_1. */
const voiceOf = (l: Line) => `${engineOf(l)}:${l.voice}`;
const unitOf = (level: string) => rungs.find((r) => r.id === level)?.unit ?? "word";
const modeOf = (level: string) => rungs.find((r) => r.id === level)?.mode ?? "listen";
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "-");

// ---------- reading clips: one per card sentence, as the app scores them ----------
interface ReadScore {
  line: Line;
  words: string[];
  matched: boolean[];
  exact: boolean[];
}

/** Reading lines: step 3 clips, plus the app's own clips on word and sentence levels (same audio, same request). */
const readLines = lines.filter((l) => l.step === "read" || (l.step === "app" && modeOf(l.level) === "listen" && unitOf(l.level) !== "passage"));

function scoreReading(l: Line): ReadScore {
  const words = splitWords(l.text);
  const withAliases = align(words.map((w) => ({ text: w, aliases: aliasesFor(l.id, w) })), l.heard).matched;
  const exact = align(words.map((w) => ({ text: w })), l.heard).matched;
  return { line: l, words, matched: withAliases, exact };
}
const readScores = readLines.map(scoreReading);

// ---------- key words: the say step ----------
const keyLines = lines.filter((l) => l.step === "key" || (l.step === "app" && modeOf(l.level) === "echo"));
const keyScores = keyLines.map((l) => ({
  line: l,
  ok: saidWord(l.text, l.heard, keyAliasesFor(l.text)),
  exact: align([{ text: l.text }], l.heard).matched[0],
}));

// ---------- step 2: the app's own clips ----------
interface AppRow {
  id: string;
  level: string;
  text: string;
  heard: string;
  url: string;
  ok: boolean;
  missing: string[];
  others: { ok: number; n: number };
}
const appRows: AppRow[] = [];
for (const l of lines.filter((x) => x.step === "app")) {
  let ok: boolean;
  let missing: string[] = [];
  let others = { ok: 0, n: 0 };
  if (modeOf(l.level) === "echo") {
    ok = saidWord(l.text, l.heard, keyAliasesFor(l.text));
    const o = keyScores.filter((k) => k.line.step === "key" && keyOf(k.line.text) === keyOf(l.text));
    others = { ok: o.filter((k) => k.ok).length, n: o.length };
  } else {
    // Whole card as the app plays it (a passage clip is the whole passage, scored against all its words).
    const words = splitWords(l.text);
    const m = align(words.map((w) => ({ text: w, aliases: aliasesFor(l.id, w) })), l.heard).matched;
    ok = m.every(Boolean);
    missing = words.filter((_, i) => !m[i]);
    const o = readScores.filter((r) => r.line.step === "read" && r.line.id === l.id);
    others = { ok: o.filter((r) => r.matched.every(Boolean)).length, n: o.length };
  }
  appRows.push({ id: l.id, level: l.level, text: l.text, heard: l.heard, url: l.url ?? "", ok, missing, others });
}

// ---------- by voice and speed ----------
type Tally = { clips: number; green: number; exact: number; words: number; wordGreen: number };
const tally = (): Tally => ({ clips: 0, green: 0, exact: 0, words: 0, wordGreen: 0 });
const byVoice = new Map<string, Tally>();
for (const r of readScores) {
  const k = `${voiceOf(r.line)}@${r.line.speed}${r.line.step === "app" ? " (app clip)" : ""}`;
  const t = byVoice.get(k) ?? tally();
  t.clips++;
  if (r.matched.every(Boolean)) t.green++;
  if (r.exact.every(Boolean)) t.exact++;
  t.words += r.words.length;
  t.wordGreen += r.matched.filter(Boolean).length;
  byVoice.set(k, t);
}
const keyByVoice = new Map<string, Tally>();
for (const k of keyScores) {
  const key = `${voiceOf(k.line)}@${k.line.speed}${k.line.step === "app" ? " (app clip)" : ""}`;
  const t = keyByVoice.get(key) ?? tally();
  t.clips++;
  if (k.ok) t.green++;
  if (k.exact) t.exact++;
  keyByVoice.set(key, t);
}

// ---------- per card (reading): how often heard right across ILMU clips ----------
interface CardRow {
  id: string;
  seg: number;
  level: string;
  text: string;
  n: number;
  green: number;
  exact: number;
  voices: number;
  heard: Map<string, number>;
}
const cards = new Map<string, CardRow>();
for (const r of readScores) {
  if (engineOf(r.line) !== "ilmu") continue;
  const k = `${r.line.id}|${r.line.seg}`;
  const c = cards.get(k) ?? { id: r.line.id, seg: r.line.seg, level: r.line.level, text: r.line.text, n: 0, green: 0, exact: 0, voices: 0, heard: new Map() };
  c.n++;
  if (r.matched.every(Boolean)) c.green++;
  if (r.exact.every(Boolean)) c.exact++;
  if (!r.matched.every(Boolean)) c.heard.set(r.line.heard, (c.heard.get(r.line.heard) ?? 0) + 1);
  cards.set(k, c);
}
for (const c of cards.values()) c.voices = new Set(readScores.filter((r) => r.line.id === c.id && r.line.seg === c.seg && engineOf(r.line) === "ilmu").map((r) => voiceOf(r.line))).size;

// ---------- step 5: false greens between near neighbours on the same level ----------
// A transcript of a correct reading of card A, scored against card B (B's own aliases). If B turns green, a
// child who read A where B was shown would be marked right.
interface FalseGreen {
  level: string;
  shown: string;
  said: string;
  clips: number;
  green: number;
  how: Map<string, number>;
}
const falseGreens: FalseGreen[] = [];
const wordCardsByLevel = new Map<string, { id: string; word: string }[]>();
for (const r of rungs) {
  if (r.mode !== "listen" || r.unit !== "word") continue;
  wordCardsByLevel.set(r.id, r.items.map((it) => ({ id: it.id, word: it.text })));
}
for (const [level, list] of wordCardsByLevel) {
  for (const a of list) {
    for (const b of list) {
      if (a.id === b.id) continue;
      const d = levenshtein(keyOf(a.word), keyOf(b.word));
      if (d < 1 || d > 2) continue;
      const aClips = readScores.filter((r) => r.line.id === a.id);
      if (!aClips.length) continue;
      const fg: FalseGreen = { level, shown: b.word, said: a.word, clips: aClips.length, green: 0, how: new Map() };
      for (const r of aClips) {
        const res = align([{ text: b.word, aliases: aliasesFor(b.id, b.word) }], r.line.heard);
        if (res.matched[0]) {
          fg.green++;
          const exactHit = align([{ text: b.word }], r.line.heard).matched[0];
          const how = exactHit ? `listener wrote "${b.word}"` : `alias of ${b.word} (heard "${r.line.heard}")`;
          fg.how.set(how, (fg.how.get(how) ?? 0) + 1);
        }
      }
      falseGreens.push(fg);
    }
  }
}

// Wider check, any level: a transcript of a correct reading of card A that turns a different single-word card B
// green only through one of B's existing aliases (content/heard-as.json). The listener writing B's own word is
// not counted here (that is the listener, not an alias).
const aliasCollisions = new Map<string, { shown: string; shownId: string; alias: string; said: Set<string>; clips: number }>();
const singleWordCards = rungs.filter((r) => r.mode === "listen" && r.unit === "word").flatMap((r) => r.items.map((it) => ({ id: it.id, word: it.text })));
for (const r of readScores) {
  for (const b of singleWordCards) {
    if (r.words.some((w) => keyOf(w) === keyOf(b.word))) continue;
    const al = aliasesFor(b.id, b.word);
    if (!al.length) continue;
    if (align([{ text: b.word }], r.line.heard).matched[0]) continue;
    for (const a of al) {
      if (!align([{ text: b.word, aliases: [a] }], r.line.heard).matched[0]) continue;
      const k = `${b.id}|${a}`;
      const c = aliasCollisions.get(k) ?? { shown: b.word, shownId: b.id, alias: a, said: new Set<string>(), clips: 0 };
      c.said.add(r.words.join(" "));
      c.clips++;
      aliasCollisions.set(k, c);
    }
  }
}

// ---------- step 6: candidate heard forms ----------
// For each card word, forms the listener wrote for a correct reading, in at least two distinct voices (at least
// one of them ILMU, where language=ms was sent), that riskyAlias does not reject, that are not a curriculum word
// or an existing alias, and that were never heard for any other card's word.
const allWords = new Set<string>();
for (const r of rungs) for (const it of r.items) for (const w of splitWords(it.text)) allWords.add(keyOf(w));

interface Cand {
  form: string;
  voices: Set<string>;
  clips: number;
}
const formsByItemWord = new Map<string, Map<string, Cand>>(); // "id|word" -> form -> support
const formOwners = new Map<string, Set<string>>(); // form -> card words it was extracted for
for (const r of readScores) {
  const got = aliasesFromTranscript(r.words, r.line.heard);
  for (const [word, alias] of Object.entries(got)) {
    const form = keyOf(alias.replace(/\s+/g, ""));
    if (!form) continue;
    const k = `${r.line.id}|${word}`;
    const m = formsByItemWord.get(k) ?? new Map<string, Cand>();
    const c = m.get(form) ?? { form, voices: new Set(), clips: 0 };
    c.voices.add(voiceOf(r.line));
    c.clips++;
    m.set(form, c);
    formsByItemWord.set(k, m);
    const owners = formOwners.get(form) ?? new Set<string>();
    owners.add(keyOf(word));
    formOwners.set(form, owners);
  }
}

/** Every heard token, and every join of up to four neighbouring tokens, in transcripts of segments without `word`. */
function heardElsewhere(form: string, word: string): boolean {
  const w = keyOf(word);
  if ([...(formOwners.get(form) ?? [])].some((o) => o !== w)) return true;
  for (const r of readScores) {
    if (r.words.some((x) => keyOf(x) === w)) continue;
    const toks = tokenize(r.line.heard);
    for (let s = 0; s < toks.length; s++) {
      let joined = "";
      for (let k = 0; k < 4 && s + k < toks.length; k++) {
        joined += toks[s + k];
        if (joined === form) return true;
      }
    }
  }
  for (const k of keyScores) {
    if (keyOf(k.line.text) === w) continue;
    if (tokenize(k.line.heard).join("") === form || tokenize(k.line.heard).includes(form)) return true;
  }
  return false;
}

interface CandOut {
  id: string;
  word: string;
  form: string;
  voices: number;
  ilmuVoices: number;
  geminiVoices: number;
  clips: number;
}
const safe: CandOut[] = [];
const geminiOnly: CandOut[] = [];
const rejected: (CandOut & { why: string })[] = [];
for (const [k, forms] of formsByItemWord) {
  const [id, word] = k.split("|");
  const existing = new Set(aliasesFor(id, word).map((a) => keyOf(a.replace(/\s+/g, ""))));
  for (const c of forms.values()) {
    const ilmuVoices = [...c.voices].filter((v) => v.startsWith("ilmu:")).length;
    const out: CandOut = { id, word, form: c.form, voices: c.voices.size, ilmuVoices, geminiVoices: c.voices.size - ilmuVoices, clips: c.clips };
    if (c.voices.size < 2 || existing.has(c.form)) continue;
    let why = "";
    if (c.form === keyOf(word)) why = "the word itself";
    else if (allWords.has(c.form)) why = "a curriculum word";
    else if (riskyAlias(word, c.form)) why = "riskyAlias";
    else if (heardElsewhere(c.form, word)) why = "heard for another card's word";
    if (why) rejected.push({ ...out, why });
    else if (ilmuVoices === 0) geminiOnly.push(out);
    else safe.push(out);
  }
}
safe.sort((a, b) => b.voices - a.voices || b.clips - a.clips || a.id.localeCompare(b.id));

// Key words (say step): forms heard for the key word in two or more voices that saidWord does not already accept.
const keyForms = new Map<string, Map<string, Cand>>();
for (const k of keyScores) {
  if (k.ok) continue;
  const form = tokenize(k.line.heard).join("");
  if (!form) continue;
  const m = keyForms.get(k.line.text) ?? new Map<string, Cand>();
  const c = m.get(form) ?? { form, voices: new Set(), clips: 0 };
  c.voices.add(voiceOf(k.line));
  c.clips++;
  m.set(form, c);
  keyForms.set(k.line.text, m);
}
const keyCands: { word: string; form: string; voices: number; clips: number; note: string }[] = [];
for (const [word, m] of keyForms) {
  for (const c of m.values()) {
    if (c.voices.size < 2) continue;
    const otherKey = keyScores.some((k) => keyOf(k.line.text) !== keyOf(word) && tokenize(k.line.heard).join("") === c.form);
    const note = allWords.has(c.form) ? "a curriculum word" : riskyAlias(word, c.form) ? "riskyAlias" : otherKey ? "heard for another key word" : "";
    keyCands.push({ word, form: c.form, voices: c.voices.size, clips: c.clips, note });
  }
}

// ---------- write ----------
const asHeardAs: Record<string, Record<string, string[]>> = {};
for (const c of safe) ((asHeardAs[c.id] ??= {})[c.word] ??= []).push(c.form);

fs.writeFileSync(
  path.join(DIR, "alias-candidates.json"),
  JSON.stringify(
    {
      note: "Synthetic adult voices, not children. Candidates only: nothing here is applied. 'mergeIntoHeardAs' has the shape of content/heard-as.json (item id -> word -> heard forms). Rule: heard for a correct reading in 2+ distinct voices (1+ of them ILMU), not rejected by riskyAlias, not a curriculum word or an existing alias, never heard for another card's word.",
      mergeIntoHeardAs: asHeardAs,
      reading: safe,
      geminiOnly,
      rejected,
      keyWords: keyCands.filter((k) => !k.note),
      keyWordsRejected: keyCands.filter((k) => k.note),
    },
    null,
    1,
  ) + "\n",
);

// Cost and time from the balance log and the clip times.
const bal = fs.existsSync(path.join(DIR, "balance.jsonl"))
  ? fs
      .readFileSync(path.join(DIR, "balance.jsonl"), "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => JSON.parse(l) as { at: string; myr: number })
  : [];
const times = lines.map((l) => Date.parse(l.at)).filter(Number.isFinite).sort((a, b) => a - b);
const voicesAll = new Set(lines.map(voiceOf));
const cardIds = new Set(lines.map((l) => l.id));
const summary = {
  note: "Synthetic adult voices, not children; no real microphone, no room noise. Not for the site.",
  clips: lines.length,
  bySource: Object.fromEntries(["app", "ilmu", "gemini"].map((s) => [s, lines.filter((l) => l.source === s).length])),
  voices: [...voicesAll].sort(),
  cards: cardIds.size,
  readingSegmentsCovered: cards.size,
  firstClip: times.length ? new Date(times[0]).toISOString() : null,
  lastClip: times.length ? new Date(times[times.length - 1]).toISOString() : null,
  balance: bal.length ? { first: bal[0], last: bal[bal.length - 1] } : null,
  secondsHeard: lines.reduce((n, l) => n + (l.seconds ?? 0), 0),
  appClips: { total: appRows.length, heardAsTarget: appRows.filter((r) => r.ok).length },
  readingByVoice: Object.fromEntries([...byVoice].sort()),
  keyByVoice: Object.fromEntries([...keyByVoice].sort()),
  aliasCandidates: { reading: safe.length, geminiOnly: geminiOnly.length, rejected: rejected.length, keyWords: keyCands.filter((k) => !k.note).length },
  falseGreenPairs: falseGreens.filter((f) => f.green > 0).length,
  aliasCollisions: aliasCollisions.size,
  neighbourPairsChecked: falseGreens.length,
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 1) + "\n");

// tables.md: the long lists behind spec/VOICE_STRESS.md
const md: string[] = [];
const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
md.push("# Voice stress run: tables (8 Dec 2026)", "");
md.push("Synthetic adult voices, not children. No real microphone, no room noise. Made by `scripts/stress-score.ts` from `transcripts.jsonl`; none of these figures belongs on the site.", "");
md.push(`${lines.length} clips; voices: ${[...voicesAll].sort().join(", ")}.`, "");
md.push("## Reading clips by voice and speed", "", "Card sentence heard in full (with today's aliases) / exactly as written (no aliases) / words heard.", "", "| Voice @ speed | Clips | Whole card green | Exact, no aliases | Words green |", "|---|---|---|---|---|");
for (const [k, t] of [...byVoice].sort()) md.push(`| ${k} | ${t.clips} | ${pct(t.green, t.clips)} | ${pct(t.exact, t.clips)} | ${pct(t.wordGreen, t.words)} |`);
md.push("", "## Key words (say step) by voice and speed", "", "| Voice @ speed | Clips | Accepted by saidWord | Exact word |", "|---|---|---|---|");
for (const [k, t] of [...keyByVoice].sort()) md.push(`| ${k} | ${t.clips} | ${pct(t.green, t.clips)} | ${pct(t.exact, t.clips)} |`);
md.push("", "Key-word clips the say step would not accept:", "");
for (const k of keyScores.filter((x) => !x.ok)) md.push(`- ${k.line.text} (${voiceOf(k.line)} @ ${k.line.speed}): heard "${esc(k.line.heard)}"`);
if (!keyScores.some((x) => !x.ok)) md.push("- (none)");

md.push("", "## Step 2: the app's own clips the listener did not hear as the card", "", "The app's voice (ILMU voice_1, speed 0.8, from `/api/say`), sent with the Worker's request. 'Other voices' is how many other ILMU clips of the same card were heard right: when other voices are heard right and this one is not, the app's clip is the likelier problem.", "", "| Card | Level | Heard | Missing | Other voices heard right | Listen |", "|---|---|---|---|---|---|");
for (const r of appRows.filter((x) => !x.ok).sort((a, b) => (b.others.n ? b.others.ok / b.others.n : 0) - (a.others.n ? a.others.ok / a.others.n : 0))) {
  md.push(`| ${esc(r.text)} | ${r.level} | ${esc(r.heard) || "(nothing)"} | ${esc(r.missing.join(" "))} | ${r.others.ok}/${r.others.n} | [say](${r.url}) |`);
}

md.push("", "## Cards the ILMU voices rarely get heard right (with aliases), under half", "", "'Gemini' is the same card read by a Gemini voice (another speech engine): heard right there means the listener can hear the word, so the ILMU readings are the likelier problem.", "", "| Card | Level | ILMU clips | Green | Exact | ILMU transcripts | Gemini |", "|---|---|---|---|---|---|---|");
const hard = [...cards.values()].filter((c) => c.n >= 2 && c.green / c.n < 0.5).sort((a, b) => a.green / a.n - b.green / b.n || a.level.localeCompare(b.level, "en", { numeric: true }));
for (const c of hard) {
  const top = [...c.heard].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h, n]) => `${esc(h) || "(nothing)"} ×${n}`).join("; ");
  const gem = readScores.filter((r) => r.line.id === c.id && r.line.seg === c.seg && engineOf(r.line) === "gemini").map((r) => `${esc(r.line.heard)} ${r.matched.every(Boolean) ? "(green)" : "(amber)"}`).join("; ") || "-";
  md.push(`| ${esc(c.text)}${c.seg ? ` (sentence ${c.seg + 1})` : ""} | ${c.level} | ${c.n} | ${c.green} | ${c.exact} | ${top} | ${gem} |`);
}

md.push("", "## Near neighbours marked green for the wrong word", "", "A correct reading of 'said' (all voices), scored against the card 'shown'. Word levels, pairs one or two letters apart.", "", "| Level | Shown | Said | Green / clips | How |", "|---|---|---|---|---|");
for (const f of falseGreens.filter((x) => x.green > 0).sort((a, b) => b.green / b.clips - a.green / a.clips)) {
  md.push(`| ${f.level} | ${f.shown} | ${f.said} | ${f.green}/${f.clips} | ${esc([...f.how].map(([h, n]) => `${h} ×${n}`).join("; "))} |`);
}
md.push("", `${falseGreens.length} neighbour pairs checked (ordered), ${falseGreens.filter((x) => x.green > 0).length} with at least one false green.`);
md.push("", "## Existing aliases that another card's correct reading matches (any level)", "", "| Card shown | Alias (heard-as.json) | Matched when this was read | Clips |", "|---|---|---|---|");
for (const c of [...aliasCollisions.values()].sort((a, b) => b.clips - a.clips)) md.push(`| ${c.shownId} | ${esc(c.alias)} | ${esc([...c.said].join("; "))} | ${c.clips} |`);
if (!aliasCollisions.size) md.push("| (none) | | | |");

md.push("", "## Alias candidates (reading)", "", "| Card | Word | Heard form | Voices (ILMU + Gemini) | Clips |", "|---|---|---|---|---|");
for (const c of safe) md.push(`| ${c.id} | ${c.word} | ${esc(c.form)} | ${c.voices} (${c.ilmuVoices} + ${c.geminiVoices}) | ${c.clips} |`);
if (geminiOnly.length) {
  md.push("", "Gemini-only forms (not candidates):", "");
  for (const c of geminiOnly) md.push(`- ${c.id} ${c.word}: ${esc(c.form)} (${c.voices} voices)`);
}
md.push("", "Rejected forms (two or more voices, but unsafe):", "");
for (const c of rejected.sort((a, b) => b.voices - a.voices)) md.push(`- ${c.id} ${c.word}: ${esc(c.form)} (${c.voices} voices): ${c.why}`);
md.push("", "## Key words: forms saidWord does not accept, heard in two or more voices", "");
for (const k of keyCands) md.push(`- ${k.word}: ${esc(k.form)} (${k.voices} voices, ${k.clips} clips)${k.note ? `: not safe, ${k.note}` : ""}`);
md.push("");
fs.writeFileSync(path.join(DIR, "tables.md"), md.join("\n"));

console.log(JSON.stringify({ clips: summary.clips, voices: summary.voices.length, cards: summary.cards, app: summary.appClips, aliasCandidates: summary.aliasCandidates, falseGreenPairs: summary.falseGreenPairs, hardCards: hard.length }));
