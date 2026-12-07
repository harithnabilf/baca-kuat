// Voice stress run, 8 Dec 2026 (spec/VOICE_STRESS.md). Measurement only: nothing in the app changes.
// Synthetic adult voices (ILMU's five, and Gemini's) read every card; ILMU's listener hears each clip with
// the request the Worker makes (language=ms; the level's word list as prompt on word levels only). Every
// transcript is appended to content/stress/transcripts.jsonl as it lands. Scoring is a separate offline step
// (scripts/stress-score.ts), so it can be redone for free.
//
// Usage: npx tsx scripts/stress-voices.ts [--pilot] [--dry] [--until 08:30] [--floor 16] [--no-gemini] [--balance]
//        [--gemini-targets id1,id2] (only these cards, one Gemini Flash-Lite voice: a handful, 10 a day free)
// - Resumable: a clip already in transcripts.jsonl is skipped; synthesised audio is reused from disk.
// - Stops by itself at the clock (Malaysia time), at the balance floor (x-ilmu-payg-balance-myr), on 401 or
//   402, or when ../stress-audio/STOP exists.
// - One ILMU request at a time, at least a second apart; on 429 it sleeps a minute and widens the gap.
// - Listening goes straight to ILMU, never through the live site's /api/listen. The only live-site call is
//   GET /api/say, for the audio the app itself plays.
// - Audio is kept outside the repo, in ../stress-audio/. Keys are read from .dev.vars (ILMU_API_KEY) and
//   ../../.env (GEMINI_API_KEY) and never printed. Gemini is sent card text only.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { keyOf, rungWordList, rungs, sayText, segmentsOf, shortHash, splitWords, type Rung } from "../shared/curriculum";
import { keyWordOf } from "../shared/choices";

const REPO = fileURLToPath(new URL("../", import.meta.url));
const OUT_DIR = path.join(REPO, "content", "stress");
const OUT = path.join(OUT_DIR, "transcripts.jsonl");
const BAL = path.join(OUT_DIR, "balance.jsonl");
const LOG = path.join(OUT_DIR, "run-log.txt");
const AUDIO = path.resolve(REPO, "..", "stress-audio");
const STOP_FILE = path.join(AUDIO, "STOP");

const ILMU = "https://api.ilmu.ai/v1";
const LIVE = "https://baca-kuat.harithnabilf.workers.dev";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta";
const args = process.argv.slice(2);
const arg = (name: string): string | null => (args.includes(name) ? (args[args.indexOf(name) + 1] ?? null) : null);
/** --gemini-targets id1,id2: only these cards, in one Gemini Flash-Lite voice (the free tier gives 10 a day). */
const TARGETS = (arg("--gemini-targets") ?? "").split(",").filter(Boolean);

// Gemini TTS (ai.google.dev speech-generation docs, read 8 Dec): "Standard Malay" is supported; there is no
// language setting, the model detects the language from the text. A voice is labelled "<model>/<voice>".
// The free tier allowed 10 requests a day per model (found 05:34 MYT), so a full Gemini pass is not possible.
const GEMINI_LANES = TARGETS.length
  ? [{ model: "gemini-3.8-flash-lite-tts", voices: ["Charon"] }]
  : [
      { model: "gemini-3.8-flash-tts", voices: ["Kore", "Puck", "Leda"] },
      { model: "gemini-3.8-flash-lite-tts", voices: ["Charon", "Aoede"] },
    ];
const PILOT = args.includes("--pilot");
const NO_GEMINI = args.includes("--no-gemini");
const FLOOR = Number(arg("--floor") ?? "16");
// The header is up to a minute old, so stop a little above the floor (about a minute of spending at most).
const FLOOR_MARGIN = 0.05;
const until = (arg("--until") ?? "08:30").split(":").map(Number);
// Malaysia is UTC+8 all year: 08:30 MYT on 8 Dec 2026 is 00:30 UTC on 8 Dec.
const STOP_AT = Date.UTC(2026, 11, 8, until[0] - 8, until[1]);

