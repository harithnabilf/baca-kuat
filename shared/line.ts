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
}

const UNIT_WORDS: Record<Lang, Record<Unit, string>> = {
  ms: { letter: "huruf", syllable: "suku kata", word: "perkataan", sentence: "ayat", passage: "petikan" },
  en: { letter: "letters", syllable: "syllables", word: "words", sentence: "sentences", passage: "passages" },
  zh: { letter: "个字母", syllable: "个音节", word: "个词语", sentence: "个句子", passage: "篇短文" },
  ta: { letter: "எழுத்துகள்", syllable: "அசைகள்", word: "சொற்கள்", sentence: "வாக்கியங்கள்", passage: "பத்திகள்" },
};

export function practiceTexts(ids: string[]): string[] {
  return ids.map((id) => findItem(id)?.item.text).filter((t): t is string => !!t);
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
  return { lang, read, firstTry, confusion, practice, unit };
}

export function templateLine(input: LineInput): string {
  const { lang, read, firstTry, unit } = input;
  const unitWord = UNIT_WORDS[lang][unit];
  const conf = input.confusion ? findConfusion(input.confusion) : undefined;
  const label = conf ? loc(conf.label, lang === "en" ? "en" : "ms") : "";
  const items = practiceTexts(input.practice);
  const list = quoteList(items, lang);

  switch (lang) {
    case "en": {
      const a = `Well done for today's effort: ${read} ${unitWord} read, ${firstTry} right on the first try.`;
      const b = items.length
        ? label
          ? ` Tomorrow, focus on ${label} and practise ${list}.`
          : ` Tomorrow, practise ${list}.`
        : " Tomorrow, read one more card together.";
      return a + b;
    }
    case "zh": {
      const a = `今天很努力：读了${read}${unitWord}，其中${firstTry}个第一次就读对。`;
      const b = items.length ? (label ? `明天请重点练习 ${label}，读一读：${list}。` : `明天请练习：${list}。`) : "明天再一起读一张卡吧。";
      return a + b;
    }
    case "ta": {
      const a = `இன்று நல்ல முயற்சி: ${read} ${unitWord} வாசிக்கப்பட்டன, அவற்றில் ${firstTry} முதல் முயற்சியிலேயே சரி.`;
      const b = items.length
        ? label
          ? ` நாளை ${label} மீது கவனம் செலுத்தி இவற்றைப் பயிற்சி செய்யுங்கள்: ${list}.`
          : ` நாளை இவற்றைப் பயிற்சி செய்யுங்கள்: ${list}.`
        : " நாளை இன்னும் ஒரு அட்டையை ஒன்றாக வாசியுங்கள்.";
      return a + b;
    }
    default: {
      const a = `Syabas atas usaha hari ini: ${read} ${unitWord} dibaca, ${firstTry} betul pada cubaan pertama.`;
      const b = items.length
        ? label
          ? ` Esok, fokus pada ${label} dan latih ${list}.`
          : ` Esok, latih ${list}.`
        : " Esok, baca satu kad lagi bersama-sama.";
      return a + b;
    }
  }
}

const BANNED = [
  "lemah", "bodoh", "malas", "lembap", "disleksia", "salah", "gagal", "teruk",
  "weak", "stupid", "lazy", "slow learner", "dyslexi", "fail", "bad", "poor",
  "笨", "差", "懒", "失败",
];

/** A model rewrite is used only if it keeps every practice item, stays short and avoids labels. */
export function validateRewrite(line: unknown, input: LineInput): line is string {
  if (typeof line !== "string") return false;
  const s = line.trim();
  if (s.length < 10 || s.length > 300) return false;
  const lower = s.toLowerCase();
  for (const t of practiceTexts(input.practice)) if (!lower.includes(t.toLowerCase())) return false;
  for (const b of BANNED) if (lower.includes(b)) return false;
  const sentences = s.split(/[.!?。！？]+/).filter((x) => x.trim().length > 2);
  if (sentences.length > 3) return false;
  return true;
}

export function systemPrompt(lang: Lang): string {
  const name = { ms: "Bahasa Melayu", en: "English", zh: "Simplified Chinese", ta: "Tamil" }[lang];
  return [
    "You rewrite one short note for a parent whose young child just practised reading Malay aloud.",
    `Write it in ${name}. At most 2 sentences and under 240 characters. Warm, plain, calm. No exclamation marks.`,
    "Rules: praise effort, not ability. Never label or diagnose the child. Never use words like lemah, weak, slow, lazy, salah, fail, or dyslexia. Never compare with other children.",
    "Keep every number as given. Name every practice item exactly as given, in the same spelling, inside quotes. Do not add new practice items or advice that is not in the note.",
    'Reply with JSON only: {"line": "..."}',
  ].join("\n");
}

export function userPrompt(input: LineInput, template: string): string {
  return JSON.stringify({
    note: template,
    practice_items: practiceTexts(input.practice),
    language: input.lang,
  });
}
