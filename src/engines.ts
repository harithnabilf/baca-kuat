// Speech in and out. ILMU first, then the browser's own speech, then the parent's taps.
import { findItem, sayText, shortHash, type Item } from "../shared/curriculum";
import { keyWordOf } from "../shared/choices";
import { PROMPTS, type PromptKey } from "../shared/prompts";

export interface Health {
  ok: boolean;
  engines: { listen: boolean; speak: boolean; text: boolean };
  left?: { listenSeconds: number; speechChars: number; parentLines: number };
  /** The ILMU account's pay-as-you-go balance in MYR, as ILMU last reported it to the Worker. */
  balance?: { myr: number; at: string } | null;
}

export type ListenEngine = "ilmu" | "browser" | "none";

let health: Health | null = null;
let healthAt = 0;
const sessionDown = { listen: false, speak: false };

export function ilmuForcedOff(): boolean {
  return sessionStorage.getItem("bk:ilmu-off") === "1";
}

export async function getHealth(force = false): Promise<Health> {
  if (!force && health && Date.now() - healthAt < 60_000) return health;
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    health = (await r.json()) as Health;
  } catch {
    health = { ok: false, engines: { listen: false, speak: false, text: false } };
  }
  healthAt = Date.now();
  return health;
}

type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function SpeechRec(): (new () => SR) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function browserCanListen(): boolean {
  return !!SpeechRec();
}

export function canRecord(): boolean {
  return typeof window.MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export async function pickListenEngine(): Promise<ListenEngine> {
  if (!ilmuForcedOff() && !sessionDown.listen && canRecord()) {
    const h = await getHealth();
    if (h.engines.listen) return "ilmu";
  }
  if (browserCanListen()) return "browser";
  return "none";
}

export function markListenDown() {
  sessionDown.listen = true;
}

export function speakEngine(): "ilmu" | "browser" {
  if (ilmuForcedOff() || sessionDown.speak) return "browser";
  if (health && !health.engines.speak) return "browser";
  return "ilmu";
}

// ---------- audio out ----------

let audioEl: HTMLAudioElement | null = null;
let unlocked = false;
function silentWav(): string {
  // 0.1 s of silence, 8 kHz mono 8-bit
  const n = 800;
  const buf = new Uint8Array(44 + n);
  const dv = new DataView(buf.buffer);
  const w = (o: number, str: string) => [...str].forEach((c, i) => (buf[o + i] = c.charCodeAt(0)));
  w(0, "RIFF"); dv.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  w(36, "data"); dv.setUint32(40, n, true); buf.fill(128, 44);
  let bin = ""; buf.forEach((b) => (bin += String.fromCharCode(b)));
  return "data:audio/wav;base64," + btoa(bin);
}
const SILENT = silentWav();

function el(): HTMLAudioElement {
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = "auto";
  }
  return audioEl;
}

/** Call from a tap. iOS only lets audio play after a user gesture has started an element. */
export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  const a = el();
  a.src = SILENT;
  a.play().catch(() => {});
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

export function stopAudio() {
  const a = el();
  a.pause();
  settleCurrent?.();
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

/** Settles the clip that is playing now, if any, so an interrupted clip never leaves a caller waiting. */
let settleCurrent: (() => void) | null = null;

function playUrl(url: string, onProgress?: (frac: number) => void): Promise<void> {
  settleCurrent?.();
  return new Promise((resolve, reject) => {
    const a = el();
    a.pause();
    a.src = url;
    a.playbackRate = 1;
    const tick = () => {
      if (onProgress && a.duration > 0) onProgress(Math.min(1, a.currentTime / a.duration));
    };
    const cleanup = () => {
      a.removeEventListener("timeupdate", tick);
      a.removeEventListener("ended", done);
      a.removeEventListener("error", fail);
      clearInterval(iv);
      clearTimeout(guard);
      if (settleCurrent === done) settleCurrent = null;
    };
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      cleanup();
      onProgress?.(1);
      resolve();
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("audio failed"));
    };
    settleCurrent = done;
    // Never wait for ever: a clip that stalls counts as finished after its length plus a margin (15 s if unknown).
    const guard = setTimeout(done, 15_000);
    a.addEventListener("loadedmetadata", () => {
      if (a.duration > 0 && isFinite(a.duration)) {
        clearTimeout(guard);
        setTimeout(done, a.duration * 1000 + 2500);
      }
    }, { once: true });
    const iv = setInterval(tick, 60);
    a.addEventListener("timeupdate", tick);
    a.addEventListener("ended", done);
    a.addEventListener("error", fail);
    a.play().catch(fail);
  });
}

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const base = lang.slice(0, 2);
  const prefs = base === "ms" ? ["ms", "id"] : [base];
  for (const p of prefs) {
    const v = voices.find((x) => x.lang.toLowerCase().startsWith(p));
    if (v) return v;
  }
  return null;
}

