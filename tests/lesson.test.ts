import { describe, expect, it } from "vitest";
import { rungs, findItem } from "../shared/curriculum";
import { keyWordOf } from "../shared/choices";
import { exercisesFor, hearOptions, isGraded, outcomeFor, pickOptions, type Answer, type Exercise } from "../shared/lesson";
import type { Card } from "../shared/scheduler";

/** A seeded random source, so every run plans the same lessons. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const echo = rungs.filter((r) => r.mode === "echo");
const SEEDS = [1, 2, 3, 7, 42];

describe("hear: the voice says the key word, the child taps what it starts with", () => {
  it("three different choices, the right one among them, and no other choice the key word also starts with", () => {
    for (const r of echo)
      for (const it of r.items)
        for (const s of SEEDS) {
          const o = hearOptions(it, r, seeded(s));
          expect(o).toHaveLength(3);
          expect(new Set(o).size).toBe(3);
          expect(o).toContain(it.text);
          const key = keyWordOf(it).toLowerCase();
          for (const x of o) if (x !== it.text) expect(key.startsWith(x.toLowerCase())).toBe(false);
        }
  });
});

describe("pick: the child sees the letter and taps the picture word that starts with it", () => {
  it("three pictured words, one of them this item's, and no other one starting with the same letter or syllable", () => {
    for (const r of echo)
      for (const it of r.items)
        for (const s of SEEDS) {
          const o = pickOptions(it, r, seeded(s));
          if (!it.emoji) {
            expect(o).toEqual([]);
            continue;
          }
          expect(o).toHaveLength(3);
          expect(o).toContain(it.id);
          const words = o.map((id) => keyWordOf(findItem(id)!.item));
          expect(new Set(words).size).toBe(3);
          for (const id of o) {
            const other = findItem(id)!.item;
            expect(other.emoji).toBeTruthy();
            if (id !== it.id) expect(keyWordOf(other).toLowerCase().startsWith(it.text.toLowerCase())).toBe(false);
          }
          expect(new Set(o.map((id) => findItem(id)!.item.emoji)).size).toBe(3);
        }
  });
});

function plan(card: Card, isNew: (id: string) => boolean, canListen: boolean, seed = 1): Exercise[] {
  return exercisesFor(card, { isNew, canListen, rnd: seeded(seed) });
}

function cardsFor(rungId: string): Card[] {
  const r = rungs.find((x) => x.id === rungId)!;
  const out: Card[] = [];
  for (let i = 0; i < r.items.length; i += 4) out.push({ kind: "new", rungId, itemIds: r.items.slice(i, i + 4).map((x) => x.id) });
  return out;
}

describe("exercisesFor on letter and syllable levels: one action per screen", () => {
  const all = echo.flatMap((r) => cardsFor(r.id));
  const cases: [string, (id: string) => boolean][] = [
    ["all new", () => true],
    ["none new", () => false],
    ["half new", (id) => id.length % 2 === 0],
  ];

  it("every item gets at least one tap that counts, and nothing is asked twice the same way", () => {
    for (const card of all)
      for (const [, isNew] of cases)
        for (const canListen of [true, false])
          for (const s of SEEDS) {
            const ex = plan(card, isNew, canListen, s);
            for (const id of card.itemIds) expect(ex.some((e) => e.itemId === id && isGraded(e.kind))).toBe(true);
            const seen = new Set(ex.map((e) => `${e.kind}:${e.itemId}`));
            expect(seen.size).toBe(ex.length);
            for (const e of ex) {
              if (e.kind === "hear") expect(e.options).toHaveLength(3);
              if (e.kind === "pick") expect(e.options).toHaveLength(3);
              expect(["meet", "hear", "pick", "say"]).toContain(e.kind);
            }
          }
  });

  it("a new item is met before it is asked about; an item seen before is not met again", () => {
    for (const card of all)
      for (const [, isNew] of cases) {
        const ex = plan(card, isNew, true);
        for (const id of card.itemIds) {
          const firstIdx = ex.findIndex((e) => e.itemId === id);
          if (isNew(id)) expect(ex[firstIdx].kind).toBe("meet");
          else expect(ex.some((e) => e.itemId === id && e.kind === "meet")).toBe(false);
        }
      }
  });

  it("with no listener there is no say step", () => {
    for (const card of all) for (const [, isNew] of cases) expect(plan(card, isNew, false).some((e) => e.kind === "say")).toBe(false);
  });

  it("with a listener, every item that is not brand new in the first pair gets a say step", () => {
    const card = cardsFor("r1")[0];
    const ex = plan(card, () => false, true);
    for (const id of card.itemIds) expect(ex.some((e) => e.itemId === id && e.kind === "say")).toBe(true);
  });

  it("placement and read-again cards are hear only", () => {
    for (const kind of ["placement", "reread"] as const) {
      const ex = plan({ kind, rungId: "r2", itemIds: ["r2-b-bola", "r2-d-dadu"] }, () => true, true);
      expect(ex.map((e) => e.kind)).toEqual(["hear", "hear"]);
    }
  });
});

describe("outcomeFor: one result per item from its answers", () => {
  const a = (kind: Answer["kind"], right: boolean, firstTry?: boolean): Answer => ({ kind, itemId: "x", right, firstTry });
  it("letters: right every time is right first time", () => {
    expect(outcomeFor("x", [a("hear", true), a("pick", true)])).toEqual({ good: true, firstTry: true });
  });
  it("letters: wrong, then right when it came back, is right after help", () => {
    expect(outcomeFor("x", [a("hear", false), a("pick", true), a("hear", true)])).toEqual({ good: true, firstTry: false });
  });
  it("letters: still wrong when it came back is not yet", () => {
    expect(outcomeFor("x", [a("hear", false), a("hear", false)])).toEqual({ good: false, firstTry: false });
  });
  it("saying the key word never changes the result", () => {
    expect(outcomeFor("x", [a("hear", true), a("say", false)])).toEqual({ good: true, firstTry: true });
    expect(outcomeFor("x", [a("meet", true), a("say", true)])).toBeNull();
  });
  it("reading levels: reading aloud decides, and a wrong tap on the same word takes away 'first time'", () => {
    expect(outcomeFor("x", [a("read", true, true), a("picture", true)])).toEqual({ good: true, firstTry: true });
    expect(outcomeFor("x", [a("read", true, true), a("hearWord", false)])).toEqual({ good: true, firstTry: false });
    expect(outcomeFor("x", [a("read", false), a("build", true)])).toEqual({ good: false, firstTry: false });
  });
  it("other items' answers do not count", () => {
    expect(outcomeFor("y", [a("hear", true)])).toBeNull();
  });
});
