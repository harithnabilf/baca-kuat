// Everything lives on this device in localStorage. No audio, no email, first names only.
import { useSyncExternalStore } from "react";
import { rungs, type Lang, type Unit } from "../shared/curriculum";
import type { Boxes } from "../shared/scheduler";
import { addDays } from "../shared/scheduler";

export interface SessionLog {
  day: string;
  minutes: number;
  read: number;
  firstTry: number;
  confusion: string | null;
  practice: string[];
  unit: Unit;
  rungId: string;
}

export interface Profile {
  id: string;
  nick: string;
  avatar: string;
  created: string;
  rungId: string;
  placed: boolean;
  boxes: Boxes;
  stars: number;
  stickers: { id: string; day: string }[];
  days: string[];
  sessions: SessionLog[];
  confusions: Record<string, number>;
  minutes: number;
  lastLine?: { text: string; lang: Lang; source: string; day: string; sig?: string };
  classCode?: string;
  /** Rungs where the parent marks instead of the AI (LEARNING_SYSTEM 8.8). */
  parentMarked?: Record<string, boolean>;
  /** Rung where the parent changed more than a third of the marks in the last session: mention the setting once in the parent area. */
  markHint?: string;
  className?: string;
}

export interface Settings {
  theme: "system" | "light" | "dark";
  ui: "ms" | "en";
  lineLang: Lang;
  learningMalay: boolean;
  /** Spoken prompts ("Bagus!", "Cuba lagi.") switched off in settings. */
  mutePrompts?: boolean;
}

export interface State {
  v: 1;
  profiles: Profile[];
  settings: Settings;
}

const KEY = "bk:v1";
const defaults: State = { v: 1, profiles: [], settings: { theme: "light", ui: "ms", lineLang: "ms", learningMalay: false } };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(defaults);
    const s = JSON.parse(raw) as State;
    // Light became the default on 8 Dec. A "system" saved before then was never chosen, so move it to light once.
    if (!localStorage.getItem("bk:theme2")) {
      localStorage.setItem("bk:theme2", "1");
      if (s.settings?.theme === "system") s.settings.theme = "light";
    }
    return { ...structuredClone(defaults), ...s, settings: { ...defaults.settings, ...s.settings } };
  } catch {
    return structuredClone(defaults);
  }
}

let state: State = load();
const listeners = new Set<() => void>();

export function getState(): State {
  return state;
}

export function setState(fn: (s: State) => State | void) {
  const draft = structuredClone(state);
  const out = fn(draft);
  state = out ?? draft;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((l) => l());
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => sel(state),
  );
}

export function updateProfile(id: string, fn: (p: Profile) => void) {
  setState((s) => {
    const p = s.profiles.find((x) => x.id === id);
    if (p) fn(p);
  });
}

export function wipeAll() {
  localStorage.removeItem(KEY);
  state = structuredClone(defaults);
  listeners.forEach((l) => l());
}

// ---------- ids and days ----------

export function newId(): string {
  const a = "abcdefghijkmnopqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => a[b % a.length]).join("");
}

/** Today as a local calendar day. `?today=YYYY-MM-DD` sets a test date (stored); `?today=clear` removes it. */
export function today(): string {
  const o = localStorage.getItem("bk:today");
  if (o && /^\d{4}-\d{2}-\d{2}$/.test(o)) return o;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function testDateActive(): string | null {
  const o = localStorage.getItem("bk:today");
  return o && /^\d{4}-\d{2}-\d{2}$/.test(o) ? o : null;
}

export function readUrlFlags() {
  const q = new URLSearchParams(location.search);
  const td = q.get("today");
  if (td === "clear") localStorage.removeItem("bk:today");
  else if (td && /^\d{4}-\d{2}-\d{2}$/.test(td)) localStorage.setItem("bk:today", td);
  const il = q.get("ilmu");
  if (il === "off") sessionStorage.setItem("bk:ilmu-off", "1");
  if (il === "on") sessionStorage.removeItem("bk:ilmu-off");
}

/** Monday of the week containing `day`. */
export function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun
  return addDays(day, -((dow + 6) % 7));
}

export function weekDays(day: string): string[] {
  const s = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(s, i));
}

/** Streak in days. A day counts when a session was finished. One missed day per week is forgiven. */
export function streak(days: string[], now: string): { count: number; restDays: string[] } {
  const set = new Set(days);
  let d = set.has(now) ? now : addDays(now, -1);
  let count = 0;
  const restDays: string[] = [];
  const restWeeks = new Set<string>();
  for (let guard = 0; guard < 1000; guard++) {
    if (set.has(d)) {
      count++;
      d = addDays(d, -1);
      continue;
    }
    const wk = weekStart(d);
    const before = addDays(d, -1);
    if (count > 0 && !restWeeks.has(wk) && set.has(before)) {
      restWeeks.add(wk);
      restDays.push(d);
      d = before;
      continue;
    }
    break;
  }
  return { count, restDays };
}

export function daysThisWeek(days: string[], now: string): number {
  const wk = new Set(weekDays(now));
  return new Set(days.filter((d) => wk.has(d))).size;
}

