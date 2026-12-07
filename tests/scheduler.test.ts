import { describe, expect, it } from "vitest";
import { rungs, type Rung } from "../shared/curriculum";
import { type Boxes, addDays, applyOutcome, isDue, neededToPass, placementNext, placementRung, rungPassed, startPlacement, newCard, rereadCard } from "../shared/scheduler";

const D = "2026-12-08";

describe("boxes (Anki-style gaps)", () => {
  it("right first time: gaps of 1, 3, 8, then 20 days at the starting ease; boxes 1, 2, 3", () => {
    const a = applyOutcome(undefined, "first", D);
    expect([a.box, a.ivl, a.due]).toEqual([1, 1, addDays(D, 1)]);
    const b = applyOutcome(a, "first", addDays(D, 1));
    expect([b.box, b.ivl, b.due]).toEqual([2, 3, addDays(D, 4)]);
    const c = applyOutcome(b, "first", addDays(D, 4));
    expect([c.box, c.ivl, c.due]).toEqual([3, 8, addDays(D, 12)]);
    const d = applyOutcome(c, "first", addDays(D, 12));
    expect([d.box, d.ivl]).toEqual([3, 20]);
    expect(d.ease).toBe(2.5);
  });
  it("right only after help (Hard): gap grows by 1.2 and the ease drops", () => {
    const s = applyOutcome({ box: 3, due: D, seen: 4, ease: 2.5, ivl: 10 }, "retry", D);
    expect(s.ivl).toBe(12);
    expect(s.ease).toBe(2.35);
  });
  it("missed (Again): ease drops, never below 1.3, gap kept, back tomorrow, counted as a lapse", () => {
    const s = applyOutcome({ box: 2, due: D, seen: 3, ease: 2.5, ivl: 5 }, "missed", D);
    expect([s.ivl, s.box, s.due, s.ease, s.lapses]).toEqual([5, 2, addDays(D, 1), 2.3, 1]);
    let low = { box: 2 as const, due: D, seen: 3, ease: 1.35, ivl: 5 };
    expect(applyOutcome(low, "missed", D).ease).toBe(1.3);
    // A lower ease means slower growth afterwards.
    expect(applyOutcome(s, "first", addDays(D, 1)).ivl).toBe(12); // 5 x 2.3 = 11.5, rounded
  });
  it("progress saved before the Anki scheduler (boxes only) carries on", () => {
    const s = applyOutcome({ box: 2, due: D, seen: 2 }, "first", D);
    expect([s.ivl, s.box]).toEqual([8, 3]); // box 2 stood for a 3-day gap: 3 x 2.5 = 7.5, rounded
  });
  it("gaps are capped at 60 days", () => {
    expect(applyOutcome({ box: 3, due: D, seen: 9, ease: 2.5, ivl: 50 }, "first", D).ivl).toBe(60);
  });
  it("at most one box up per item per day", () => {
    const a = applyOutcome(undefined, "first", D);
    expect(applyOutcome(a, "first", D).box).toBe(1);
  });
  it("amber after two tries never moves down (8 Dec); right after help stays", () => {
    const a = { box: 2 as const, due: D, seen: 3 };
    expect(applyOutcome(a, "missed", D).box).toBe(2);
    expect(applyOutcome(a, "missed", D).due).toBe(addDays(D, 1));
    expect(applyOutcome(a, "retry", D).box).toBe(2);
    expect(applyOutcome({ box: 0, due: D, seen: 0 }, "missed", D).box).toBe(0);
  });
  it("due dates", () => {
    expect(isDue({ box: 1, due: D, seen: 1 }, D)).toBe(true);
    expect(isDue({ box: 1, due: addDays(D, 1), seen: 1 }, D)).toBe(false);
    expect(isDue(undefined, D)).toBe(false);
  });
});

