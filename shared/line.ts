// The parent line (BUILD_SPEC 4.3). Built from data first; a model may only rephrase it.
import { findConfusion, findItem, loc, type Lang, type Unit } from "./curriculum";

export const LINE_LANGS: Lang[] = ["ms", "en", "zh", "ta"];

/** Structured session result. The server accepts only this shape: ids and numbers, no free text. */
export interface LineInput {
  lang: Lang;
  /** Items read in the session. */
  read: number;
  /** Of those, right on the first try. */
  firstTry: number;
  /** Most frequent confusion id among amber items, if any. */
  confusion: string | null;
  /** 3 to 5 item ids to practise tomorrow. */
  practice: string[];
  /** Main unit read, for wording. */
  unit: Unit;
  /** Streak in days. */
  streak: number;
}

/** The child's nickname never goes to the server's model: the line carries this token and the phone fills it in. */
export const NAME_TOKEN = "{nama}";

const UNIT_WORDS: Record<Lang, Record<Unit, string>> = {
  ms: { letter: "huruf", syllable: "suku kata", word: "perkataan", sentence: "ayat", passage: "petikan" },
  en: { letter: "letters", syllable: "syllables", word: "words", sentence: "sentences", passage: "passages" },
  zh: { letter: "个字母", syllable: "个音节", word: "个词语", sentence: "个句子", passage: "篇短文" },
  ta: { letter: "எழுத்துகள்", syllable: "அசைகள்", word: "சொற்கள்", sentence: "வாக்கியங்கள்", passage: "பத்திகள்" },
};

export function practiceTexts(ids: string[]): string[] {
  // A sentence is quoted without its full stop, so the note does not read '...di kedai.', ...'.
  return ids.map((id) => findItem(id)?.item.text?.replace(/[.!?]+$/u, "")).filter((t): t is string => !!t);
}

function quoteList(items: string[], lang: Lang): string {
  const q = items.map((t) => (lang === "zh" ? `“${t}”` : `"${t}"`));
  if (lang === "zh") return q.join("、");
  if (lang === "ta") return q.join(", ");
  if (q.length <= 1) return q.join("");
  const and = lang === "ms" ? "dan" : "and";
  return `${q.slice(0, -1).join(", ")} ${and} ${q[q.length - 1]}`;
}

/** Practice item ids must exist; keep 1-5 of them. Numbers are clamped. */
export function sanitizeLineInput(x: unknown): LineInput | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const lang = (["ms", "en", "zh", "ta"] as const).find((l) => l === o.lang) ?? "ms";
  const units: Unit[] = ["letter", "syllable", "word", "sentence", "passage"];
  const unit = units.find((u) => u === o.unit) ?? "word";
  const int = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const read = int(o.read, 500);
  const firstTry = Math.min(read, int(o.firstTry, 500));
  const confusion = typeof o.confusion === "string" && findConfusion(o.confusion) ? o.confusion : null;
  const practice = Array.isArray(o.practice)
    ? [...new Set(o.practice.filter((p): p is string => typeof p === "string" && !!findItem(p)))].slice(0, 5)
    : [];
  const streak = int(o.streak, 3650);
  return { lang, read, firstTry, confusion, practice, unit, streak };
}