export function browserCanSpeak(lang = "ms"): boolean {
  if (!("speechSynthesis" in window)) return false;
  if (lang === "ms") return true; // falls back to the default voice if no Malay voice
  return !!pickVoice(lang);
}

export function speakBrowser(text: string, lang: string, rate: number, onProgress?: (frac: number) => void): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const tag = { ms: "ms-MY", en: "en-GB", zh: "zh-CN", ta: "ta-IN" }[lang] ?? lang;
    u.lang = tag;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = rate;
    const est = Math.max(600, text.length * 110 / rate);
    const t0 = performance.now();
    const iv = setInterval(() => onProgress?.(Math.min(0.99, (performance.now() - t0) / est)), 60);
    const end = () => {
      clearInterval(iv);
      onProgress?.(1);
      resolve();
    };
    u.onend = end;
    u.onerror = end;
    setTimeout(end, est + 4000);
    synth.speak(u);
  });
}

/** What the voice says for an item: the whole `say` text, one word of it, or (key) only the key word. */
function spokenText(item: Item, w?: number, key?: boolean): string {
  return key ? keyWordOf(item) : sayText(item, w);
}

export function sayUrl(itemId: string, w?: number, speed = 0.8, key = false): string {
  const found = findItem(itemId);
  const text = found ? spokenText(found.item, w, key) : "";
  // A "Cerita saya" story is not a card: its words are spoken by text, and the Worker speaks card words only.
  if (itemId.startsWith("story-")) return `/api/say?${new URLSearchParams({ word: text, speed: String(speed), v: shortHash(text) })}`;
  const q = new URLSearchParams({ item: itemId, speed: String(speed), v: shortHash(text) });
  if (key) q.set("part", "key");
  else if (w !== undefined) q.set("w", String(w));
  return `/api/say?${q}`;
}

export type VoiceUsed = "ilmu" | "browser";

/**
 * Speak one curriculum item (or one word of it) slowly. Falls back to the browser voice.
 * `key`: only the key word of a letter or syllable item ("ayam", not "a, ayam").
 */
export async function sayItem(itemId: string, opts: { w?: number; speed?: number; key?: boolean; onProgress?: (f: number) => void } = {}): Promise<VoiceUsed> {
  const speed = opts.speed ?? 0.8;
  const found = findItem(itemId);
  if (!found) return "browser";
  if (speakEngine() === "ilmu") {
    try {
      await playUrl(sayUrl(itemId, opts.w, speed, opts.key), opts.onProgress);
      return "ilmu";
    } catch {
      sessionDown.speak = true;
    }
  }
  await speakBrowser(spokenText(found.item, opts.w, opts.key), "ms", speed === 1 ? 0.95 : 0.75, opts.onProgress);
  return "browser";
}

let promptsMuted = false;
export function setPromptsMuted(m: boolean) {
  promptsMuted = m;
}

/** Speak one of the fixed prompts ("Bagus!", "Cuba lagi."...). Silent when muted in settings. Never throws. */
export async function sayPrompt(key: PromptKey): Promise<void> {
  if (promptsMuted) return;
  const text = PROMPTS[key];
  if (speakEngine() === "ilmu") {
    try {
      await playUrl(`/api/say?${new URLSearchParams({ p: key, speed: "1", v: shortHash(text) })}`);
      return;
    } catch {
      sessionDown.speak = true;
    }
  }
  try {
    await speakBrowser(text, "ms", 0.95);
  } catch {
    /* no voice at all: the words are on screen too */
  }
}

