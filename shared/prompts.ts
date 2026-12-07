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
  repeat: { en: "Now say it back.", ms: "Sekarang sebut semula." },
  tap: { en: "Tap the one you heard.", ms: "Tekan yang kamu dengar." },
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
