// Boxes, review dates, rung progress, session plan and placement.
// Default rules: BUILD_SPEC 3.3. Overridden by spec/LEARNING_SYSTEM.md sections 3 and 5.
// Pure functions. Dates are local calendar days as "YYYY-MM-DD".
import { rungs, type Item, type Rung, type Unit } from "./curriculum";

export type Box = 0 | 1 | 2 | 3;

export interface ItemState {
  /** Derived from the gap (boxOf): used for passing a level and "perkataan yang saya boleh baca". */
  box: Box;
  /** Day the item is next due. */
  due: string;
  /** Times it has been read in a session. */
  seen: number;
  /** Day it was first read. */
  first?: string;
  /** Last day its gap grew (at most one step per item per day). */
  up?: string;
  /** Anki-style ease factor: 2.5 to start, never below 1.3. */
  ease?: number;
  /** Current gap in days between reviews; 0 until it is first read right. */
  ivl?: number;
  /** Times it was missed after it had been read right (Anki's "lapses"). */
  lapses?: number;
}

export type Boxes = Record<string, ItemState>;

/** How an item went: right first time, right after the second try, or still amber after two tries. */
export type Outcome = "first" | "retry" | "missed";

export const RULES = {
  maxTries: 2,
  reviewCardSize: 5,
  /** A review-only session ("Ulang kaji") takes every due item, card after card, up to this many. */
  reviewSessionMax: 15,
  newCardSize: { letter: 4, syllable: 4, word: 4, sentence: 3, passage: 1 } as Record<Unit, number>,
  /** A second new card only if the first went this well on the first try... */
  secondCardShare: 0.75,
  /** ...and fewer than this many minutes have passed. */
  secondCardBeforeMin: 5,
  stopNewAfterMin: 8,
  maxNewPerDay: 8,
  rereadMax: 3,
  /** Rungs with more items than this pass at `bigRungEnough` items in box 2+. */
  bigRung: 20,
  bigRungEnough: 16,
  placement: { start: "r4", up: ["r8", "r12", "r13"], down: ["r3", "r1"], items: 4, passShare: 0.75 },
};

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Spaced repetition in the style of Anki's SM-2 scheduler (owner's request, 8 Dec).
 * Each item has an ease (start 2.5). Outcomes map to Anki's answer buttons:
 * - "first" (read right first time) = Good: a new item graduates to 1 day; after that the gap is
 *   multiplied by the ease (1, then 3, then 8, then 20 days at the starting ease).
 * - "retry" (right only after help) = Hard: the gap grows by 1.2 and the ease drops by 0.15.
 * - "missed" (still amber after two tries) = Again: the ease drops by 0.20 and the item comes back tomorrow.
 *   Unlike Anki's default, the gap is kept (Anki's "new interval" lapse setting at 100%): with no parent
 *   checking, a listener mistake must never undo progress (LEARNING_SYSTEM 5).
 * At most one step of growth per item per day, so a level cannot be passed in one sitting.
 */
export const ANKI = { startEase: 2.5, minEase: 1.3, hardFactor: 1.2, hardEase: -0.15, againEase: -0.2, graduatingIvl: 1, maxIvl: 60 };

/** The box an interval falls in: 0 not read right yet, 1 a day, 2 a few days (read right on two days), 3 a week or more. */
export function boxOf(ivl: number): Box {
  return ivl <= 0 ? 0 : ivl < 3 ? 1 : ivl < 7 ? 2 : 3;
}

/** Progress saved before the Anki scheduler had boxes only: start from the gap that box stood for. */
const IVL_FROM_BOX: Record<Box, number> = { 0: 0, 1: 1, 2: 3, 3: 7 };

export function applyOutcome(prev: ItemState | undefined, outcome: Outcome, today: string): ItemState {
  const ease0 = prev?.ease ?? ANKI.startEase;
  const ivl0 = prev?.ivl ?? IVL_FROM_BOX[(prev?.box ?? 0) as Box];
  const grewToday = prev?.up === today;
  let ease = ease0;
  let ivl = ivl0;
  let up = prev?.up;
  let lapses = prev?.lapses ?? 0;
  if (outcome === "first") {
    if (!grewToday) {
      ivl = ivl0 <= 0 ? ANKI.graduatingIvl : Math.max(ivl0 + 1, Math.round(ivl0 * ease0));
      up = today;
    }
  } else if (outcome === "retry") {
    ease = Math.max(ANKI.minEase, ease0 + ANKI.hardEase);
    if (ivl0 > 0 && !grewToday) {
      const grown = Math.max(ivl0, Math.round(ivl0 * ANKI.hardFactor));
      if (grown > ivl0) up = today;
      ivl = grown;
    }
  } else {
    ease = Math.max(ANKI.minEase, ease0 + ANKI.againEase);
    if (ivl0 > 0) lapses++;
  }
  ivl = Math.min(ivl, ANKI.maxIvl);
  const due = addDays(today, outcome === "missed" || ivl <= 0 ? 1 : ivl);
  const s: ItemState = { box: boxOf(ivl), due, seen: (prev?.seen ?? 0) + 1, first: prev?.first ?? today, ease: Math.round(ease * 100) / 100, ivl };
  if (up) s.up = up;
  if (lapses) s.lapses = lapses;
  return s;
}

