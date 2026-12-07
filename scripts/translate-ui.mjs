// Make the Bahasa Melayu interface text with ILMU (ilmu-v3.1), from the English source strings.
// Run by hand at build time, never at runtime:  node scripts/translate-ui.mjs [--all] [--dry]
// By default only strings not yet in shared/ms-ui.json are sent; --all sends every string again.
// Reads the English strings and the current Malay drafts from the code, asks ILMU for the Malay in batches of
// about 40, checks every answer mechanically, and writes shared/ms-ui.json ({ "<English>": "<Malay>" }).
// A string that fails the checks twice keeps its draft and is listed at the end. Needs ILMU_API_KEY in the
// environment or in .dev.vars (never printed). Costs a few sen.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const OUT = path.join(ROOT, "shared", "ms-ui.json");
const ILMU = "https://api.ilmu.ai/v1";
const MODEL = "ilmu-v3.1";
const DRY = process.argv.includes("--dry");
const ALL = process.argv.includes("--all");

const STR = String.raw`"(?:[^"\\\n]|\\.)*"`;
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const lit = (s) => JSON.parse(s);

// ---------- collect English source + Malay draft pairs ----------
const pairs = new Map(); // en -> draft
const add = (en, ms) => {
  if (!en || !ms || en === ms) return; // same in both languages (names, codes)
  if (/\$\{/.test(en) || /\$\{/.test(ms)) return; // built at runtime
  if (!/[a-z]/i.test(en)) return;
  if (!pairs.has(en)) pairs.set(en, ms);
};

// 1. The two dictionaries in src/i18n.ts, matched by key.
const i18n = read("src/i18n.ts");
const block = (name) => {
  const start = i18n.indexOf(`const ${name}`);
  const end = i18n.indexOf("\n};", start);
  const out = {};
  for (const m of i18n.slice(start, end).matchAll(new RegExp(String.raw`^\s+(\w+):\s*(${STR}),?$`, "gm"))) out[m[1]] = lit(m[2]);
  return out;
};
const msDict = block("ms");
const enDict = block("en");
for (const k of Object.keys(enDict)) add(enDict[k], msDict[k]);

// 2. tr("English", "Malay draft") calls anywhere in src.
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const srcFiles = walk("src").filter((f) => /\.(tsx?|mjs)$/.test(f));
// tr("English", "Malay draft") and trf("English {n}", "Malay draft {n}", { n }) calls.
const trRe = new RegExp(String.raw`\btrf?\(\s*(${STR}),\s*(${STR})`, "g");
for (const f of srcFiles) for (const m of read(f).matchAll(trRe)) add(lit(m[1]), lit(m[2]));

// 3. { ms: "...", en: "..." } pairs on the landing and info pages.
const pairRe = new RegExp(String.raw`\bms:\s*(${STR}),\s*en:\s*(${STR})`, "g");
for (const m of read("src/screens/Landing.tsx").matchAll(pairRe)) add(lit(m[2]), lit(m[1]));
// Reward examples and sticker names.
for (const m of read("src/store.ts").matchAll(pairRe)) add(lit(m[2]), lit(m[1]));

// 4. The spoken prompts.
const promptRe = new RegExp(String.raw`\ben:\s*(${STR}),\s*ms:\s*(${STR})`, "g");
for (const m of read("shared/prompts.ts").matchAll(promptRe)) add(lit(m[1]), lit(m[2]));

// ---------- the request ----------
const GLOSSARY = [
  "Baca Kuat",
  "Bagus",
  "Cuba lagi",
  "Tekan dan baca",
  "Tekan yang kamu dengar",
  "Dengar dulu",
  "Cukup untuk hari ini. Jumpa esok.",
  "Ibu bapa, betul ke?",
  "Biar ibu bapa yang tanda",
  "Contoh",
  "Data contoh",
  "Dirancang",
  "Ulang kaji",
  "perkataan yang saya boleh baca",
  "Prototaip pelajar untuk ILMUcode: Jom Bina. Bukan alat rasmi KPM dan bukan diagnosis.",
  "AI dengar bacaan dan tandakan perkataan yang ia tidak dengar dengan jelas. Ibu bapa boleh betulkan bila-bila masa.",
  "teman anak dan pastikan dia fokus",
  "Dibina atas ILMU: suara dan pendengaran untuk pertuturan Malaysia.",
  "Amalan kemahiran membaca awal, disusun mengikut urutan kemahiran literasi dalam manual saringan Program Intervensi Tahun 1 KPM (edisi pendidikan khas, sesi 2024/2025).",
];

const SYSTEM = [
  "Anda menterjemah teks antara muka sebuah aplikasi latihan membaca untuk kanak-kanak Malaysia berumur 5 hingga 8 tahun dan ibu bapa mereka.",
  "Tulis dalam Bahasa Melayu standard Malaysia (bukan Bahasa Indonesia) yang mudah dibaca oleh ibu bapa yang sibuk: ayat pendek, huruf besar hanya di awal ayat dan pada nama khas, tiada tanda seru kecuali dalam \"Bagus!\".",
  "Setiap item ialah teks Inggeris. Terjemahkan maksudnya ke Bahasa Melayu yang semula jadi, seperti yang ditulis oleh guru Tahun Satu di Malaysia, bukan terjemahan perkataan demi perkataan.",
  "Tulis \"Bahasa Melayu\" sepenuhnya; jangan singkatkan kepada BM.",
  "Jangan tinggalkan perkataan Inggeris kecuali nama produk atau nama khas: Baca Kuat, ILMU, ILMUcode, Jom Bina, YTL AI Labs, Duolingo, Google, Cloudflare, GitHub, Chrome, Safari, Android, iPhone, nama model seperti ilmu-asr-v4.2, dan RM.",
  "Kekalkan semua nombor, tanda kurung kurawal seperti {name}, simbol seperti → dan ⋮, dan perkataan Melayu dalam tanda petik (contohnya \"buku\" atau \"ba, baju\") tepat seperti asal.",
  "Jangan sekali-kali guna perkataan \"salah\" untuk kanak-kanak.",
  `Gunakan frasa tetap berikut tepat seperti ini apabila maksudnya sesuai: ${GLOSSARY.map((g) => `"${g}"`).join("; ")}.`,
  "Untuk butang dan label pendek, guna satu hingga tiga perkataan.",
  "Untuk \"tap\", guna \"tekan\", bukan \"ketuk\".",
  "Arahan dan pujian yang ditujukan kepada kanak-kanak (contohnya \"Now you say it\", \"Tap the one you heard\", \"You heard it right\", \"Words I can read\") memanggil kanak-kanak \"kamu\". Teks untuk ibu bapa dan guru memanggil mereka \"anda\".",
  "Jangan tambah perkataan yang tiada maksudnya dalam teks Inggeris.",
  "Balas dengan JSON sahaja, dalam bentuk {\"<id>\": \"<teks Melayu>\"}, satu entri untuk setiap id, tanpa penjelasan.",
].join("\n");

function apiKey() {
  if (process.env.ILMU_API_KEY) return process.env.ILMU_API_KEY;
  const m = /^ILMU_API_KEY=(.*)$/m.exec(read(".dev.vars"));
  if (!m) throw new Error("ILMU_API_KEY not found in the environment or .dev.vars");
  return m[1].trim().replace(/^"|"$/g, "");
}

async function ask(items) {
  const body = {
    model: MODEL,
    messages: [
      { role: "system", content: SYSTEM },
      // English only: the Malay is ILMU's own. The draft stays here, for the checks and as the fallback.
      { role: "user", content: JSON.stringify(items.map(([id, en]) => ({ id, en }))) },
    ],
    temperature: 0.2,
    max_tokens: 8000,
  };
  const r = await fetch(`${ILMU}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey()}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180_000),
  });
  if (!r.ok) throw new Error(`ILMU ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const data = await r.json();
  const content = String(data.choices?.[0]?.message?.content ?? "");
  const json = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

// ---------- mechanical checks ----------
const nums = (s) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).sort().join(" ");
const braces = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join(" ");
const quoted = (s) => (s.match(/"[^"]+"/g) ?? []).sort().join(" ");
function problem(en, draft, out) {
  if (typeof out !== "string" || !out.trim()) return "empty";
  if (nums(out) !== nums(draft) && nums(out) !== nums(en)) return "numbers changed";
  if (braces(out) !== braces(en)) return "placeholders changed";
  if (quoted(draft) && quoted(out) !== quoted(draft)) return "quoted words changed";
  if (/\bsalah\b/i.test(out) && !/\bsalah\b/i.test(draft)) return "uses salah";
  if (out.includes("!") && !draft.includes("!")) return "exclamation mark";
  // Whole words only, so "contohnya" (for example) is not taken for the label "Contoh".
  const esc = (g) => g.replace(/[.*+?^${}()|[\]\\]/g, (c) => "\\" + c);
  const has = (text, g) => new RegExp(`(^|[^\\p{L}])${esc(g)}(?![\\p{L}])`, "iu").test(text);
  for (const g of GLOSSARY) if (has(draft, g) && !has(out, g)) return `glossary "${g}" changed`;
  if (out.length > Math.max(draft.length * 1.6, en.length * 2) + 12) return "much longer";
  if (en.split(/\s+/).length >= 3 && out.trim().toLowerCase() === en.trim().toLowerCase()) return "left in English";
  return null;
}

// ---------- run ----------
const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const all = [...pairs.entries()].filter(([en]) => ALL || !(en in existing)).map(([en, draft], i) => [String(i + 1), en, draft]);
console.log(`${pairs.size} interface strings found; ${all.length} to send to ILMU.`);
if (DRY) {
  for (const [, en, d] of all.slice(0, 20)) console.log(`- ${en}  =>  ${d}`);
  process.exit(0);
}

// Keep earlier ILMU answers for strings that are still in the code; drop ones the code no longer uses.
const result = ALL ? {} : Object.fromEntries(Object.entries(existing).filter(([en]) => pairs.has(en)));
const kept = [];
const failed = [];
for (let i = 0; i < all.length; i += 40) {
  const batch = all.slice(i, i + 40);
  const got = await ask(batch);
  for (const [id, en, draft] of batch) {
    const why = problem(en, draft, got[id]);
    if (why) failed.push([id, en, draft, why]);
    else result[en] = got[id].trim();
  }
  console.log(`batch ${i / 40 + 1}: ${batch.length} sent`);
}
if (failed.length) {
  console.log(`retrying ${failed.length} once`);
  const got = await ask(failed.map(([id, en, draft]) => [id, en, draft]));
  for (const [id, en, draft, firstWhy] of failed) {
    const why = problem(en, draft, got[id]);
    if (why) kept.push({ en, draft, why: why || firstWhy });
    else result[en] = got[id].trim();
  }
}

// Keep the spaces the English starts or ends with (a string joined to a link), and sentence case like the
// English: a capital where the English starts with one. Mechanical fixes, not rewrites.
for (const en of Object.keys(result)) {
  let v = result[en].trim();
  if (/^[A-Z]/.test(en.trim()) && /^[a-z]/.test(v)) v = v[0].toUpperCase() + v.slice(1);
  result[en] = en.match(/^\s*/)[0] + v + en.match(/\s*$/)[0];
}
const sorted = Object.fromEntries(Object.keys(result).sort().map((k) => [k, result[k]]));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
const changed = Object.keys(result).filter((en) => result[en] !== pairs.get(en)).length;
console.log(`${Object.keys(result).length} strings from ILMU written to shared/ms-ui.json (${changed} differ from the draft).`);
if (kept.length) {
  console.log(`${kept.length} kept the draft:`);
  for (const k of kept) console.log(`- "${k.en}" (${k.why}) -> draft "${k.draft}"`);
}