export function templateLine(input: LineInput): string {
  const { lang, read, firstTry, unit, streak } = input;
  const unitWord = UNIT_WORDS[lang][unit];
  const conf = input.confusion ? findConfusion(input.confusion) : undefined;
  const label = conf ? loc(conf.label, lang === "en" ? "en" : "ms") : "";
  const tip = conf?.tip ? loc(conf.tip, lang === "ms" ? "ms" : "en") : "";
  const items = practiceTexts(input.practice);
  const list = quoteList(items, lang);
  const N = NAME_TOKEN;
  const parts: string[] = [];
  switch (lang) {
    case "en":
      parts.push(`${N} read ${read} ${unitWord} today and got ${firstTry} right on the first try.`);
      if (streak >= 2) parts.push(`That is ${streak} days in a row.`);
      if (label) parts.push(`Tomorrow's focus: ${label}.`);
      parts.push(items.length ? `Practise ${list}.` : "Tomorrow, read one more card together.");
      if (tip) parts.push(tip);
      break;
    case "zh":
      parts.push(`${N}今天读了${read}${unitWord}，其中${firstTry}个第一次就读对。`);
      if (streak >= 2) parts.push(`已经连续${streak}天了。`);
      if (label) parts.push(`明天的重点：${label}。`);
      parts.push(items.length ? `请练习：${list}。` : "明天再一起读一张卡吧。");
      if (tip) parts.push(`(Tip: ${tip})`);
      break;
    case "ta":
      parts.push(`${N} இன்று ${read} ${unitWord} வாசித்தார்; அவற்றில் ${firstTry} முதல் முயற்சியிலேயே சரி.`);
      if (streak >= 2) parts.push(`தொடர்ந்து ${streak} நாட்கள்.`);
      if (label) parts.push(`நாளைய கவனம்: ${label}.`);
      parts.push(items.length ? `இவற்றைப் பயிற்சி செய்யுங்கள்: ${list}.` : "நாளை இன்னும் ஒரு அட்டையை ஒன்றாக வாசியுங்கள்.");
      if (tip) parts.push(`(Tip: ${tip})`);
      break;
    default:
      parts.push(`${N} baca ${read} ${unitWord} hari ini dan ${firstTry} betul pada cubaan pertama.`);
      if (streak >= 2) parts.push(`Sudah ${streak} hari berturut-turut.`);
      if (label) parts.push(`Fokus esok: ${label}.`);
      parts.push(items.length ? `Latih ${list}.` : "Esok, baca satu kad lagi bersama-sama.");
      if (tip) parts.push(tip);
  }
  return parts.join(lang === "zh" ? "" : " ");
}

export const MAX_LINE = 450;

const BANNED = [
  "lemah", "bodoh", "malas", "lembap", "disleksia", "salah", "gagal", "teruk",
  "weak", "stupid", "lazy", "slow learner", "dyslexi", "fail", "bad", "poor",
  "笨", "差", "懒", "失败",
];

/** A model rewrite is used only if it keeps every practice item, stays short and avoids labels. */
export function validateRewrite(line: unknown, input: LineInput): line is string {
  if (typeof line !== "string") return false;
  const s = line.trim();
  if (s.length < 10 || s.length > MAX_LINE) return false;
  if (!s.includes(String(input.read)) || !s.includes(String(input.firstTry))) return false;
  const lower = s.toLowerCase();
  for (const t of practiceTexts(input.practice)) if (!lower.includes(t.toLowerCase())) return false;
  for (const b of BANNED) if (lower.includes(b)) return false;
  const sentences = s.split(/[.!?。！？]+/).filter((x) => x.trim().length > 2);
  if (sentences.length > 6) return false;
  return true;
}

export function systemPrompt(lang: Lang): string {
  const name = { ms: "Bahasa Melayu", en: "English", zh: "Simplified Chinese", ta: "Tamil" }[lang];
  return [
    "You rewrite one short note for a parent whose young child just practised reading Malay aloud.",
    `Write it in ${name}, warm, plain and calm, under 380 characters. No exclamation marks.`,
    "You may only rephrase and translate. Keep every number exactly. Keep the token {nama} exactly as written: it is replaced by the child's name later.",
    "Name every practice item exactly as given, in the same Malay spelling, inside quotes. Keep the meaning of the practice tip. Do not add advice, items or facts that are not in the note.",
    "Never label or diagnose the child. Never use words like lemah, weak, slow, lazy, salah, fail or dyslexia. Never compare with other children.",
    'Reply with JSON only: {"line": "..."}',
  ].join(" ");
}

export function userPrompt(input: LineInput, template: string): string {
  return JSON.stringify({ note: template, practice_items: practiceTexts(input.practice), language: input.lang });
}

/** Fill in the nickname on the phone. Letters, spaces and hyphens only. */
export function withName(line: string, nick: string): string {
  const clean = nick.replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 12) || "Anak anda";
  return line.split(NAME_TOKEN).join(clean);
}