export function isDue(s: ItemState | undefined, today: string): boolean {
  return !!s && s.seen > 0 && s.due <= today;
}

export function strongCount(rung: Rung, boxes: Boxes): number {
  return rung.items.filter((it) => (boxes[it.id]?.box ?? 0) >= 2).length;
}

export function neededToPass(rung: Rung): number {
  const n = rung.items.length;
  const byMark = Math.ceil(rung.passMark * n - 1e-9);
  return n > RULES.bigRung ? Math.min(byMark, RULES.bigRungEnough) : byMark;
}

/** 0..1 toward passing this rung. */
export function rungProgress(rung: Rung, boxes: Boxes): number {
  const need = neededToPass(rung);
  return need ? Math.min(1, strongCount(rung, boxes) / need) : 0;
}

export function rungPassed(rung: Rung, boxes: Boxes): boolean {
  return rung.items.length > 0 && strongCount(rung, boxes) >= neededToPass(rung);
}

/** "Perkataan yang saya boleh baca": items in box 2 or 3. */
export function canReadCount(boxes: Boxes): number {
  return Object.values(boxes).filter((s) => s.box >= 2).length;
}

export function newToday(boxes: Boxes, today: string): number {
  return Object.values(boxes).filter((s) => s.first === today).length;
}

/**
 * New items the first new card of a session may take. A level the child tapped on the home always starts
 * (owner, 10 Dec: "unlock all the other levels also, don't lock anything"), even in a second session the same
 * day or past the daily limit. "Jom baca" without a level keeps the rules: a second session is review only.
 */
export function firstCardAllowance(o: { picked: boolean; secondToday: boolean; allowNew: number }): number {
  if (o.picked) return Infinity;
  return o.secondToday ? 0 : o.allowNew;
}

export interface Card {
  kind: "review" | "new" | "reread" | "placement";
  rungId: string;
  itemIds: string[];
  /** A "new" card that holds no unseen items (no new allowed today): shown to the child as review. */
  practiceOnly?: boolean;
}

/** Review card: up to 5 due items from this rung and below, all from one rung so the card has one mode. */
export function reviewCard(rungIdx: number, boxes: Boxes, today: string, list: Rung[] = rungs): Card | null {
  const byRung = new Map<string, Item[]>();
  for (const r of list.slice(0, Math.max(0, rungIdx) + 1)) {
    for (const it of r.items) {
      if (isDue(boxes[it.id], today)) byRung.set(r.id, [...(byRung.get(r.id) ?? []), it]);
    }
  }
  let best: [string, Item[]] | null = null;
  for (const e of byRung) if (!best || e[1].length > best[1].length) best = e;
  if (!best) return null;
  const r = list.find((x) => x.id === best![0])!;
  const size = Math.min(RULES.reviewCardSize, r.unit === "passage" ? 1 : r.unit === "sentence" ? 3 : RULES.reviewCardSize);
  const pick = [...best[1]].sort((a, b) => (boxes[a.id].due < boxes[b.id].due ? -1 : boxes[a.id].due > boxes[b.id].due ? 1 : boxes[a.id].box - boxes[b.id].box)).slice(0, size);
  return { kind: "review", rungId: r.id, itemIds: pick.map((p) => p.id) };
}

/** Items due for review today (seen before, due today or earlier). Shown on the child's home as "Ulang kaji: N". */
export function dueCount(boxes: Boxes, today: string): number {
  return Object.values(boxes).filter((s) => isDue(s, today)).length;
}

/**
 * The next card of a review-only session: due items from any level (the level with the most first), never one
 * already used in this session, and never past `RULES.reviewSessionMax` items in all. null when there is none.
 */
export function reviewSessionCard(boxes: Boxes, today: string, used: Set<string>, list: Rung[] = rungs): Card | null {
  const left = RULES.reviewSessionMax - used.size;
  if (left <= 0) return null;
  const open: Boxes = {};
  for (const [id, s] of Object.entries(boxes)) if (!used.has(id)) open[id] = s;
  const c = reviewCard(list.length - 1, open, today, list);
  if (!c) return null;
  return { ...c, itemIds: c.itemIds.slice(0, left) };
}

