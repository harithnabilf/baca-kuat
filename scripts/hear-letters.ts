// Nobody has heard the letter and syllable audio (levels 1 to 3). This sends each cached clip, exactly as the
// app plays it, once through ILMU's listener and prints what came back, so the owner knows which to listen to first.
// Needs ILMU_API_KEY in the environment or in .dev.vars (never printed). About 42 short clips: a couple of sen.
// Usage: npx tsx scripts/hear-letters.ts [base-url]
import fs from "node:fs";
import { rungs } from "../shared/curriculum";

const BASE = process.argv[2] ?? "https://baca-kuat.harithnabilf.workers.dev";
const ILMU = "https://api.ilmu.ai/v1";

function key(): string {
  if (process.env.ILMU_API_KEY) return process.env.ILMU_API_KEY;
  const m = /^ILMU_API_KEY=(.*)$/m.exec(fs.readFileSync(".dev.vars", "utf8"));
  if (!m) throw new Error("ILMU_API_KEY not found");
  return m[1].trim().replace(/^"|"$/g, "");
}

const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

async function main() {
  const k = key();
  const rows: { level: string; id: string; say: string; heard: string; flag: string }[] = [];
  for (const r of rungs.filter((x) => x.mode === "echo")) {
    for (const it of r.items) {
      const say = String(it.say ?? it.text);
      const audio = await fetch(`${BASE}/api/say?item=${encodeURIComponent(it.id)}&speed=0.8`);
      if (!audio.ok) {
        rows.push({ level: r.id, id: it.id, say, heard: `(audio ${audio.status})`, flag: "?" });
        continue;
      }
      const fd = new FormData();
      fd.append("file", new File([await audio.arrayBuffer()], "clip.mp3", { type: "audio/mpeg" }));
      fd.append("model", "ilmu-asr-v4.2");
      fd.append("language", "ms");
      fd.append("response_format", "json");
      const res = await fetch(`${ILMU}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${k}` }, body: fd });
      const heard = res.ok ? String(((await res.json()) as { text?: string }).text ?? "") : `(error ${res.status})`;
      // Flag when the sound itself (before the comma) does not come back at the start.
      const sound = norm(say.split(",")[0]);
      const h = norm(heard);
      const flag = h.startsWith(sound + " ") || h === sound ? "" : "listen";
      rows.push({ level: r.id, id: it.id, say, heard, flag });
    }
  }
  console.log("| Level | Said (`say`) | Heard by the listener | Listen first? |");
  console.log("|---|---|---|---|");
  for (const x of rows) console.log(`| ${x.level} | ${x.say} | ${x.heard.replace(/\|/g, "/")} | ${x.flag === "listen" ? "yes" : ""} |`);
  console.log(`\n${rows.filter((x) => x.flag === "listen").length} of ${rows.length} to listen to first.`);
}

main().catch((e) => {
  console.error(String(e?.message ?? e));
  process.exit(1);
});
