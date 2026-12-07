// Calibration pass (spec/LEARNING_SYSTEM.md section 8 rule 3).
// Every `listen` item is spoken by two ILMU voices and run back through the listener, exactly as the app
// sends it (one word per clip with the rung's word list as prompt; one sentence per clip). Whatever comes
// back for a correctly read word that is not the word itself becomes an alias in content/heard-as.json.
// Aliases that are themselves another word in the curriculum, or could be a child's misreading
// (riskyAlias in shared/align.ts), are dropped.
//
// Usage: npx tsx scripts/calibrate.ts [--rung r4] [--out content/heard-as.json]
// Needs ILMU_API_KEY in the environment or in .dev.vars. Costs about RM0.50 for the full curriculum.
import fs from "node:fs";
import { aliasesFromTranscript, riskyAlias } from "../shared/align";
import { keyOf, rungWordList, rungs, sayText, segmentsOf, splitWords, type Rung } from "../shared/curriculum";

const ILMU = "https://api.ilmu.ai/v1";
const args = process.argv.slice(2);
const onlyRung = args.includes("--rung") ? args[args.indexOf("--rung") + 1] : null;
const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : "content/heard-as.json";
const VOICES = ["voice_1", "voice_3"];

function apiKey(): string {
  if (process.env.ILMU_API_KEY) return process.env.ILMU_API_KEY;
  const v = fs.readFileSync(".dev.vars", "utf8");
  const m = /^ILMU_API_KEY=(.*)$/m.exec(v);
  if (!m) throw new Error("ILMU_API_KEY not found");
  return m[1].trim().replace(/^["']|["']$/g, "");
}
const KEY = apiKey();

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 4; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw last;
}

async function speak(text: string, voice: string): Promise<Uint8Array> {
  return withRetry(async () => {
    const r = await fetch(`${ILMU}/audio/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "ilmu-tts-v2.1", input: text, voice, language: "ms", speed: 0.8, response_format: "mp3" }),
    });
    if (!r.ok) throw new Error(`tts ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  });
}

async function listen(audio: Uint8Array, prompt: string | null): Promise<string> {
  return withRetry(async () => {
    const fd = new FormData();
    fd.append("file", new Blob([audio], { type: "audio/mpeg" }), "clip.mp3");
    fd.append("model", "ilmu-asr-v4.2");
    fd.append("language", "ms");
    fd.append("response_format", "json");
    if (prompt) fd.append("prompt", prompt);
    const r = await fetch(`${ILMU}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${KEY}` }, body: fd });
    if (!r.ok) throw new Error(`asr ${r.status}`);
    return String(((await r.json()) as { text?: string }).text ?? "");
  });
}

// Every word in the curriculum: an alias that is itself one of these is dropped.
const allWords = new Set<string>();
for (const r of rungs) for (const it of r.items) for (const w of splitWords(it.text)) allWords.add(keyOf(w));

interface Job {
  itemId: string;
  rung: Rung;
  text: string;
  words: string[];
}
const jobs: Job[] = [];
for (const r of rungs) {
  if (r.mode !== "listen") continue;
  if (onlyRung && r.id !== onlyRung) continue;
  for (const it of r.items) {
    const all = splitWords(it.text);
    const said = splitWords(sayText(it));
    for (const seg of segmentsOf(it, r.unit)) {
      const words = seg.map((i) => all[i]);
      const spoken = said.length === all.length ? seg.map((i) => said[i]).join(" ") : words.join(" ");
      jobs.push({ itemId: it.id, rung: r, text: spoken, words });
    }
  }
}

const existing: Record<string, Record<string, string[]>> = onlyRung && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
const result: Record<string, Record<string, Set<string>>> = {};
const log: { item: string; voice: string; said: string; heard: string }[] = [];
let done = 0;
let clean = 0;

async function run(job: Job) {
  for (const voice of VOICES) {
    const audio = await speak(job.text, voice);
    const prompt = job.rung.unit === "word" ? rungWordList(job.rung) : null;
    const heard = await listen(audio, prompt);
    log.push({ item: job.itemId, voice, said: job.text, heard });
    const aliases = aliasesFromTranscript(job.words, heard);
    if (!Object.keys(aliases).length) clean++;
    for (const [word, alias] of Object.entries(aliases)) {
      const a = keyOf(alias.replace(/\s+/g, ""));
      if (!a || a === keyOf(word) || allWords.has(a) || riskyAlias(word, a)) continue;
      ((result[job.itemId] ??= {})[word] ??= new Set()).add(a);
    }
  }
  done++;
  if (done % 20 === 0) console.log(`${done}/${jobs.length}`);
}

const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const j = queue.shift()!;
      try {
        await run(j);
      } catch (e) {
        console.log("FAILED", j.itemId, String(e));
      }
    }
  }),
);

const merged: Record<string, Record<string, string[]>> = { ...existing };
if (onlyRung) for (const id of Object.keys(merged)) if (id.startsWith(onlyRung + "-")) delete merged[id];
for (const [id, words] of Object.entries(result)) {
  merged[id] = Object.fromEntries(Object.entries(words).map(([w, s]) => [w, [...s].sort()]));
}
const sorted = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
fs.writeFileSync(out, JSON.stringify(sorted, null, 2) + "\n");
fs.writeFileSync(process.env.CALIBRATION_LOG ?? "calibration-log.json", JSON.stringify(log, null, 1));
console.log(JSON.stringify({ clips: jobs.length * VOICES.length, segments: jobs.length, cleanClips: clean, itemsWithAliases: Object.keys(result).length }));