/** Next new card on a rung: unseen items first, then the weakest seen ones not already used today. */
export function newCard(rung: Rung, boxes: Boxes, today: string, exclude: Set<string>, maxNew: number): Card | null {
  const size = RULES.newCardSize[rung.unit] ?? 4;
  const unseen = rung.items.filter((it) => !exclude.has(it.id) && (!boxes[it.id] || boxes[it.id].seen === 0));
  const weak = rung.items
    .filter((it) => !exclude.has(it.id) && boxes[it.id] && boxes[it.id].seen > 0 && boxes[it.id].box < 3 && boxes[it.id].due <= addDays(today, 1))
    .sort((a, b) => boxes[a.id].box - boxes[b.id].box || (boxes[a.id].due < boxes[b.id].due ? -1 : 1));
  const take: Item[] = unseen.slice(0, Math.max(0, Math.min(size, maxNew)));
  for (const w of weak) if (take.length < size) take.push(w);
  if (take.length < size) {
    // Nothing new allowed or left, and nothing due: practise items already seen. Never unseen ones, so the
    // daily limit on new items and "second session is review only" hold.
    for (const it of rung.items) if (take.length < size && !exclude.has(it.id) && !take.includes(it) && (boxes[it.id]?.seen ?? 0) > 0) take.push(it);
  }
  if (!take.length) return null;
  const practiceOnly = !take.some((it) => unseen.includes(it));
  return { kind: "new", rungId: rung.id, itemIds: take.map((t) => t.id), ...(practiceOnly ? { practiceOnly } : {}) };
}

/** Read again: the 2-3 items that were amber today, once more. */
export function rereadCard(amber: { itemId: string; rungId: string }[]): Card | null {
  if (!amber.length) return null;
  const rungId = amber[amber.length - 1].rungId;
  const ids = [...new Set(amber.filter((a) => a.rungId === rungId).map((a) => a.itemId))];
  const r = rungs.find((x) => x.id === rungId);
  const max = r && (r.unit === "sentence" || r.unit === "passage") ? 1 : RULES.rereadMax;
  return ids.length ? { kind: "reread", rungId, itemIds: ids.slice(0, max) } : null;
}

// ---------- placement (LEARNING_SYSTEM 5) ----------
// Start at r4 with 4 items. All right: r8, then r12, then r13. Two or fewer right at r4: r3, then r1.
// Start the child on the last rung where they got at least 3 of 4.

export interface PlacementState {
  path: string[];
  dir: "start" | "up" | "down";
  pos: number;
  done: boolean;
  history: { rungId: string; right: number; total: number }[];
  result: string;
}

function placementPlan(list: Rung[]) {
  const ids = new Set(list.map((r) => r.id));
  const p = RULES.placement;
  if (ids.has(p.start)) return { start: p.start, up: p.up.filter((x) => ids.has(x)), down: p.down.filter((x) => ids.has(x)) };
  // Fallback if the rung ids ever change: middle rung, every other rung up, one down at a time.
  const mid = Math.floor((list.length - 1) / 2);
  return {
    start: list[mid].id,
    up: list.filter((_, i) => i > mid && (i - mid) % 2 === 0).map((r) => r.id),
    down: list.filter((_, i) => i < mid).reverse().map((r) => r.id),
  };
}

export function startPlacement(list: Rung[] = rungs): PlacementState {
  const plan = placementPlan(list);
  return { path: [plan.start], dir: "start", pos: 0, done: false, history: [], result: list[0].id };
}

export function placementRung(s: PlacementState): string {
  return s.path[s.pos];
}

export function placementItems(rungId: string, list: Rung[] = rungs): string[] {
  const r = list.find((x) => x.id === rungId);
  if (!r) return [];
  const n = r.unit === "passage" ? 1 : r.unit === "sentence" ? 2 : RULES.placement.items;
  // Spread the picks across the rung instead of the first few.
  const step = Math.max(1, Math.floor(r.items.length / n));
  const out: string[] = [];
  for (let i = 0; i < r.items.length && out.length < n; i += step) out.push(r.items[i].id);
  return out;
}

export function placementNext(s: PlacementState, right: number, total: number, list: Rung[] = rungs): PlacementState {
  const plan = placementPlan(list);
  const rungId = s.path[s.pos];
  const history = [...s.history, { rungId, right, total }];
  const ok = total > 0 && right / total >= RULES.placement.passShare;
  const all = total > 0 && right === total;
  const lastOk = [...history].reverse().find((h) => h.total > 0 && h.right / h.total >= RULES.placement.passShare);
  const settle = (result: string): PlacementState => ({ ...s, history, done: true, result });
  if (s.dir === "start" || s.dir === "up") {
    if (all) {
      const nextUp = s.dir === "start" ? plan.up[0] : plan.up[plan.up.indexOf(rungId) + 1];
      if (nextUp) return { ...s, history, path: [...s.path, nextUp], pos: s.pos + 1, dir: "up" };
      return settle(rungId);
    }
    if (ok) return settle(rungId);
    if (s.dir === "up") return settle(lastOk?.rungId ?? plan.start);
    // At the start rung with half or fewer right: go down.
    if (plan.down[0]) return { ...s, history, path: [...s.path, plan.down[0]], pos: s.pos + 1, dir: "down" };
    return settle(list[0].id);
  }
  // Going down: stop at the first rung with at least 3 of 4.
  if (ok) return settle(rungId);
  const nextDown = plan.down[plan.down.indexOf(rungId) + 1];
  if (nextDown) return { ...s, history, path: [...s.path, nextDown], pos: s.pos + 1, dir: "down" };
  return settle(list[0].id);
}