// ---------- keys (only the two named lines are read; neither is ever printed) ----------
function readKey(file: string, name: string): string {
  if (!fs.existsSync(file)) return "";
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = new RegExp(`^\\s*(?:export\\s+)?${name}\\s*=\\s*(.*)$`).exec(line);
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return "";
}
const ILMU_KEY = readKey(path.join(REPO, ".dev.vars"), "ILMU_API_KEY");
const GEMINI_KEY = NO_GEMINI ? "" : readKey(path.resolve(REPO, "..", "..", ".env"), "GEMINI_API_KEY");
if (!ILMU_KEY) {
  console.log("ILMU_API_KEY not found in .dev.vars");
  process.exit(2);
}

// ---------- small helpers ----------
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
fs.mkdirSync(OUT_DIR, { recursive: true });
for (const d of ["app", "ilmu", "gemini"]) fs.mkdirSync(path.join(AUDIO, d), { recursive: true });

function log(msg: string): void {
  const line = `${now()} ${msg}`;
  console.log(line);
  fs.appendFileSync(LOG, line + "\n");
}

function slug(text: string): string {
  return keyOf(text.replace(/\s+/g, "-")).replace(/[^a-z0-9]/g, "").slice(0, 32) || "x";
}

function toAB(buf: Uint8Array): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

class Stop extends Error {}

// ---------- what to measure ----------
type Step = "app" | "read" | "key";
type Source = "app" | "ilmu" | "gemini";

interface Clip {
  /** Unique key: a clip already in the output with this key is skipped. */
  key: string;
  step: Step;
  level: string;
  /** Item id (reading and app clips) or "key:<word>" (key words said on their own). */
  id: string;
  /** Sentence number within a passage; 0 otherwise. */
  seg: number;
  /** The card words this clip should be heard as. */
  text: string;
  /** What the voice was asked to say (the item's `say`, or the key word). */
  said: string;
  source: Source;
  voice: string;
  speed: number;
  /** The listener prompt, as the Worker sends it (null: none). */
  prompt: string | null;
  /** App clips: the /api/say link. */
  url?: string;
}

interface Segment {
  level: string;
  rung: Rung;
  id: string;
  seg: number;
  text: string;
  said: string;
  prompt: string | null;
}

const readingSegs: Segment[] = [];
for (const r of rungs) {
  if (r.mode !== "listen") continue;
  const prompt = r.unit === "word" ? rungWordList(r) : null;
  for (const it of r.items) {
    const all = splitWords(it.text);
    const said = splitWords(sayText(it));
    segmentsOf(it, r.unit).forEach((seg, s) => {
      const words = seg.map((i) => all[i]);
      const spoken = said.length === all.length ? seg.map((i) => said[i]).join(" ") : words.join(" ");
      readingSegs.push({ level: r.id, rung: r, id: it.id, seg: s, text: words.join(" "), said: spoken, prompt });
    });
  }
}

// Key words of letter and syllable levels, once per word (kaki is the key word of both k and ka).
const keyWords: { word: string; level: string }[] = [];
const seenKey = new Set<string>();
for (const r of rungs) {
  if (r.mode !== "echo") continue;
  for (const it of r.items) {
    const w = keyWordOf(it);
    if (seenKey.has(keyOf(w))) continue;
    seenKey.add(keyOf(w));
    keyWords.push({ word: w, level: r.id });
  }
}

function appClips(): Clip[] {
  const out: Clip[] = [];
  for (const r of rungs) {
    for (const it of r.items) {
      if (r.mode === "echo") {
        const w = keyWordOf(it);
        const url = `${LIVE}/api/say?item=${encodeURIComponent(it.id)}&part=key&speed=0.8`;
        out.push({ key: `app|${it.id}`, step: "app", level: r.id, id: it.id, seg: 0, text: w, said: w, source: "app", voice: "voice_1", speed: 0.8, prompt: null, url });
      } else {
        const url = `${LIVE}/api/say?item=${encodeURIComponent(it.id)}&speed=0.8`;
        const prompt = r.unit === "word" ? rungWordList(r) : null;
        out.push({ key: `app|${it.id}`, step: "app", level: r.id, id: it.id, seg: 0, text: it.text, said: sayText(it), source: "app", voice: "voice_1", speed: 0.8, prompt, url });
      }
    }
  }
  return out;
}

