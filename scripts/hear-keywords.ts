// Letter and syllable levels ask the child to say the key word ("ayam"). This checks what ILMU's listener
// writes when each key word is said on its own, so "I am" can count for "ayam". It speaks every key word
// with two ILMU voices, sends each clip through the listener with and without the level's key words as the
// prompt, and writes content/heard-key.json: { "<key word>": ["what was heard", ...] }.
// Needs ILMU_API_KEY in the environment or in .dev.vars (never printed). About 80 short clips: a few sen.
// Usage: npx tsx scripts/hear-keywords.ts [--dry]
import fs from "node:fs";
import { rungs } from "../shared/curriculum";
import { keyWordOf } from "../shared/choices";
import { saidWord, tokenize } from "../shared/align";

const ILMU = "https://api.ilmu.ai/v1";
const VOICES = ["voice_1", "voice_3"];
const OUT = "content/heard-key.json";
const DRY = process.argv.includes("--dry");

function key(): string {
  if (process.env.ILMU_API_KEY) return process.env.ILMU_API_KEY;
  const m = /^ILMU_API_KEY=(.*)$/m.exec(fs.readFileSync(".dev.vars", "utf8"));
  if (!m) throw new Error("ILMU_API_KEY not found");
  return m[1].trim().replace(/^"|"$/g, "");
}

async function speak(k: string, text: string, voice: string): Promise<ArrayBuffer | null> {
  const r = await fetch(`${ILMU}/audio/speech`, {
    method: "POST",
    headers: { authorization: `Bearer ${k}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "ilmu-tts-v2.1", input: text, voice, language: "ms", speed: 1, response_format: "mp3" }),
  });
  return r.ok ? r.arrayBuffer() : null;
}

async function hear(k: string, audio: ArrayBuffer, prompt?: string): Promise<string> {
  const fd = new FormData();
  fd.append("file", new File([audio], "clip.mp3", { type: "audio/mpeg" }));
  fd.append("model", "ilmu-asr-v4.2");
  fd.append("language", "ms");
  fd.append("response_format", "json");
  if (prompt) fd.append("prompt", prompt);
  const r = await fetch(`${ILMU}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${k}` }, body: fd });
  return r.ok ? String(((await r.json()) as { text?: string }).text ?? "") : `(error ${r.status})`;
}

async function main() {
  const k = key();
  const words = new Map<string, string>(); // key word -> the prompt of its level
  for (const r of rungs.filter((x) => x.mode === "echo")) {
    const prompt = [...new Set(r.items.map((it) => keyWordOf(it)))].join(", ");
    for (const it of r.items) if (!words.has(keyWordOf(it))) words.set(keyWordOf(it), prompt);
  }
  console.log(`${words.size} key words, ${VOICES.length} voices.`);
  if (DRY) return console.log([...words.keys()].join(", "));

  const existing: Record<string, string[]> = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
  const out: Record<string, Set<string>> = {};
  let plainOk = 0;
  let promptOk = 0;
  let total = 0;
  const rows: string[] = [];
  for (const [word, prompt] of words) {
    out[word] = new Set(existing[word] ?? []);
    for (const voice of VOICES) {
      const audio = await speak(k, word, voice);
      if (!audio) {
        rows.push(`| ${word} | ${voice} | (no audio) | |`);
        continue;
      }
      const plain = await hear(k, audio);
      const prompted = await hear(k, audio, prompt);
      total++;
      if (saidWord(word, plain)) plainOk++;
      if (saidWord(word, prompted)) promptOk++;
      rows.push(`| ${word} | ${voice} | ${plain} | ${prompted} |`);
      for (const heard of [plain, prompted]) {
        if (heard.startsWith("(error")) continue;
        const joined = tokenize(heard).join(" ");
        if (joined && joined.replace(/\s+/g, "") !== word && joined.length <= 24) out[word].add(joined);
      }
    }
  }
  console.log("| Key word | Voice | Heard, no prompt | Heard, with the level's key words as prompt |");
  console.log("|---|---|---|---|");
  for (const r of rows) console.log(r);
  console.log(`\nAccepted before adding these as aliases: ${plainOk}/${total} without a prompt, ${promptOk}/${total} with one.`);
  const sorted = Object.fromEntries(
    Object.keys(out)
      .sort()
      .filter((w) => out[w].size)
      .map((w) => [w, [...out[w]].sort()]),
  );
  fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`${Object.keys(sorted).length} key words with heard forms written to ${OUT}.`);
}

main().catch((e) => {
  console.error(String(e?.message ?? e));
  process.exit(1);
});
