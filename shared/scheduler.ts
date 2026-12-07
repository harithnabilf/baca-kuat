// Boxes, review dates, rung progress, session plan and placement (BUILD_SPEC 3.3).
// Pure functions. Dates are local calendar days as "YYYY-MM-DD".
import { cardSizeFor, middleRungIndex, rungs, type Item, type Rung } from "./curriculum";

export type Box = 0 | 1 | 2 | 3;

export interface ItemState {
  box: Box;
  /** Day the item is next due. */
  due: string;
  /** Times it has been read in a session. */
  seen: number;
}

export type Boxes = Record<string, ItemState>;

/** How an item went in one session: right first time, right after a retry, or still amber after two retries. */
export type Outcome = "first" | "retry" | "missed";

export const RULES = {
  intervals: { 0: 1, 1: 1, 2: 3, 3: 7 } as Record<Box, number>,
  sessionMinutes: 5,
  stopNewAfterMinutes: 8,
  maxRetries: 2,
  reviewCardSize: 5,
  newCards: 2,
  rereadSize: 4,
  placement: { items: 4, maxSteps: 3, upOnAll: 2, downAtOrBelow: 0.5 },
};

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export function dayDiff(a: string, b: string): number {
  const pa = a.split("-").map(Number);
  const pb = b.split("-").map(Number);
  return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}

export function applyOutcome(prev: ItemState | undefined, outcome: Outcome, today: string): ItemState {
  const box = (prev?.box ?? 0) as Box;
  let next: Box = box;
  if (outcome === "first") next = Math.min(3, box + 1) as Box;
  else if (outcome === "missed") next = Math.max(0, box - 1) as Box;
  return { box: next, due: addDays(today, RULES.intervals[next]), seen: (prev?.seen ?? 0) + 1 };
}

export function isDue(s: ItemState | undefined, today: string): boolean {
  return !!s && s.seen > 0 && s.due <= today;
}

/** Share of a rung's items in box 2 or higher. */
export function rungProgress(rung: Rung, boxes: Boxes): number {
  if (!rung.items.length) return 0;
  const strong = rung.items.filter((it) => (boxes[it.id]?.box ?? 0) >= 2).length;
  return strong / rung.items.length;
}

export function rungPassed(rung: Rung, boxes: Boxes): boolean {
  return rungProgress(rung, boxes) >= rung.passMark;
}

/** The rung the child should be on: never below `current`, moved past rungs already passed. */
export function nextOpenRung(currentIdx: number, boxes: Boxes, list: Rung[] = rungs): number {
  let i = Math.max(0, Math.min(currentIdx, list.length - 1));
  while (i < list.length - 1 && rungPassed(list[i], boxes)) i++;
  return i;
}