export async function playBlob(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  try {
    await playUrl(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- audio in ----------

let stream: MediaStream | null = null;

export async function getMic(): Promise<MediaStream> {
  if (stream && stream.getTracks().some((t) => t.readyState === "live")) return stream;
  stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  return stream;
}

export function releaseMic() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}

function pickMime(): string {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const o of options) if (MediaRecorder.isTypeSupported?.(o)) return o;
  return "";
}

export const MAX_CLIP_MS = 20_000;

export const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Records one clip. Stops by itself after the child stops talking (about a second of quiet),
 * after maxMs, or when stop() is called. Nothing is kept after the clip is sent.
 */
export class Recorder {
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private resolve: ((b: Blob) => void) | null = null;
  private ctx: AudioContext | null = null;
  private raf: ReturnType<typeof setInterval> | null = null;
  heardSpeech = false;

  async start(opts: { maxMs: number; silenceMs: number; onAutoStop: () => void; onLevel?: (v: number) => void }): Promise<void> {
    const s = await getMic();
    const mime = pickMime();
    this.chunks = [];
    this.heardSpeech = false;
    this.rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
    this.rec.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.rec.onstop = () => {
      const type = (this.rec?.mimeType || mime || "audio/webm").split(";")[0];
      this.resolve?.(new Blob(this.chunks, { type }));
      this.resolve = null;
    };
    this.rec.start(250);
    this.timer = setTimeout(() => opts.onAutoStop(), Math.min(opts.maxMs, MAX_CLIP_MS));
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const src = this.ctx.createMediaStreamSource(s);
      const an = this.ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      const t0 = performance.now();
      let floor = 0.01;
      let lastLoud = 0;
      this.raf = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        if (now - t0 < 300) floor = Math.max(floor, rms);
        opts.onLevel?.(Math.min(1, rms * 8));
        const loud = rms > Math.max(0.02, floor * 2.5);
        if (loud) {
          lastLoud = now;
          if (now - t0 > 150) this.heardSpeech = true;
        }
        if (this.heardSpeech && now - lastLoud > opts.silenceMs) opts.onAutoStop();
        else if (!this.heardSpeech && now - t0 > 7000) opts.onAutoStop();
      }, 50);
    } catch {
      /* no level meter: the time limit and the stop button still work */
    }
  }

  private teardown() {
    if (this.timer) clearTimeout(this.timer);
    if (this.raf) clearInterval(this.raf);
    this.timer = null;
    this.raf = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    // iOS routes playback to the earpiece while the mic is open, so let go of it after each clip.
    if (isIOS) releaseMic();
  }

  stop(): Promise<Blob> {
    return new Promise((res) => {
      if (!this.rec || this.rec.state === "inactive") {
        this.teardown();
        return res(new Blob(this.chunks));
      }
      this.resolve = (b) => {
        this.teardown();
        res(b);
      };
      this.rec.stop();
    });
  }

  cancel() {
    this.resolve = null;
    try {
      if (this.rec && this.rec.state !== "inactive") this.rec.stop();
    } catch {
      /* ignore */
    }
    this.teardown();
  }
}

export class ListenError extends Error {
  constructor(public kind: "unavailable" | "network" | "bad") {
    super(kind);
  }
}

/** Send one clip to ILMU through the Worker. The clip is not stored anywhere. */
export async function transcribe(blob: Blob, rungId: string): Promise<string> {
  const type = (blob.type || "audio/webm").split(";")[0];
  let r: Response;
  try {
    r = await fetch(`/api/listen?rung=${encodeURIComponent(rungId)}`, { method: "POST", headers: { "content-type": type }, body: blob });
  } catch {
    throw new ListenError("network");
  }
  if (r.status === 503 || r.status === 429) throw new ListenError("unavailable");
  if (!r.ok) throw new ListenError("bad");
  const j = (await r.json()) as { text?: string };
  return j.text ?? "";
}

/** Browser speech recognition, ms-MY. Resolves with the transcript when stopped. */
export class BrowserListener {
  private sr: SR | null = null;
  private parts: string[] = [];
  private finished: Promise<string> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Set when the browser refused or could not listen at all (not just "heard nothing"). */
  failure: "mic" | "unavailable" | null = null;

  start(onAutoStop?: () => void, maxMs = MAX_CLIP_MS, continuous = true): void {
    const C = SpeechRec();
    if (!C) throw new ListenError("unavailable");
    const sr = new C();
    this.sr = sr;
    sr.lang = "ms-MY";
    sr.continuous = continuous;
    sr.interimResults = false;
    sr.maxAlternatives = 1;
    this.parts = [];
    this.finished = new Promise((resolve) => {
      sr.onresult = (e) => {
        const out: string[] = [];
        for (let i = 0; i < e.results.length; i++) out.push(e.results[i][0].transcript);
        this.parts = out;
      };
      sr.onerror = (e) => {
        const code = e.error ?? "";
        if (code === "not-allowed" || code === "audio-capture") this.failure = "mic";
        else if (code === "network" || code === "service-not-allowed" || code === "language-not-supported" || code === "bad-grammar") this.failure = "unavailable";
        resolve(this.parts.join(" "));
      };
      sr.onend = () => resolve(this.parts.join(" "));
    });
    sr.start();
    this.timer = setTimeout(() => onAutoStop?.(), Math.min(maxMs, MAX_CLIP_MS));
  }

  /** Resolves when the browser decides the child has finished speaking. */
  ended(): Promise<string> {
    return this.finished ?? Promise.resolve("");
  }

  async stop(): Promise<string> {
    if (this.timer) clearTimeout(this.timer);
    try {
      this.sr?.stop();
    } catch {
      /* ignore */
    }
    const t = await Promise.race([this.finished ?? Promise.resolve(""), new Promise<string>((r) => setTimeout(() => r(this.parts.join(" ")), 4000))]);
    return t;
  }

  cancel() {
    if (this.timer) clearTimeout(this.timer);
    try {
      this.sr?.abort();
    } catch {
      /* ignore */
    }
  }
}
