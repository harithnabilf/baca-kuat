// Speak-then-transcribe round trip against the live site (BUILD_SPEC section 7).
// Each case gets audio (the cached app voice from /api/say, or fresh ILMU speech for a deliberate misreading),
// sends it to the live /api/listen exactly as the app does, and lines the text up with the card using the
// app's own align() and calibrated aliases. Exits non-zero if any case does not come out as expected.
//
// Usage: npx tsx scripts/roundtrip.ts [https://baca-kuat.harithnabilf.workers.dev]
// Cost: about 13 short clips of listening and about 60 characters of fresh speech.
import fs from "node:fs";
import { align } from "../shared/align";
import { aliasesFor, findItem, splitWords } from "../shared/curriculum";

const BASE = process.argv[2] ?? "https://baca-kuat.harithnabilf.workers.dev";

function apiKey(): string {
  if (process.env.ILMU_API_KEY) return process.env.ILMU_API_KEY;
  const m = /^ILMU_API_KEY=(.*)$/m.exec(fs.readFileSync(".dev.vars", "utf8"));
  if (!m) throw new Error("ILMU_API_KEY not found");
  return m[1].trim().replace(/^["']|["']$/g, "");
}

async function cachedVoice(itemId: string): Promise<ArrayBuffer> {
  const r = await fetch(`${BASE}/api/say?item=${encodeURIComponent(itemId)}&speed=0.8`);
  if (!r.ok) throw new Error(`say ${itemId} ${r.status}`);
  return r.arrayBuffer();
}

async function freshVoice(text: string): Promise<ArrayBuffer> {
  const r = await fetch("https://api.ilmu.ai/v1/audio/speech", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey()}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "ilmu-tts-v2.1", input: text, voice: "voice_1", language: "ms", speed: 0.8, response_format: "mp3" }),
  });
  if (!r.ok) throw new Error(`tts ${r.status}`);
  return r.arrayBuffer();
}

async function listen(audio: ArrayBuffer, rung: string): Promise<string> {
  const r = await fetch(`${BASE}/api/listen?rung=${rung}`, { method: "POST", headers: { "content-type": "audio/mpeg" }, body: audio });
  const j = (await r.json()) as { text?: string; error?: string };
  if (!r.ok) throw new Error(`listen ${r.status} ${j.error ?? ""}`);
  return j.text ?? "";
}

interface Case {
  name: string;
  item: string;
  /** What is actually said. Omit to use the app's own cached voice for the card. */
  said?: string;
  /** Card words expected to come out amber (not heard clearly). Everything else must be green. */
  amber: string[];
}

const cases: Case[] = [
  { name: "sentence read correctly", item: "r12-ini-buku-saya", amber: [] },
  { name: "sentence read correctly", item: "r12-ibu-masak-nasi", amber: [] },
  { name: "longer sentence read correctly", item: "r13-adik-main-bola-di-padang", amber: [] },
  { name: "one word swapped (pasar for padang)", item: "r13-adik-main-bola-di-padang", said: "Adik main bola di pasar.", amber: ["padang"] },
  { name: "one word swapped (makan for masak)", item: "r12-ibu-masak-nasi", said: "Ibu makan nasi.", amber: ["masak"] },
  { name: "single word read correctly", item: "r4-buku", amber: [] },
  { name: "single word read correctly", item: "r4-bola", amber: [] },
  { name: "single word read correctly", item: "r4-mata", amber: [] },
  { name: "single word read correctly", item: "r8-kucing", amber: [] },
  { name: "single word read correctly", item: "r10-nyamuk", amber: [] },
  { name: "single word misread (buka for buku)", item: "r4-buku", said: "buka", amber: ["buku"] },
  { name: "single word misread, b for d (babu for dadu)", item: "r4-dadu", said: "babu", amber: ["dadu"] },
  { name: "single word misread, ending dropped (kaca for kacang)", item: "r8-kacang", said: "kaca", amber: ["kacang"] },
];

let failed = 0;
for (const c of cases) {
  const found = findItem(c.item);
  if (!found) {
    console.log(`SKIP  ${c.item}: not in the curriculum`);
    continue;
  }
  const { item, rung } = found;
  const words = splitWords(item.text);
  const targets = words.map((w) => ({ text: w, aliases: aliasesFor(item.id, w) }));
  try {
    const audio = c.said ? await freshVoice(c.said) : await cachedVoice(item.id);
    const heard = await listen(audio, rung.id);
    const { matched } = align(targets, heard);
    const amber = words.filter((_, i) => !matched[i]).map((w) => w.toLowerCase().replace(/[^\p{L}-]/gu, ""));
    const want = [...c.amber].sort().join(",");
    const got = [...amber].sort().join(",");
    const ok = want === got;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${c.name}: card "${item.text}"${c.said ? `, said "${c.said}"` : ""}, heard "${heard}", amber [${got}]${ok ? "" : `, expected [${want}]`}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${c.name} (${c.item}): ${String(e)}`);
  }
}
console.log(`\n${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
