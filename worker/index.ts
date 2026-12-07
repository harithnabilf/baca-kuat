// Baca Kuat Worker: serves the app and a small API in front of ILMU.
// The ILMU key stays here. Audio is never stored. Caps protect the RM20 of credit (BUILD_SPEC 4.2).
import { ALLOWED_SPEEDS, findItem, findRung, keyOf, rungWordList, sayText, shortHash, splitWords, rungs } from "../shared/curriculum";
import { STORY, checkStory, childWords, fallbackStory, storySystemPrompt, storyUserPrompt, storyWordList } from "../shared/story";
import { MAX_LINE, sanitizeLineInput, systemPrompt, templateLine, userPrompt, validateRewrite, withName } from "../shared/line";
import { demoClass } from "../shared/demo";
import { PROMPTS, isPromptKey } from "../shared/prompts";
import { keyWordOf } from "../shared/choices";

interface Env {
  BK: KVNamespace;
  ASSETS: Fetcher;
  ILMU_API_KEY: string;
}

const ILMU = "https://api.ilmu.ai/v1";
const VOICE = "voice_1";
const MAX_CLIP_BYTES = 500 * 1024;
const RESERVE_SECONDS = 20;

const GLOBAL = { listenSec: 4000, speakChars: 20000, lines: 300 };
// Judges in one office may share an address: generous per-IP limits; the global daily caps bound the spend.
const PER_IP = { clips: 1500, lines: 150, sayLines: 150, classes: 10, progress: 600 };

// ---------- caps: in memory per isolate, flushed to KV at most once a minute ----------

interface Totals { listenSec: number; speakChars: number; lines: number }
const zero = (): Totals => ({ listenSec: 0, speakChars: 0, lines: 0 });

const mem = {
  day: "",
  base: zero(), // last known KV totals
  delta: zero(), // local, not yet flushed
  baseAt: 0,
  flushAt: 0,
  ip: new Map<string, { clips: number; lines: number; sayLines: number; classes: number; progress: number }>(),
  downUntil: { listen: 0, speak: 0, text: 0 },
  /** The ILMU account's pay-as-you-go balance, as ILMU last reported it (see noteBalance). */
  balance: null as { myr: number; at: string } | null,
  balanceDirty: false,
  balanceReadAt: 0,
  balanceSavedAt: 0,
};

// ILMU sends the account's pay-as-you-go balance (MYR, before the call, up to a minute old) in a header on
// /v1/audio/* and /v1/chat/completions answers: docs.ilmu.ai/docs/platform/rate-limits, "Balance headers".
// There is no balance endpoint, so the Worker keeps the last value it saw and /api/health shows it.
const BALANCE_KEY = "ilmu:balance";

function noteBalance(r: Response) {
  const raw = r.headers.get("x-ilmu-payg-balance-myr");
  const myr = raw === null || raw.trim() === "" ? NaN : Number(raw);
  if (!Number.isFinite(myr)) return;
  mem.balance = { myr: Math.round(myr * 100) / 100, at: new Date().toISOString() };
  mem.balanceDirty = true;
}

async function readBalance(env: Env): Promise<{ myr: number; at: string } | null> {
  if (Date.now() - mem.balanceReadAt > 60_000) {
    mem.balanceReadAt = Date.now();
    const kv = await env.BK.get<{ myr: number; at: string }>(BALANCE_KEY, "json").catch(() => null);
    if (kv && (!mem.balance || kv.at > mem.balance.at)) mem.balance = kv;
  }
  return mem.balance;
}