export interface Card {
  kind: "review" | "new" | "reread" | "placement";
  rungId: string;
  itemIds: string[];
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * One review card (items that are due), then up to two cards from the current rung.
 * The re-read card is added by the session once it knows what was read.
 */
export function planSession(rungIdx: number, boxes: Boxes, today: string, list: Rung[] = rungs): Card[] {
  const cards: Card[] = [];
  const rung = list[Math.max(0, Math.min(rungIdx, list.length - 1))];
  if (!rung) return cards;

  // Review: due items from this rung and the ones below it, grouped by rung so a card has one mode.
  const dueByRung = new Map<string, Item[]>();
  for (const r of list.slice(0, list.indexOf(rung) + 1)) {
    for (const it of r.items) {
      if (isDue(boxes[it.id], today)) {
        const arr = dueByRung.get(r.id) ?? [];
        arr.push(it);
        dueByRung.set(r.id, arr);
      }
    }
  }
  let reviewRung: string | null = null;
  let reviewItems: Item[] = [];
  for (const [rid, items] of dueByRung) {
    if (items.length > reviewItems.length) {
      reviewRung = rid;
      reviewItems = items;
    }
  }
  const reviewed = new Set<string>();
  if (reviewRung) {
    const r = list.find((x) => x.id === reviewRung)!;
    const size = Math.min(RULES.reviewCardSize, cardSizeFor(r.unit) * (r.unit === "sentence" || r.unit === "passage" ? 2 : 1));
    const pick = [...reviewItems]
      .sort((a, b) => (boxes[a.id].due < boxes[b.id].due ? -1 : boxes[a.id].due > boxes[b.id].due ? 1 : boxes[a.id].box - boxes[b.id].box))
      .slice(0, size);
    pick.forEach((p) => reviewed.add(p.id));
    cards.push({ kind: "review", rungId: r.id, itemIds: pick.map((p) => p.id) });
  }

  // New work on the current rung: unseen items first, then the weakest seen ones.
  const unseen = rung.items.filter((it) => !boxes[it.id] || boxes[it.id].seen === 0);
  const weak = rung.items
    .filter((it) => boxes[it.id] && boxes[it.id].seen > 0 && boxes[it.id].box < 3 && !reviewed.has(it.id))
    .sort((a, b) => boxes[a.id].box - boxes[b.id].box);
  const pool = [...unseen, ...weak];
  const size = cardSizeFor(rung.unit);
  const groups = chunk(pool, size).filter((g) => g.length > 0);
  // Avoid a lonely last card of 1-2 short items: fold it into the previous one.
  if (groups.length >= 2 && size >= 4 && groups[groups.length - 1].length < 3) {
    const last = groups.pop()!;
    groups[groups.length - 1].push(...last);
  }
  for (const g of groups.slice(0, RULES.newCards)) cards.push({ kind: "new", rungId: rung.id, itemIds: g.map((x) => x.id) });

  // Everything mastered and nothing due: practise a mixed card from the rung anyway.
  if (cards.length === 0) {
    const all = [...rung.items].sort(() => 0.5 - pseudoRandom(today + rung.id));
    cards.push({ kind: "new", rungId: rung.id, itemIds: all.slice(0, size).map((x) => x.id) });
  }
  return cards;
}

function pseudoRandom(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** Re-read for fluency: a few items read today, amber ones first. */
export function rereadCard(read: { itemId: string; rungId: string; good: boolean }[]): Card | null {
  if (!read.length) return null;
  const rungId = read[read.length - 1].rungId;
  const same = read.filter((r) => r.rungId === rungId);
  const ordered = [...same.filter((r) => !r.good), ...same.filter((r) => r.good)];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const r of ordered) {
    if (!seen.has(r.itemId)) {
      seen.add(r.itemId);
      ids.push(r.itemId);
    }
  }
  const rung = rungs.find((r) => r.id === rungId);
  const size = rung && (rung.unit === "sentence" || rung.unit === "passage") ? 1 : RULES.rereadSize;
  return ids.length ? { kind: "reread", rungId, itemIds: ids.slice(0, size) } : null;
}

// ---------- Placement ----------

export interface PlacementState {
  rungIdx: number;
  step: number;
  done: boolean;
  history: { rungIdx: number; right: number; total: number }[];
}

export function startPlacement(list: Rung[] = rungs): PlacementState {
  return { rungIdx: list === rungs ? middleRungIndex() : Math.floor((list.length - 1) / 2), step: 0, done: false, history: [] };
}

export function placementItems(state: PlacementState, list: Rung[] = rungs): string[] {
  const rung = list[state.rungIdx];
  const n = rung.unit === "sentence" || rung.unit === "passage" ? 2 : RULES.placement.items;
  return rung.items.slice(0, n).map((i) => i.id);
}

/** All right: jump up two rungs. Half or fewer right: drop one. Otherwise stay. Stop after three steps. */
export function placementNext(state: PlacementState, right: number, total: number, list: Rung[] = rungs): PlacementState {
  const history = [...state.history, { rungIdx: state.rungIdx, right, total }];
  const step = state.step + 1;
  const last = list.length - 1;
  let next = state.rungIdx;
  if (total > 0 && right === total) next = Math.min(last, state.rungIdx + RULES.placement.upOnAll);
  else if (total === 0 || right / total <= RULES.placement.downAtOrBelow) next = Math.max(0, state.rungIdx - 1);
  const settled = next === state.rungIdx || step >= RULES.placement.maxSteps;
  // Never jump back to a rung already shown to be too hard.
  const tooHard = history.filter((h) => h.total > 0 && h.right / h.total <= RULES.placement.downAtOrBelow).map((h) => h.rungIdx);
  if (tooHard.length && next >= Math.min(...tooHard)) next = Math.max(0, Math.min(...tooHard) - 1);
  return { rungIdx: next, step, done: settled || history.some((h) => h.rungIdx === next), history };
}
