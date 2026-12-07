// Fixed spoken prompts, so a child who cannot read the buttons yet can run a session alone
// (LEARNING_SYSTEM 2a). Spoken by the ILMU voice once and cached; the Worker only accepts these keys.
export const PROMPTS = {
  read: "Tekan dan baca.",
  good: "Bagus!",
  again: "Cuba lagi.",
  listen: "Dengar dulu.",
  repeat: "Sekarang kamu sebut.",
  tap: "Tekan yang kamu dengar.",
  enough: "Cukup untuk hari ini. Jumpa esok.",
} as const;

export type PromptKey = keyof typeof PROMPTS;

export function isPromptKey(k: string): k is PromptKey {
  return Object.prototype.hasOwnProperty.call(PROMPTS, k);
}
