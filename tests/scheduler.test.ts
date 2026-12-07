import { describe, expect, it } from "vitest";
import { rungs, type Rung } from "../shared/curriculum";
import { type Boxes, addDays, applyOutcome, isDue, neededToPass, placementNext, placementRung, rungPassed, startPlacement, newCard, rereadCard } from "../shared/scheduler";

const D = "2026-12-08";

describe("boxes", () => {
  it("right first time moves up one box, back after 1/3/7 days", () => {
    const a = applyOutcome(undefined, "first", D);
    expect(a.box).toBe(1);
    expect(a.due).toBe(addDays(D, 1));
    const b = applyOutcome(a, "first", addDays(D, 1));
    expect(b.box).toBe(2);
    expect(b.due).toBe(addDays(D, 4));
    const c = applyOutcome(b, "first", addDays(D, 4));
    expect(c.box).toBe(3);
    expect(c.due).toBe(addDays(D, 11));
    expect(applyOutcome(c, "first", addDays(D, 11)).box).toBe(3);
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
