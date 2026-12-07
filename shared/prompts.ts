// Fixed spoken prompts, so a child who cannot read the buttons yet can run a session alone
// (LEARNING_SYSTEM 2a). English is the source; the Malay comes from ILMU (shared/ms-ui.json, made by
// scripts/translate-ui.mjs), with the draft below as the fallback. Spoken by the ILMU voice once and cached;
// the Worker only accepts these keys, so nothing else can be spoken through the route.
import ILMU_MS from "./ms-ui.json";

const SOURCES = {
  read: { en: "Tap and read.", ms: "Tekan dan baca." },
  good: { en: "Well done!", ms: "Bagus!" },
  again: { en: "Try again.", ms: "Cuba lagi." },
  listen: { en: "Listen first.", ms: "Dengar dulu." },
  start: { en: "What letter does it start with?", ms: "Ia bermula dengan huruf apa?" },
  startSyl: { en: "What syllable does it start with?", ms: "Ia bermula dengan suku kata apa?" },
  which: { en: "Which picture starts with this letter?", ms: "Gambar mana yang bermula dengan huruf ini?" },
  whichSyl: { en: "Which picture starts with this syllable?", ms: "Gambar mana yang bermula dengan suku kata ini?" },
  say: { en: "Say the word.", ms: "Sebut perkataan ini." },
  picture: { en: "Tap the word for this picture.", ms: "Tekan perkataan untuk gambar ini." },
  hearWord: { en: "Tap the word you hear.", ms: "Tekan perkataan yang kamu dengar." },
  build: { en: "Put the syllables in order.", ms: "Susun suku kata mengikut urutan." },
  enough: { en: "That is enough for today. See you tomorrow.", ms: "Cukup untuk hari ini. Jumpa esok." },
} as const;

export type PromptKey = keyof typeof SOURCES;

const MS = ILMU_MS as Record<string, string>;

export const PROMPTS = Object.fromEntries(
  (Object.keys(SOURCES) as PromptKey[]).map((k) => [k, MS[SOURCES[k].en] ?? SOURCES[k].ms]),
) as Record<PromptKey, string>;

export function isPromptKey(k: string): k is PromptKey {
  return Object.prototype.hasOwnProperty.call(SOURCES, k);
}