function readClips(source: Source, voice: string, speed: number, filter: (s: Segment) => boolean = () => true): Clip[] {
  return readingSegs.filter(filter).map((s) => ({
    key: `read|${s.id}|${s.seg}|${source}|${voice}|${speed}`,
    step: "read" as const,
    level: s.level,
    id: s.id,
    seg: s.seg,
    text: s.text,
    said: s.said,
    source,
    voice,
    speed,
    prompt: s.prompt,
  }));
}

function keyClips(source: Source, voice: string, speed: number): Clip[] {
  return keyWords.map((k) => ({
    key: `key|${keyOf(k.word)}|${source}|${voice}|${speed}`,
    step: "key" as const,
    level: k.level,
    id: `key:${k.word}`,
    seg: 0,
    text: k.word,
    said: k.word,
    source,
    voice,
    speed,
    // The Worker sends no prompt on letter and syllable levels.
    prompt: null,
  }));
}

// voice_1 at 0.8 on a word or sentence card is exactly the app's own clip (step 2): only passages, which the
// child reads one sentence at a time, need it again per sentence.
const passageOnly = (s: Segment) => s.rung.unit === "passage";
const SLOW = ["voice_2", "voice_4", "voice_5", "voice_3"];
const NORMAL = ["voice_2", "voice_4", "voice_5"];
const wordCards = (s: Segment) => s.rung.unit === "word";
function ilmuPlan(): Clip[] {
  const plan: Clip[] = [];
  plan.push(...appClips()); // step 2
  if (!args.includes("--full")) {
    // 8 Dec, 05:35 MYT: about RM 1.89 left the account in one step from outside this run, leaving about RM 0.39
    // above the floor. So: the app's own clips, then one extra voice (voice_2, male, against the app's female
    // voice_1) at normal speed over the key words and the word cards, then stop.
    plan.push(...keyClips("ilmu", "voice_2", 1), ...readClips("ilmu", "voice_2", 1, wordCards));
    return plan;
  }
  // --full (a next round with more credit): steps 3 and 4 a voice at a time, so a stop at the floor leaves whole voices.
  for (const v of SLOW) plan.push(...readClips("ilmu", v, 0.8), ...keyClips("ilmu", v, 0.8)); // voice_1 at 0.8 is the app's own
  plan.push(...readClips("ilmu", "voice_1", 0.8, passageOnly));
  for (const v of NORMAL) plan.push(...readClips("ilmu", v, 1), ...keyClips("ilmu", v, 1));
  return plan;
}

// Gemini at its natural pace only: a slowed copy (stretched()) is not an independent sample, and the pilot
// priced the full set above the floor. Gemini has no language setting; it detects the language from the text.
function geminiPlan(): Clip[] {
  const plan: Clip[] = [];
  for (const lane of GEMINI_LANES) {
    for (const v of lane.voices) {
      const voice = `${lane.model}/${v}`;
      if (TARGETS.length) plan.push(...readClips("gemini", voice, 1, (s) => TARGETS.includes(s.id)));
      else plan.push(...readClips("gemini", voice, 1), ...keyClips("gemini", voice, 1));
    }
  }
  return plan;
}

/** What a plan would cost at ILMU's published prices (RM 0.08 per 1,000 characters spoken, RM 0.0002 per second heard). */
function estimate(ilmu: Clip[], gemini: Clip[]): Record<string, number> {
  const todo = ilmu.filter((c) => !done.has(c.key));
  const gtodo = gemini.filter((c) => !done.has(c.key));
  const chars = todo.filter((c) => c.source === "ilmu").reduce((n, c) => n + c.said.length, 0);
  // Seconds heard: the pilot's clips averaged about 1.5 s; a sentence is about 1 s per two words.
  const secs = (c: Clip) => Math.max(1, Math.ceil(splitWords(c.said).length / 2) + (c.speed < 1 ? 0.5 : 0));
  const seconds = [...todo, ...gtodo].reduce((n, c) => n + secs(c), 0);
  return { ilmuClips: todo.length, geminiClips: gtodo.length, ttsChars: chars, seconds, rm: Math.round((chars * 0.00008 + seconds * 0.0002) * 100) / 100 };
}

