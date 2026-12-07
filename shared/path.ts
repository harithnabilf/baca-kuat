// The child's home as a path (NEXT_BUILD slice 6): each level is a unit with one node per lesson, a lesson
// being one new card (RULES.newCardSize). Derived from what is saved (items seen per level); no new state.
import { rungs as allRungs, type Rung } from "./curriculum";
import { RULES, rungPassed, type Boxes } from "./scheduler";

export type NodeState = "done" | "current" | "open" | "locked";

export interface PathUnit {
  rung: Rung;
  index: number;
  passed: boolean;
  locked: boolean;
  nodes: NodeState[];
}

/** Lessons in a level: its items in new cards of the unit's size. */
export function lessonsIn(rung: Rung): number {
  const size = RULES.newCardSize[rung.unit] ?? 4;
  return Math.max(1, Math.ceil(rung.items.length / size));
}

/**
 * One unit per level. Levels above the child's current one are locked. A lesson is done when as many of the
 * level's items have been read as that lesson and the ones before it hold. On the current level the first lesson
 * not done is "current" ("Mula") and the ones after it are locked; on levels below, lessons not done are open.
 */
export function pathFor(boxes: Boxes, currentIdx: number, list: Rung[] = allRungs): PathUnit[] {
  return list.map((rung, index) => {
    const locked = index > currentIdx;
    const size = RULES.newCardSize[rung.unit] ?? 4;
    const n = lessonsIn(rung);
    const seen = rung.items.filter((it) => (boxes[it.id]?.seen ?? 0) > 0).length;
    const done = Math.min(n, Math.floor(seen / size) + (seen === rung.items.length && seen > 0 ? 1 : 0));
    const nodes: NodeState[] = Array.from({ length: n }, (_, k) => {
      if (locked) return "locked";
      if (k < done) return "done";
      if (index === currentIdx) return k === done ? "current" : "locked";
      return "open";
    });
    return { rung, index, passed: rungPassed(rung, boxes), locked, nodes };
  });
}
