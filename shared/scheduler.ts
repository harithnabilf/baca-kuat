// Boxes, review dates, rung progress, session plan and placement.
// Default rules: BUILD_SPEC 3.3. Overridden by spec/LEARNING_SYSTEM.md sections 3 and 5.
// Pure functions. Dates are local calendar days as "YYYY-MM-DD".
import { rungs, type Item, type Rung, type Unit } from "./curriculum";

export type Box = 0 | 1 | 2 | 3;

export interface ItemState {
  box: Box;
  /** Day the item is next due. */
  due: string;
  /** Times it has been read in a session. */
  seen: number;
  /** Day it was first read. */
  first?: string;
  /** Last day it moved up a box (at most one box up per item per day). */
  up?: string;
}

export type Boxes = Record<string, ItemState>;

/** How an item went: right first time, right after the second try, or still amber after two tries. */
export type Outcome = "first" | "retry" | "missed";

export const RULES = {
  intervals: { 0: 1, 1: 1, 2: 3, 3: 7 } as Record<Box, number>,
  maxTries: 2,
  reviewCardSize: 5,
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

export function applyOutcome(prev: ItemState | undefined, outcome: Outcome, today: string): ItemState {
  const box = (prev?.box ?? 0) as Box;
  let next: Box = box;
  let up = prev?.up;
  if (outcome === "first" && prev?.up !== today) {
    next = Math.min(3, box + 1) as Box;
    if (next !== box) up = today;
  }
  // Amber after two tries never moves an item down: with no parent checking, a listener mistake must not
  // undo progress (LEARNING_SYSTEM 5, changed 8 Dec). The item stays in its box and comes back tomorrow.
  const due = addDays(today, outcome === "missed" ? 1 : RULES.intervals[next]);
  const s: ItemState = { box: next, due, seen: (prev?.seen ?? 0) + 1, first: prev?.first ?? today };
  if (up) s.up = up;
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
