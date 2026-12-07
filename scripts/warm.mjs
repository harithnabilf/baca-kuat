// Pre-warm the speech cache for the whole curriculum, so nobody waits for a first synthesis.
// Usage: node scripts/warm.mjs [base-url] [--prompts-only | --keys]  (--keys: the key words and the prompts)
// Calls the live Worker, which synthesises with ILMU once and keeps the MP3 in KV for good.
import fs from "node:fs";

const base = process.argv.slice(2).find((a) => a.startsWith("http")) ?? "https://baca-kuat.harithnabilf.workers.dev";
const cur = JSON.parse(fs.readFileSync(new URL("../content/curriculum.json", import.meta.url), "utf8"));
const words = (t) => t.split(/\s+/).filter((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length > 0);

const urls = [];
for (const r of cur.rungs) {
  for (const it of r.items) {
    urls.push(`${base}/api/say?item=${encodeURIComponent(it.id)}&speed=0.8`);
    if (r.unit === "sentence" || r.unit === "passage") {
      words(it.text).forEach((_, w) => urls.push(`${base}/api/say?item=${encodeURIComponent(it.id)}&speed=0.8&w=${w}`));
    }
  }
}

// Letter and syllable levels: the key word alone ("ayam"), which is what those levels play.
const keys = [];
for (const r of cur.rungs) if (r.mode === "echo") for (const it of r.items) keys.push(`${base}/api/say?item=${encodeURIComponent(it.id)}&part=key&speed=0.8`);
urls.push(...keys);

// The fixed spoken prompts (shared/prompts.ts), at normal speed.
const PROMPT_KEYS = ["read", "good", "again", "listen", "start", "startSyl", "which", "whichSyl", "say", "picture", "hearWord", "build", "enough"];
for (const k of PROMPT_KEYS) urls.push(`${base}/api/say?p=${k}&speed=1`);
if (process.argv.includes("--prompts-only")) urls.splice(0, urls.length - PROMPT_KEYS.length);
else if (process.argv.includes("--keys")) urls.splice(0, urls.length - PROMPT_KEYS.length - keys.length);

let ok = 0, fresh = 0, failed = 0;
const queue = [...urls];
async function worker() {
  while (queue.length) {
    const u = queue.shift();
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch(u);
        const b = await r.arrayBuffer();
        if (r.ok && b.byteLength > 500) {
          ok++;
          if (r.headers.get("x-tts") === "new") fresh++;
          break;
        }
        if (attempt === 2) { failed++; console.log("FAIL", r.status, u); }
      } catch (e) {
        if (attempt === 2) { failed++; console.log("ERR", u, String(e)); }
      }
      await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
    }
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(JSON.stringify({ total: urls.length, ok, newlySynthesised: fresh, failed }));