function pilotPlan(): { ilmu: Clip[]; gemini: Clip[] } {
  const app = appClips();
  const pick = (ids: string[]) => app.filter((c) => ids.includes(c.id));
  const ilmu = [
    ...pick(["r4-buku", "r6-ayam", "r12-ini-buku-saya", "r1-a-ayam", "r3-bu-buku"]),
    ...readClips("ilmu", "voice_2", 1, (s) => s.id === "r4-buku" || s.id === "r12-ini-buku-saya"),
    ...readClips("ilmu", "voice_3", 0.8, (s) => s.id === "r4-buku" || s.id === "r12-ini-buku-saya"),
    ...readClips("ilmu", "voice_4", 1, (s) => s.id === "r4-buku" || s.id === "r12-ini-buku-saya"),
    ...readClips("ilmu", "voice_5", 0.8, (s) => s.id === "r4-buku" || s.id === "r12-ini-buku-saya"),
    ...keyClips("ilmu", "voice_4", 0.8).filter((c) => c.text === "ayam"),
  ];
  const gem: Clip[] = [];
  for (const v of ["Kore", "Puck"]) {
    const voice = `${GEMINI_LANES[0].model}/${v}`;
    gem.push(...readClips("gemini", voice, 1, (s) => s.id === "r4-buku" || s.id === "r12-ini-buku-saya"));
    gem.push(...readClips("gemini", voice, 0.8, (s) => s.id === "r4-buku"));
  }
  return { ilmu, gemini: gem };
}

// ---------- resume ----------
const done = new Set<string>();
if (fs.existsSync(OUT)) {
  for (const line of fs.readFileSync(OUT, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      done.add((JSON.parse(line) as { key: string }).key);
    } catch {
      /* a half-written last line: that clip runs again */
    }
  }
}

// ---------- ILMU: one request at a time, at least a second apart ----------
let gapMs = 1000;
let lastStart = 0;
let balance: number | null = null;
let firstBalance: number | null = null;
let balanceRaw = "";
const spent = { ttsChars: 0, asrSeconds: 0, ttsCalls: 0, asrCalls: 0, appFetches: 0, clips: 0 };
/** This run's own spend so far at ILMU's published prices. */
const ownSpend = () => spent.ttsChars * 0.00008 + spent.asrSeconds * 0.0002;

async function slot(): Promise<void> {
  const wait = lastStart + gapMs - Date.now();
  if (wait > 0) await sleep(wait);
  lastStart = Date.now();
}

// Speech and listening answers carry slightly different (stale) balances, so the lowest value seen is kept,
// and written down at most every 20 seconds.
let lastLogged = 0;
// Spike guard (planning session, 8 Dec): if the balance falls by more than RM 0.20 within a minute beyond what
// this run's own calls explain, stop and write the readings down.
const SPIKE_RM = 0.2;
const readings: { t: number; v: number; own: number }[] = [];
let spike = "";
function noteBalance(r: Response): void {
  const raw = r.headers.get("x-ilmu-payg-balance-myr");
  if (!raw) return;
  const v = Number(raw);
  if (!Number.isFinite(v)) return;
  if (firstBalance === null) firstBalance = v;
  const t = Date.now();
  readings.push({ t, v, own: ownSpend() });
  while (readings.length && readings[0].t < t - 60_000) readings.shift();
  for (const p of readings) {
    const unexplained = p.v - v - (ownSpend() - p.own);
    if (unexplained > SPIKE_RM && !spike) {
      spike = `balance spike: RM ${p.v} at ${new Date(p.t).toISOString()} to RM ${raw} at ${new Date(t).toISOString()}, own calls about RM ${(ownSpend() - p.own).toFixed(4)}`;
      fs.appendFileSync(BAL, JSON.stringify({ at: now(), myr: v, raw, clips: spent.clips, spike }) + "\n");
    }
  }
  if (balance !== null && v >= balance) return;
  balance = v;
  balanceRaw = raw;
  if (Date.now() - lastLogged > 20_000) {
    lastLogged = Date.now();
    fs.appendFileSync(BAL, JSON.stringify({ at: now(), myr: v, raw, clips: spent.clips }) + "\n");
  }
}

function checkStops(): void {
  if (spike) throw new Stop(spike);
  if (Date.now() >= STOP_AT) throw new Stop("clock: stop time reached");
  if (balance !== null && balance <= FLOOR + FLOOR_MARGIN) throw new Stop(`balance floor: header reads RM ${balanceRaw}`);
  if (fs.existsSync(STOP_FILE)) throw new Stop("stop file");
}