export function rungIdxOf(p: Profile): number {
  const i = rungs.findIndex((r) => r.id === p.rungId);
  return i < 0 ? 0 : i;
}

export const AVATARS: { id: string; emoji: string; ms: string; en: string }[] = [
  { id: "kucing", emoji: "🐱", ms: "Kucing", en: "Cat" },
  { id: "gajah", emoji: "🐘", ms: "Gajah", en: "Elephant" },
  { id: "penyu", emoji: "🐢", ms: "Penyu", en: "Turtle" },
  { id: "burung", emoji: "🐦", ms: "Burung", en: "Bird" },
  { id: "ikan", emoji: "🐟", ms: "Ikan", en: "Fish" },
  { id: "rusa", emoji: "🦌", ms: "Rusa", en: "Deer" },
  { id: "arnab", emoji: "🐰", ms: "Arnab", en: "Rabbit" },
  { id: "harimau", emoji: "🐯", ms: "Harimau", en: "Tiger" },
  { id: "kerbau", emoji: "🐃", ms: "Kerbau", en: "Buffalo" },
  { id: "monyet", emoji: "🐵", ms: "Monyet", en: "Monkey" },
  { id: "rama", emoji: "🦋", ms: "Rama-rama", en: "Butterfly" },
  { id: "katak", emoji: "🐸", ms: "Katak", en: "Frog" },
];

export function avatarEmoji(id: string): string {
  return AVATARS.find((a) => a.id === id)?.emoji ?? "🙂";
}

/** Malaysian sticker set: animals, fruit, kuih. One per finished session. */
export const STICKERS: { id: string; emoji: string; ms: string; en: string }[] = [
  { id: "durian", emoji: "🍈", ms: "Durian", en: "Durian" },
  { id: "rambutan", emoji: "🔴", ms: "Rambutan", en: "Rambutan" },
  { id: "pisang", emoji: "🍌", ms: "Pisang", en: "Banana" },
  { id: "manggis", emoji: "🟣", ms: "Manggis", en: "Mangosteen" },
  { id: "kelapa", emoji: "🥥", ms: "Kelapa", en: "Coconut" },
  { id: "nanas", emoji: "🍍", ms: "Nanas", en: "Pineapple" },
  { id: "tembikai", emoji: "🍉", ms: "Tembikai", en: "Watermelon" },
  { id: "harimau", emoji: "🐅", ms: "Harimau Malaya", en: "Malayan tiger" },
  { id: "orangutan", emoji: "🦧", ms: "Orang utan", en: "Orangutan" },
  { id: "kancil", emoji: "🦌", ms: "Sang kancil", en: "Mousedeer" },
  { id: "penyu", emoji: "🐢", ms: "Penyu", en: "Sea turtle" },
  { id: "enggang", emoji: "🐦", ms: "Burung enggang", en: "Hornbill" },
  { id: "tapir", emoji: "🐗", ms: "Tapir", en: "Tapir" },
  { id: "gajah", emoji: "🐘", ms: "Gajah", en: "Elephant" },
  { id: "onde", emoji: "🟢", ms: "Onde-onde", en: "Onde-onde" },
  { id: "kuih-lapis", emoji: "🍰", ms: "Kuih lapis", en: "Layer cake" },
  { id: "seri-muka", emoji: "🟩", ms: "Seri muka", en: "Seri muka" },
  { id: "ketupat", emoji: "🍙", ms: "Ketupat", en: "Ketupat" },
  { id: "teh-tarik", emoji: "🧋", ms: "Teh tarik", en: "Pulled tea" },
  { id: "roti-canai", emoji: "🫓", ms: "Roti canai", en: "Roti canai" },
  { id: "wau", emoji: "🪁", ms: "Wau", en: "Kite" },
  { id: "gasing", emoji: "🪀", ms: "Gasing", en: "Top" },
  { id: "bunga-raya", emoji: "🌺", ms: "Bunga raya", en: "Hibiscus" },
  { id: "kampung", emoji: "🏡", ms: "Rumah kampung", en: "Village house" },
];

export function stickerById(id: string) {
  return STICKERS.find((s) => s.id === id);
}

/** Made-up example rewards, each marked "Contoh". No real business names. */
export const VOUCHERS: { emoji: string; ms: string; en: string }[] = [
  { emoji: "📚", ms: "Kedai buku kejiranan: diskaun RM5 untuk satu buku cerita", en: "Neighbourhood bookshop: RM5 off one storybook" },
  { emoji: "🍦", ms: "Gerai aiskrim: satu aiskrim percuma untuk keluarga", en: "Ice cream stall: one free ice cream for the family" },
  { emoji: "🏊", ms: "Kolam renang komuniti: tiket keluarga separuh harga", en: "Community pool: family ticket at half price" },
  { emoji: "✏️", ms: "Kedai alat tulis: set pensel warna percuma", en: "Stationery shop: free set of colour pencils" },
  { emoji: "🥞", ms: "Kedai roti: dua kuih percuma pada hujung minggu", en: "Bakery: two free kuih at the weekend" },
];

export function weekNumber(day: string): number {
  const s = weekStart(day);
  const [y, m, d] = s.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / (7 * 86400000));
}