describe("passing a rung", () => {
  const mk = (n: number): Rung => ({ id: "x", order: 1, name: { ms: "x" }, mode: "listen", unit: "word", passMark: 0.8, items: Array.from({ length: n }, (_, i) => ({ id: `x-${i}`, text: `w${i}` })) });
  it("80% of items in box 2+", () => {
    const r = mk(10);
    expect(neededToPass(r)).toBe(8);
    const boxes: Boxes = Object.fromEntries(r.items.slice(0, 7).map((it) => [it.id, { box: 2 as const, due: D, seen: 2 }]));
    expect(rungPassed(r, boxes)).toBe(false);
    boxes["x-7"] = { box: 3, due: D, seen: 3 };
    expect(rungPassed(r, boxes)).toBe(true);
  });
  it("rungs with more than 20 items pass at 16", () => {
    expect(neededToPass(mk(29))).toBe(16);
    expect(neededToPass(mk(20))).toBe(16);
  });
});

describe("cards", () => {
  it("new card takes 4 unseen word items and respects the daily new-item limit", () => {
    const r = rungs.find((x) => x.unit === "word")!;
    expect(newCard(r, {}, D, new Set(), 8)!.itemIds.length).toBe(4);
    const limited = newCard(r, {}, D, new Set(), 2)!;
    expect(limited.itemIds.length).toBe(2); // only 2 new allowed, and nothing seen to top up with
  });
  it("with no new items allowed (second session the same day) it never adds unseen items", () => {
    const r = rungs.find((x) => x.unit === "word")!;
    expect(newCard(r, {}, D, new Set(), 0)).toBeNull();
    const seen: Boxes = { [r.items[0].id]: { box: 3, due: addDays(D, 7), seen: 2 }, [r.items[1].id]: { box: 1, due: addDays(D, 1), seen: 1 } };
    const c = newCard(r, seen, D, new Set(), 0)!;
    expect(c.itemIds.every((id) => id in seen)).toBe(true);
  });
  it("read again takes up to 3 amber items from the last rung", () => {
    const c = rereadCard([{ itemId: "a", rungId: rungs[5].id }, { itemId: "b", rungId: rungs[5].id }, { itemId: "c", rungId: rungs[5].id }, { itemId: "d", rungId: rungs[5].id }]);
    expect(c!.itemIds.length).toBeLessThanOrEqual(3);
    expect(rereadCard([])).toBeNull();
  });
});

describe("placement (LEARNING_SYSTEM 5)", () => {
  const ids = rungs.map((r) => r.id);
  it("starts at r4 when it exists", () => {
    if (!ids.includes("r4")) return;
    expect(placementRung(startPlacement())).toBe("r4");
  });
  it("all right climbs r4 -> r8 -> r12 -> r13", () => {
    if (!["r4", "r8", "r12", "r13"].every((x) => ids.includes(x))) return;
    let s = startPlacement();
    s = placementNext(s, 4, 4);
    expect(placementRung(s)).toBe("r8");
    s = placementNext(s, 4, 4);
    expect(placementRung(s)).toBe("r12");
    s = placementNext(s, 2, 2);
    expect(placementRung(s)).toBe("r13");
    s = placementNext(s, 2, 2);
    expect(s.done).toBe(true);
    expect(s.result).toBe("r13");
  });
  it("3 of 4 at the start stays at r4", () => {
    const s = placementNext(startPlacement(), 3, 4);
    expect(s.done).toBe(true);
    expect(s.result).toBe(rungs.find((r) => r.id === "r4") ? "r4" : s.result);
  });
  it("struggling at r8 settles on r4, the last rung with 3 of 4", () => {
    if (!ids.includes("r8")) return;
    let s = placementNext(startPlacement(), 4, 4);
    s = placementNext(s, 1, 4);
    expect(s.done).toBe(true);
    expect(s.result).toBe("r4");
  });
  it("two or fewer at r4 goes down to r3 then r1", () => {
    if (!["r3", "r1"].every((x) => ids.includes(x))) return;
    let s = placementNext(startPlacement(), 2, 4);
    expect(placementRung(s)).toBe("r3");
    s = placementNext(s, 1, 4);
    expect(placementRung(s)).toBe("r1");
    s = placementNext(s, 0, 4);
    expect(s.done).toBe(true);
    expect(s.result).toBe(rungs[0].id);
  });
});