async function ilmuCall(kind: string, make: () => Promise<Response>): Promise<Response | null> {
  let tries = 0;
  let limited = 0;
  while (tries < 4) {
    checkStops();
    await slot();
    let r: Response;
    try {
      r = await make();
    } catch (e) {
      tries++;
      log(`${kind}: network error (${String(e).slice(0, 100)}), try ${tries}`);
      await sleep(3000 * 2 ** tries);
      continue;
    }
    noteBalance(r);
    if (r.ok) return r;
    const body = (await r.text()).replace(/\s+/g, " ").slice(0, 200);
    if (r.status === 401 || r.status === 402) throw new Stop(`${kind}: ILMU answered ${r.status} ${body}`);
    if (r.status === 429) {
      limited++;
      gapMs = Math.min(6000, Math.round(gapMs * 1.5));
      log(`${kind}: 429, sleeping 60s, gap now ${gapMs}ms (${body})`);
      if (limited > 8) throw new Stop(`${kind}: 429 nine times in a row`);
      await sleep(60_000);
      continue;
    }
    if (r.status >= 500) {
      tries++;
      log(`${kind}: ${r.status}, try ${tries} (${body})`);
      await sleep(3000 * 2 ** tries);
      continue;
    }
    log(`${kind}: ${r.status}, skipped (${body})`);
    return null;
  }
  return null;
}

