import { describe, expect, it } from "vitest";
import { rungs } from "../shared/curriculum";
import { lessonsIn, pathFor } from "../shared/path";
import type { Boxes } from "../shared/scheduler";

const seen = (ids: string[]): Boxes => Object.fromEntries(ids.map((id) => [id, { box: 1 as const, due: "2026-12-09", seen: 1 }]));

describe("the home path (slice 6)", () => {
  it("one unit per level and one node per lesson (a new card)", () => {
    const p = pathFor({}, 0);
    expect(p).toHaveLength(rungs.length);
    expect(p[0].nodes).toHaveLength(lessonsIn(rungs[0]));
    expect(lessonsIn(rungs.find((r) => r.id === "r4")!)).toBe(7); // 28 words, 4 a card
  });
  it("a new child: the first lesson of the first level is current, and every other lesson and level is open (10 Dec)", () => {
    const p = pathFor({}, 0);
    expect(p[0].nodes[0]).toBe("current");
    expect(p[0].nodes.slice(1).every((n) => n === "open")).toBe(true);
    expect(p.slice(1).every((u) => u.nodes.every((n) => n === "open"))).toBe(true);
  });
  it("lessons are done as their items are read, and the next one becomes current", () => {
    const r4 = rungs.find((r) => r.id === "r4")!;
    const idx = rungs.indexOf(r4);
    const p = pathFor(seen(r4.items.slice(0, 9).map((i) => i.id)), idx);
    expect(p[idx].nodes.slice(0, 4)).toEqual(["done", "done", "current", "open"]);
    expect(p[0].nodes.every((n) => n === "open")).toBe(true); // a level below, not read yet: open to practise
    expect(p[idx + 1].nodes.every((n) => n === "open")).toBe(true); // a level above: open too
  });
  it("a level read to the end is all done, even when its last lesson is short", () => {
    const r1 = rungs[0];
    const p = pathFor(seen(r1.items.map((i) => i.id)), 1);
    expect(p[0].nodes.every((n) => n === "done")).toBe(true);
    expect(p[1].nodes[0]).toBe("current");
  });
});