function myDay(): string {
  // Malaysia time, so the daily cap resets at local midnight.
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

async function loadTotals(env: Env): Promise<Totals> {
  const day = myDay();
  if (mem.day !== day) {
    mem.day = day;
    mem.base = zero();
    mem.delta = zero();
    mem.baseAt = 0;
    mem.ip.clear();
  }
  if (Date.now() - mem.baseAt > 60_000) {
    const v = await env.BK.get<Totals>(`caps:${day}`, "json").catch(() => null);
    mem.base = { ...zero(), ...(v ?? {}) };
    mem.baseAt = Date.now();
  }
  return {
    listenSec: mem.base.listenSec + mem.delta.listenSec,
    speakChars: mem.base.speakChars + mem.delta.speakChars,
    lines: mem.base.lines + mem.delta.lines,
  };
}

async function flush(env: Env, force = false): Promise<void> {
  // At most one KV write a minute per isolate for the balance (KV writes are limited; the value is a minute old anyway).
  if (mem.balanceDirty && mem.balance && Date.now() - mem.balanceSavedAt > 60_000) {
    mem.balanceDirty = false;
    mem.balanceSavedAt = Date.now();
    await env.BK.put(BALANCE_KEY, JSON.stringify(mem.balance)).catch(() => {});
  }
  const d = mem.delta;
  if (!d.listenSec && !d.speakChars && !d.lines) return;
  if (!force && Date.now() - mem.flushAt < 60_000) return;
  mem.flushAt = Date.now();
  const key = `caps:${mem.day}`;
  const cur = { ...zero(), ...((await env.BK.get<Totals>(key, "json").catch(() => null)) ?? {}) };
  const next = { listenSec: cur.listenSec + d.listenSec, speakChars: cur.speakChars + d.speakChars, lines: cur.lines + d.lines };
  mem.delta = zero();
  mem.base = next;
  mem.baseAt = Date.now();
  await env.BK.put(key, JSON.stringify(next), { expirationTtl: 3 * 86400 });
}

function ipOf(req: Request): string {
  return req.headers.get("cf-connecting-ip") ?? "local";
}

function ipCounts(ip: string) {
  let c = mem.ip.get(ip);
  if (!c) {
    c = { clips: 0, lines: 0, sayLines: 0, classes: 0, progress: 0 };
    mem.ip.set(ip, c);
  }
  return c;
}

// ---------- helpers ----------

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const unavailable = (why: string) => json({ error: "unavailable", why, fallback: true }, 503);

function markDown(kind: keyof typeof mem.downUntil, status: number) {
  // Out of credit: stay down for an hour. Rate limit or server trouble: two minutes.
  mem.downUntil[kind] = Date.now() + (status === 402 ? 3600_000 : 120_000);
}

async function hmac(env: Env, text: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("line:" + env.ILMU_API_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function synthesize(env: Env, text: string, speed: number, language: string): Promise<ArrayBuffer | null> {
  try {
    const r = await fetch(`${ILMU}/audio/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.ILMU_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "ilmu-tts-v2.1", input: text, voice: VOICE, language, speed, response_format: "mp3" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) {
      markDown("speak", r.status);
      return null;
    }
    noteBalance(r);
    return await r.arrayBuffer();
  } catch {
    markDown("speak", 0);
    return null;
  }
}

// ---------- routes ----------

async function health(env: Env): Promise<Response> {
  const t = await loadTotals(env);
  const now = Date.now();
  const hasKey = !!env.ILMU_API_KEY;
  return json({
    ok: true,
    day: mem.day,
    engines: {
      listen: hasKey && now > mem.downUntil.listen && t.listenSec < GLOBAL.listenSec,
      speak: hasKey && now > mem.downUntil.speak && t.speakChars < GLOBAL.speakChars,
      text: hasKey && now > mem.downUntil.text && t.lines < GLOBAL.lines,
    },
    left: {
      listenSeconds: Math.max(0, GLOBAL.listenSec - t.listenSec),
      speechChars: Math.max(0, GLOBAL.speakChars - t.speakChars),
      parentLines: Math.max(0, GLOBAL.lines - t.lines),
    },
    // Today's caps are this app's own limits; the balance is the ILMU account's, as ILMU last reported it.
    balance: await readBalance(env),
    curriculum: { rungs: rungs.length, items: rungs.reduce((n, r) => n + r.items.length, 0) },
  });
}

const EXT: Record<string, string> = {
  "audio/webm": "webm",
  "video/webm": "webm",
  "audio/mp4": "mp4",
  "video/mp4": "mp4",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
};

async function listen(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = EXT[type];
  if (!ext) return json({ error: "unsupported audio type" }, 415);
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_CLIP_BYTES) return json({ error: "clip too large" }, 413);
  const audio = await req.arrayBuffer();
  if (audio.byteLength > MAX_CLIP_BYTES) return json({ error: "clip too large" }, 413);
  if (audio.byteLength < 200) return json({ text: "", engine: "ilmu", seconds: 0 });

  const ip = ipCounts(ipOf(req));
  if (ip.clips >= PER_IP.clips) return unavailable("ip-cap");
  const t = await loadTotals(env);
  if (t.listenSec + RESERVE_SECONDS > GLOBAL.listenSec) return unavailable("daily-cap");
  if (Date.now() < mem.downUntil.listen) return unavailable("ilmu-down");

  ip.clips++;
  mem.delta.listenSec += RESERVE_SECONDS; // reserve the worst case, corrected below
  const fd = new FormData();
  fd.append("file", new File([audio], `clip.${ext}`, { type }));
  fd.append("model", "ilmu-asr-v4.2");
  fd.append("language", "ms");
  fd.append("response_format", "json");
  // Word rungs: the rung's whole word list as the prompt (helps sounded-out reading, LEARNING_SYSTEM 8.4).
  // Never only the card's own words: that would bias the model toward hearing the right answer.
  const rung = findRung(new URL(req.url).searchParams.get("rung") ?? "");
  if (rung && rung.mode === "listen" && rung.unit === "word") fd.append("prompt", rungWordList(rung));
  try {
    const r = await fetch(`${ILMU}/audio/transcriptions`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.ILMU_API_KEY}` },
      body: fd,
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) {
      mem.delta.listenSec -= RESERVE_SECONDS;
      if (r.status >= 500 || r.status === 402 || r.status === 429 || r.status === 401) markDown("listen", r.status);
      return unavailable(`ilmu-${r.status}`);
    }
    noteBalance(r);
    const body = (await r.json()) as { text?: string; usage?: { seconds?: number } };
    const secs = Math.max(1, Math.ceil(Number(body.usage?.seconds ?? RESERVE_SECONDS)));
    mem.delta.listenSec += secs - RESERVE_SECONDS;
    ctx.waitUntil(flush(env));
    return json({ text: String(body.text ?? ""), engine: "ilmu", seconds: secs });
  } catch {
    mem.delta.listenSec -= RESERVE_SECONDS;
    markDown("listen", 0);
    return unavailable("ilmu-timeout");
  }
}

async function say(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const speed = Number(url.searchParams.get("speed") ?? "0.8");
  if (!(ALLOWED_SPEEDS as readonly number[]).includes(speed)) return json({ error: "speed must be 0.8 or 1" }, 400);
  let text: string;
  const p = url.searchParams.get("p");
  const wordParam = url.searchParams.get("word");
  if (wordParam !== null) {
    // A story word or sentence (Cerita saya): only words from the app's own cards can be spoken.
    // Full stops and commas are kept so the voice pauses between sentences; every word must be a card word.
    const ws = splitWords(wordParam).map((w) => w.replace(/[^\p{L}.,-]/gu, "")).filter((w) => keyOf(w));
    if (!ws.length || ws.length > 24 || wordParam.length > 200) return json({ error: "bad word" }, 400);
    if (!ws.every((w) => storyWordList.has(keyOf(w)))) return json({ error: "only words from the app's cards" }, 403);
    text = ws.join(" ");
  } else if (p !== null) {
    // One of the fixed spoken prompts. Nothing else can be spoken through this route.
    if (!isPromptKey(p)) return json({ error: "unknown prompt" }, 404);
    text = PROMPTS[p];
  } else {
    const id = url.searchParams.get("item") ?? "";
    const found = findItem(id);
    if (!found) return json({ error: "unknown item" }, 404);
    const part = url.searchParams.get("part");
    const wRaw = url.searchParams.get("w");
    const w = wRaw === null || wRaw === "" ? undefined : Number(wRaw);
    if (w !== undefined && (!Number.isInteger(w) || w < 0 || w > 200)) return json({ error: "bad word index" }, 400);
    if (part !== null && part !== "key") return json({ error: "unknown part" }, 400);
    // part=key: only the key word of a letter or syllable ("ayam", never "a, ayam"; NEXT_BUILD D2).
    text = part === "key" ? keyWordOf(found.item) : sayText(found.item, w);
  }
  const key = `tts:${shortHash(`${text}|${speed}|${VOICE}`)}:${await sha(`${text}|${speed}|${VOICE}`)}`;

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheReq = new Request(`https://cache.baca-kuat/${key}`);
  const hit = await cache.match(cacheReq);
  if (hit) return hit;

  const headers = { "content-type": "audio/mpeg", "cache-control": "public, max-age=604800", "x-tts": "kv" };
  const stored = await env.BK.get(key, "arrayBuffer");
  if (stored) {
    const res = new Response(stored, { headers });
    ctx.waitUntil(cache.put(cacheReq, res.clone()));
    return res;
  }
  const t = await loadTotals(env);
  if (t.speakChars + text.length > GLOBAL.speakChars || Date.now() < mem.downUntil.speak) return unavailable("speak-cap");
  mem.delta.speakChars += text.length;
  const audio = await synthesize(env, text, speed, "ms");
  if (!audio) {
    mem.delta.speakChars -= text.length;
    return unavailable("ilmu-speak");
  }
  ctx.waitUntil(Promise.all([env.BK.put(key, audio), flush(env)]));
  const res = new Response(audio, { headers: { ...headers, "x-tts": "new" } });
  ctx.waitUntil(cache.put(cacheReq, res.clone()));
  return res;
}

async function sayLine(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { text?: string; lang?: string; sig?: string; nick?: string } | null;
  const signed = String(body?.text ?? "").trim();
  const lang = String(body?.lang ?? "ms");
  if (!signed || signed.length > MAX_LINE) return json({ error: "text too long" }, 400);
  if (!["ms", "en", "zh"].includes(lang)) return json({ error: "no ILMU voice for this language" }, 400);
  if (body?.sig !== (await hmac(env, `${lang}\n${signed}`))) return json({ error: "only lines made by this app can be spoken" }, 403);
  // The nickname is filled in here only for the voice; it never reaches the text model.
  const text = withName(signed, String(body?.nick ?? ""));
  const ip = ipCounts(ipOf(req));
  if (ip.sayLines >= PER_IP.sayLines) return unavailable("ip-cap");

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheReq = new Request(`https://cache.baca-kuat/line/${await sha(lang + text)}`);
  const hit = await cache.match(cacheReq);
  if (hit) return hit;

  const t = await loadTotals(env);
  if (t.speakChars + text.length > GLOBAL.speakChars || Date.now() < mem.downUntil.speak) return unavailable("speak-cap");
  ip.sayLines++;
  mem.delta.speakChars += text.length;
  const audio = await synthesize(env, text, 1, lang);
  if (!audio) {
    mem.delta.speakChars -= text.length;
    return unavailable("ilmu-speak");
  }
  ctx.waitUntil(flush(env));
  const res = new Response(audio, { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=86400" } });
  ctx.waitUntil(cache.put(cacheReq, res.clone()));
  return res;
}

// ---------- Cerita saya: a short story from words this child has read (NEXT_BUILD slice 5) ----------
// Takes item ids only, never free text. The model's answer is checked word by word (shared/story.ts); one retry,
// then a level-12 sentence holding one of the child's words, which is never called AI-written.
async function story(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? body!.ids.slice(0, 200) : [];
  const words = childWords(ids);
  if (words.length < STORY.minUsed) return json({ error: "too few words" }, 400);
  const fallback = (why: string) => json({ ...fallbackStory(words), ai: false, why });
  const ip = ipCounts(ipOf(req));
  const t = await loadTotals(env);
  if (ip.lines >= PER_IP.lines || t.lines >= GLOBAL.lines || Date.now() < mem.downUntil.text) return fallback("cap");
  ip.lines++;
  mem.delta.lines++;
  ctx.waitUntil(flush(env));
  // A different handful of the child's words each time, so the stories vary.
  const pick = [...words].sort(() => Math.random() - 0.5).slice(0, STORY.maxPrompt);
  let lastWhy = "";
  let refused: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`${ILMU}/chat/completions`, {
        method: "POST",
        headers: { authorization: `Bearer ${env.ILMU_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          model: "ilmu-mini-v3.3",
          messages: [
            { role: "system", content: storySystemPrompt() },
            { role: "user", content: storyUserPrompt(pick, refused) },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
          max_tokens: 300,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!r.ok) {
        markDown("text", r.status);
        return fallback(`ilmu-${r.status}`);
      }
      noteBalance(r);
      ctx.waitUntil(flush(env));
      const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const content = data.choices?.[0]?.message?.content ?? "";
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      } catch {
        lastWhy = "not json";
        continue;
      }
      const c = checkStory(parsed, pick);
      if (c.ok) return json({ sentences: c.sentences, used: c.used, ai: true });
      lastWhy = c.why;
      refused = c.refused;
    } catch {
      markDown("text", 0);
      return fallback("timeout");
    }
  }
  return fallback(`check: ${lastWhy}`);
}

async function line(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const input = sanitizeLineInput(await req.json().catch(() => null));
  if (!input) return json({ error: "bad input" }, 400);
  const template = templateLine(input);
  const reply = async (text: string, source: "ilmu" | "template") =>
    json({ line: text, source, lang: input.lang, sig: await hmac(env, `${input.lang}\n${text}`) });

  // Tamil: the ILMU text models list BM and English only, so the hand-written template is used.
  if (input.lang === "ta") return reply(template, "template");
  const ip = ipCounts(ipOf(req));
  const t = await loadTotals(env);
  if (ip.lines >= PER_IP.lines || t.lines >= GLOBAL.lines || Date.now() < mem.downUntil.text) return reply(template, "template");
  ip.lines++;
  mem.delta.lines++;
  ctx.waitUntil(flush(env));
  try {
    const r = await fetch(`${ILMU}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.ILMU_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "ilmu-mini-v3.3",
        messages: [
          { role: "system", content: systemPrompt(input.lang) },
          { role: "user", content: userPrompt(input, template) },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_tokens: 300,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!r.ok) {
      markDown("text", r.status);
      return reply(template, "template");
    }
    noteBalance(r);
    ctx.waitUntil(flush(env));
    const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content ?? "";
    let out: unknown = null;
    try {
      out = (JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, "")) as { line?: unknown }).line;
    } catch {
      out = null;
    }
    if (validateRewrite(out, input)) return reply(String(out).trim(), "ilmu");
    return reply(template, "template");
  } catch {
    markDown("text", 0);
    return reply(template, "template");
  }
}

// ---------- classes ----------

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

interface ChildRecord {
  nick: string;
  avatar: string;
  rung: string;
  minutes: number;
  sessions: number;
  mastered: number;
  confusions: Record<string, number>;
  lastDay: string;
  updated: number;
}

interface ClassRecord {
  code: string;
  name: string;
  created: number;
  tokenHash: string;
  children: Record<string, ChildRecord>;
}

function randomString(n: number, alphabet = CODE_ALPHABET): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

const cleanText = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, max);

async function createClass(req: Request, env: Env): Promise<Response> {
  const ip = ipCounts(ipOf(req));
  if (ip.classes >= PER_IP.classes) return json({ error: "too many classes today" }, 429);
  const body = (await req.json().catch(() => ({}))) as { name?: string };
  const name = cleanText(body.name, 40) || "Kelas saya";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code = randomString(6);
    if (!(await env.BK.get(`class:${code}`))) break;
  }
  const token = randomString(24, "abcdefghijkmnopqrstuvwxyz23456789");
  const rec: ClassRecord = { code, name, created: Date.now(), tokenHash: await sha(token), children: {} };
  await env.BK.put(`class:${code}`, JSON.stringify(rec));
  ip.classes++;
  return json({ code, token, name });
}

function teacherView(rec: ClassRecord) {
  return {
    code: rec.code,
    name: rec.name,
    demo: rec.code === "DEMO",
    children: Object.entries(rec.children).map(([id, c]) => ({ id, ...c })),
  };
}

async function readClass(req: Request, env: Env, code: string): Promise<Response> {
  if (code === "DEMO") return json(teacherView(demoClass() as ClassRecord));
  const rec = await env.BK.get<ClassRecord>(`class:${code}`, "json");
  if (!rec) return json({ error: "no such class" }, 404);
  const token = req.headers.get("x-teacher-token") ?? "";
  if (token && (await sha(token)) === rec.tokenHash) return json(teacherView(rec));
  return json({ code: rec.code, name: rec.name, children: Object.keys(rec.children).length });
}

async function upsertProgress(req: Request, env: Env, code: string): Promise<Response> {
  if (code === "DEMO") return json({ ok: true, demo: true });
  const ip = ipCounts(ipOf(req));
  if (ip.progress >= PER_IP.progress) return json({ error: "too many updates today" }, 429);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "bad input" }, 400);
  const childId = cleanText(body.childId, 24);
  if (!/^[a-z0-9]{6,24}$/.test(childId)) return json({ error: "bad child id" }, 400);
  const rec = await env.BK.get<ClassRecord>(`class:${code}`, "json");
  if (!rec) return json({ error: "no such class" }, 404);
  if (body.delete === true) {
    delete rec.children[childId];
  } else {
    const confusions: Record<string, number> = {};
    if (body.confusions && typeof body.confusions === "object") {
      for (const [k, v] of Object.entries(body.confusions as Record<string, unknown>).slice(0, 30)) {
        const n = Math.floor(Number(v));
        if (/^[a-z0-9-]{1,20}$/.test(k) && n > 0) confusions[k] = Math.min(n, 9999);
      }
    }
    const rungId = cleanText(body.rung, 20);
    rec.children[childId] = {
      nick: cleanText(body.nick, 12) || "Murid",
      avatar: cleanText(body.avatar, 12),
      rung: rungs.some((r) => r.id === rungId) ? rungId : rungs[0].id,
      minutes: Math.max(0, Math.min(100000, Math.floor(Number(body.minutes) || 0))),
      sessions: Math.max(0, Math.min(100000, Math.floor(Number(body.sessions) || 0))),
      mastered: Math.max(0, Math.min(100000, Math.floor(Number(body.mastered) || 0))),
      confusions,
      lastDay: cleanText(body.lastDay, 10),
      updated: Date.now(),
    };
    if (Object.keys(rec.children).length > 60) return json({ error: "class is full" }, 409);
  }
  ip.progress++;
  await env.BK.put(`class:${code}`, JSON.stringify(rec));
  return json({ ok: true, name: rec.name });
}

// ---------- entry ----------

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    if (!p.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      if (p === "/api/health" && req.method === "GET") return await health(env);
      if (p === "/api/listen" && req.method === "POST") return await listen(req, env, ctx);
      if (p === "/api/say" && req.method === "GET") return await say(req, env, ctx);
      if (p === "/api/say-line" && req.method === "POST") return await sayLine(req, env, ctx);
      if (p === "/api/line" && req.method === "POST") return await line(req, env, ctx);
      if (p === "/api/story" && req.method === "POST") return await story(req, env, ctx);
      if (p === "/api/class" && req.method === "POST") return await createClass(req, env);
      const m = /^\/api\/class\/([A-Za-z0-9]{4,8})(\/progress)?$/.exec(p);
      if (m) {
        const code = m[1].toUpperCase();
        if (!m[2] && req.method === "GET") return await readClass(req, env, code);
        if (m[2] && req.method === "POST") return await upsertProgress(req, env, code);
      }
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: "server error", detail: String(e).slice(0, 200) }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