async function ilmuSpeak(text: string, voice: string, speed: number): Promise<{ audio: ArrayBuffer; file: string } | null> {
  const file = path.join(AUDIO, "ilmu", `${voice}-${speed}-${slug(text)}-${shortHash(text)}.mp3`);
  if (fs.existsSync(file)) return { audio: toAB(fs.readFileSync(file)), file };
  const r = await ilmuCall("tts", () =>
    fetch(`${ILMU}/audio/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${ILMU_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "ilmu-tts-v2.1", input: text, voice, language: "ms", speed, response_format: "mp3" }),
      signal: AbortSignal.timeout(45_000),
    }),
  );
  if (!r) return null;
  const audio = await r.arrayBuffer();
  spent.ttsCalls++;
  spent.ttsChars += text.length;
  if (audio.byteLength < 200) {
    log(`tts: empty audio for "${text}" ${voice} ${speed}`);
    return null;
  }
  fs.writeFileSync(file, new Uint8Array(audio));
  return { audio, file };
}

async function hear(audio: ArrayBuffer, file: string, prompt: string | null): Promise<{ text: string; seconds: number | null } | null> {
  const ext = path.extname(file).slice(1);
  const mime = ext === "wav" ? "audio/wav" : "audio/mpeg";
  const r = await ilmuCall("asr", () => {
    const fd = new FormData();
    fd.append("file", new Blob([audio], { type: mime }), `clip.${ext}`);
    fd.append("model", "ilmu-asr-v4.2");
    fd.append("language", "ms");
    fd.append("response_format", "json");
    if (prompt) fd.append("prompt", prompt);
    return fetch(`${ILMU}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${ILMU_KEY}` }, body: fd, signal: AbortSignal.timeout(90_000) });
  });
  if (!r) return null;
  const body = (await r.json()) as { text?: string; usage?: { seconds?: number } };
  spent.asrCalls++;
  const seconds = body.usage?.seconds === undefined ? null : Number(body.usage.seconds);
  if (seconds !== null && Number.isFinite(seconds)) spent.asrSeconds += seconds;
  return { text: String(body.text ?? ""), seconds };
}

async function fetchAppClip(c: Clip): Promise<{ audio: ArrayBuffer; file: string; xtts: string } | null> {
  const file = path.join(AUDIO, "app", `${c.id}.mp3`);
  if (fs.existsSync(file)) return { audio: toAB(fs.readFileSync(file)), file, xtts: "disk" };
  checkStops();
  await slot(); // the live site is not ILMU, but an uncached clip would make the Worker call ILMU
  try {
    const r = await fetch(c.url!, { signal: AbortSignal.timeout(45_000) });
    spent.appFetches++;
    const xtts = r.headers.get("x-tts") ?? "";
    // x-tts is recorded as sent. "new" is NOT a fresh synthesis: the edge cache keeps the header of the first answer (CF-Cache-Status: HIT, Age about 17,000 s on 8 Dec).
    if (!r.ok) {
      log(`app clip ${c.id}: ${r.status}, skipped`);
      return null;
    }
    const audio = await r.arrayBuffer();
    if (audio.byteLength < 200) return null;
    fs.writeFileSync(file, new Uint8Array(audio));
    return { audio, file, xtts };
  } catch (e) {
    log(`app clip ${c.id}: ${String(e).slice(0, 100)}`);
    return null;
  }
}

function record(c: Clip, heard: { text: string; seconds: number | null }, audioFile: string, extra: Record<string, unknown> = {}): void {
  const { key, step, level, id, seg, text, said, source, voice, speed, prompt, url } = c;
  const line = { key, step, level, id, seg, text, said, source, voice, speed, prompt: prompt !== null, heard: heard.text, seconds: heard.seconds, audio: path.relative(AUDIO, audioFile).replace(/\\/g, "/"), url, at: now(), ...extra };
  fs.appendFileSync(OUT, JSON.stringify(line) + "\n");
  done.add(key);
  spent.clips++;
}

async function runIlmuClip(c: Clip): Promise<void> {
  if (c.source === "app") {
    const a = await fetchAppClip(c);
    if (!a) return;
    const h = await hear(a.audio, a.file, c.prompt);
    if (h) record(c, h, a.file, { xtts: a.xtts });
    return;
  }
  const a = await ilmuSpeak(c.said, c.voice, c.speed);
  if (!a) return;
  const h = await hear(a.audio, a.file, c.prompt);
  if (h) record(c, h, a.file);
}

// ---------- Gemini: synthesised alongside, listened to by the ILMU loop ----------
// One lane per Gemini model: each has its own quota (the free tier allows 3 requests a minute per model).
interface Lane {
  model: string;
  voices: string[];
  gap: number;
  off: boolean;
  done: boolean;
  shape: "interactions" | "generateContent";
  stats: { calls: number; ok: number; failed: number };
}
const lanes: Lane[] = GEMINI_LANES.map((l) => ({ ...l, gap: 21_000, off: !GEMINI_KEY, done: false, shape: "interactions", stats: { calls: 0, ok: 0, failed: 0 } }));
const geminiFailed = new Set<string>();
const gemOk = () => lanes.reduce((n, l) => n + l.stats.ok, 0);

function geminiFile(voice: string, text: string, speed: number): string {
  const base = path.join(AUDIO, "gemini", `${voice.replace(/[^A-Za-z0-9.-]/g, "_")}-${slug(text)}-${shortHash(text)}`);
  return speed === 1 ? `${base}.wav` : `${base}-x${speed}.wav`;
}

function wavFromPcm(pcm: Uint8Array, rate: number): Uint8Array {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o: number, s: string) => [...s].forEach((ch, i) => h.setUint8(o + i, ch.charCodeAt(0)));
  w(0, "RIFF");
  h.setUint32(4, 36 + pcm.byteLength, true);
  w(8, "WAVE");
  w(12, "fmt ");
  h.setUint32(16, 16, true);
  h.setUint16(20, 1, true);
  h.setUint16(22, 1, true);
  h.setUint32(24, rate, true);
  h.setUint32(28, rate * 2, true);
  h.setUint16(32, 2, true);
  h.setUint16(34, 16, true);
  w(36, "data");
  h.setUint32(40, pcm.byteLength, true);
  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(new Uint8Array(h.buffer), 0);
  out.set(pcm, 44);
  return out;
}

/** The longest base64 audio string anywhere in the response, with the mime type next to it. */
function findAudio(node: unknown, best: { data: string; mime: string } = { data: "", mime: "" }): { data: string; mime: string } {
  if (Array.isArray(node)) for (const x of node) findAudio(x, best);
  else if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (typeof o.data === "string" && o.data.length > best.data.length && o.data.length > 1000) {
      best.data = o.data;
      best.mime = String(o.mimeType ?? o.mime_type ?? "");
    }
    for (const v of Object.values(o)) if (v && typeof v === "object") findAudio(v, best);
  }
  return best;
}

async function geminiRequest(lane: Lane, text: string, voiceName: string): Promise<Response> {
  if (lane.shape === "interactions") {
    return fetch(`${GEMINI}/interactions`, {
      method: "POST",
      headers: { "x-goog-api-key": GEMINI_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        model: lane.model,
        input: [{ type: "user_input", content: [{ type: "text", text }] }],
        response_format: { type: "audio" },
        generation_config: { speech_config: [{ voice: voiceName }] },
      }),
      signal: AbortSignal.timeout(60_000),
    });
  }
  return fetch(`${GEMINI}/models/${lane.model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": GEMINI_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } },
    }),
    signal: AbortSignal.timeout(60_000),
  });
}

/** Synthesise one Gemini clip to disk. Returns false when Gemini is finished for this run. */
async function geminiSpeak(lane: Lane, c: Clip): Promise<boolean> {
  const file = geminiFile(c.voice, c.said, 1);
  if (fs.existsSync(file)) return true;
  const voiceName = c.voice.split("/")[1];
  const tag = `gemini ${lane.model}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (Date.now() >= STOP_AT || fs.existsSync(STOP_FILE) || lane.off) return false;
    let r: Response;
    try {
      lane.stats.calls++;
      r = await geminiRequest(lane, c.said, voiceName);
    } catch (e) {
      log(`${tag}: network error (${String(e).slice(0, 100)})`);
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (r.ok) {
      const best = findAudio(await r.json());
      if (!best.data) {
        log(`${tag}: no audio in the answer for "${c.said}"`);
        geminiFailed.add(c.key);
        lane.stats.failed++;
        return true;
      }
      let bytes: Uint8Array = Buffer.from(best.data, "base64");
      if (!(bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46)) {
        const rate = Number(/rate=(\d+)/.exec(best.mime)?.[1] ?? "24000");
        bytes = wavFromPcm(bytes, rate);
      }
      fs.writeFileSync(file, bytes);
      lane.stats.ok++;
      return true;
    }
    const body = (await r.text()).replace(/\s+/g, " ").slice(0, 300);
    if ((r.status === 400 || r.status === 404) && lane.shape === "interactions" && lane.stats.ok === 0) {
      log(`${tag}: interactions answered ${r.status} (${body}); trying generateContent`);
      lane.shape = "generateContent";
      continue;
    }
    if (r.status === 429) {
      if (/per ?day|PerDay|daily/i.test(body)) {
        log(`${tag}: daily quota reached (${body.slice(0, 160)})`);
        return false;
      }
      lane.gap = Math.min(40_000, Math.round(lane.gap * 1.25));
      log(`${tag}: 429, sleeping 60s, gap now ${lane.gap}ms (${body.slice(0, 160)})`);
      await sleep(60_000);
      continue;
    }
    if (r.status === 401 || r.status === 403 || r.status === 404) {
      log(`${tag}: ${r.status}, this lane is off for the run (${body.slice(0, 160)})`);
      return false;
    }
    log(`${tag}: ${r.status} for "${c.said}" (${body.slice(0, 160)})`);
    if (r.status >= 500) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    geminiFailed.add(c.key);
    lane.stats.failed++;
    return true;
  }
  geminiFailed.add(c.key);
  lane.stats.failed++;
  return true;
}

/** The slowed copy (ffmpeg atempo, pitch kept) stands in for Gemini at 0.8: Gemini has no speed setting. */
function stretched(src: string, speed: number): string | null {
  const out = src.replace(/\.wav$/, `-x${speed}.wav`);
  if (fs.existsSync(out)) return out;
  const p = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-filter:a", `atempo=${speed}`, out]);
  if (p.status !== 0 || !fs.existsSync(out)) {
    log(`ffmpeg failed on ${path.basename(src)}`);
    return null;
  }
  return out;
}

async function geminiLoop(lane: Lane, clips: Clip[]): Promise<void> {
  try {
    await geminiLoopInner(lane, clips.filter((c) => c.voice.startsWith(`${lane.model}/`)));
  } catch (e) {
    // A Gemini failure must never stop the ILMU run.
    log(`gemini ${lane.model}: loop stopped (${String(e).slice(0, 160)})`);
    lane.off = true;
  }
  lane.done = true;
}

async function geminiLoopInner(lane: Lane, clips: Clip[]): Promise<void> {
  const seen = new Set<string>();
  for (const c of clips) {
    if (lane.off) break;
    const f = geminiFile(c.voice, c.said, 1);
    if (seen.has(f) || done.has(c.key)) continue;
    seen.add(f);
    if (fs.existsSync(f)) continue;
    const t0 = Date.now();
    if (!(await geminiSpeak(lane, c))) {
      lane.off = true;
      break;
    }
    const wait = lane.gap - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
  }
}

/** The next Gemini clip whose audio is on disk and not yet heard. */
function nextGemini(clips: Clip[]): Clip | null {
  for (const c of clips) {
    if (done.has(c.key) || geminiFailed.has(c.key)) continue;
    if (fs.existsSync(geminiFile(c.voice, c.said, 1))) return c;
  }
  return null;
}

async function runGeminiClip(c: Clip): Promise<void> {
  const base = geminiFile(c.voice, c.said, 1);
  const file = c.speed === 1 ? base : stretched(base, c.speed);
  if (!file) {
    geminiFailed.add(c.key);
    return;
  }
  const h = await hear(toAB(fs.readFileSync(file)), file, c.prompt);
  if (h) record(c, h, file, { stretch: c.speed === 1 ? undefined : "ffmpeg atempo" });
  else geminiFailed.add(c.key);
}

// ---------- main ----------
async function readBalanceOnly(): Promise<void> {
  // One one-letter clip: the cheapest call that carries the balance header.
  const r = await ilmuCall("tts", () =>
    fetch(`${ILMU}/audio/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${ILMU_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "ilmu-tts-v2.1", input: "a", voice: "voice_1", language: "ms", speed: 1, response_format: "mp3" }),
      signal: AbortSignal.timeout(30_000),
    }),
  );
  if (r) await r.arrayBuffer();
  console.log(JSON.stringify({ at: now(), balance: balanceRaw || null, limit: r?.headers.get("x-ratelimit-limit-requests") ?? null }));
}

async function main(): Promise<void> {
  if (args.includes("--balance")) return readBalanceOnly();
  const plan = PILOT ? pilotPlan() : TARGETS.length ? { ilmu: [], gemini: geminiPlan() } : { ilmu: ilmuPlan(), gemini: geminiPlan() };
  if (args.includes("--dry")) {
    console.log(JSON.stringify(estimate(plan.ilmu, plan.gemini)));
    return;
  }
  const todo = plan.ilmu.filter((c) => !done.has(c.key));
  log(`start${PILOT ? " (pilot)" : ""}: ${todo.length} ILMU clips to go (${plan.ilmu.length - todo.length} already done), ${plan.gemini.filter((c) => !done.has(c.key)).length} Gemini clips, stop at ${new Date(STOP_AT).toISOString()}, floor RM ${FLOOR}`);
  const gem = Promise.all(lanes.filter((l) => !l.off).map((l) => geminiLoop(l, plan.gemini)));
  let reason = "plan finished";
  let lastProgress = 0;
  const t0 = Date.now();
  try {
    for (const c of todo) {
      if (done.has(c.key)) continue;
      await runIlmuClip(c);
      // Interleave: one Gemini clip (listening only, no ILMU speech) after each ILMU clip.
      const g = nextGemini(plan.gemini);
      if (g) await runGeminiClip(g);
      if (spent.clips - lastProgress >= 50) {
        lastProgress = spent.clips;
        log(`progress: ${spent.clips} clips, balance ${balanceRaw}, gemini ${gemOk()} made, gap ${gapMs}ms`);
      }
    }
    // ILMU plan done: keep hearing Gemini clips until Gemini is finished too.
    for (;;) {
      const g = nextGemini(plan.gemini);
      if (g) {
        await runGeminiClip(g);
        continue;
      }
      if (lanes.every((l) => l.done || l.off)) break;
      checkStops();
      await sleep(3000);
    }
  } catch (e) {
    if (e instanceof Stop) reason = e.message;
    else throw e;
  } finally {
    for (const l of lanes) l.off = true;
  }
  await Promise.race([gem, sleep(65_000)]);
  const gemini = lanes.map((l) => ({ model: l.model, shape: l.shape, gap: l.gap, ...l.stats }));
  const summary = { reason, minutes: Math.round((Date.now() - t0) / 600) / 100, firstBalance, lastBalance: balanceRaw || null, ...spent, gemini };
  log(`stop: ${JSON.stringify(summary)}`);
  if (reason.includes("ILMU answered 401") || reason.includes("ILMU answered 402")) process.exitCode = 2;
}

await main();
