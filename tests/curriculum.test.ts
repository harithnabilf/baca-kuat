// Shape check for content/curriculum.json, so the overnight swap is checked automatically.
import { describe, expect, it } from "vitest";
import { curriculum, rungs, segmentsOf, splitWords, syllablesFor, sayText } from "../shared/curriculum";
import heardAs from "../content/heard-as.json";

describe("curriculum.json (format frozen in BUILD_SPEC 3.1)", () => {
  it("has rungs with unique ids and orders", () => {
    expect(curriculum.version).toBeGreaterThanOrEqual(1);
    expect(rungs.length).toBeGreaterThan(0);
    expect(new Set(rungs.map((r) => r.id)).size).toBe(rungs.length);
  });
  it("every rung is well formed", () => {
    for (const r of rungs) {
      expect(["echo", "listen"]).toContain(r.mode);
      expect(["letter", "syllable", "word", "sentence", "passage"]).toContain(r.unit);
      expect(r.passMark).toBeGreaterThan(0);
      expect(r.passMark).toBeLessThanOrEqual(1);
      expect(r.items.length).toBeGreaterThan(0);
      expect(r.name.ms || r.name.en).toBeTruthy();
    }
  });
  it("item ids are unique and every item has text", () => {
    const ids = rungs.flatMap((r) => r.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of rungs) for (const it of r.items) expect(splitWords(it.text).length).toBeGreaterThan(0);
  });
  it("syllables line up with words (nested for sentences and passages)", () => {
    for (const r of rungs)
      for (const it of r.items) {
        const n = splitWords(it.text).length;
        for (let w = 0; w < n; w++) expect(syllablesFor(it, w).join("").length).toBeGreaterThan(0);
        if (Array.isArray(it.syllables?.[0])) expect((it.syllables as string[][]).length).toBe(n);
      }
  });
  it("focus tags point at known confusions", () => {
    const known = new Set(curriculum.confusions.map((c) => c.id));
    for (const r of rungs) for (const it of r.items) for (const f of it.focus ?? []) expect(known.has(f), `${it.id} focus ${f}`).toBe(true);
  });
  it("questions have a valid answer", () => {
    for (const r of rungs)
      for (const it of r.items)
        if (it.question) {
          expect(it.question.options.length).toBeGreaterThan(1);
          expect(it.question.answer).toBeGreaterThanOrEqual(0);
          expect(it.question.answer).toBeLessThan(it.question.options.length);
        }
  });
  it("passages split into sentences that cover every word", () => {
    for (const r of rungs.filter((x) => x.unit === "passage"))
      for (const it of r.items) expect(segmentsOf(it, r.unit).flat().length).toBe(splitWords(it.text).length);
  });
  it("word-level speech text exists for sentence words", () => {
    for (const r of rungs.filter((x) => x.unit === "sentence" || x.unit === "passage"))
      for (const it of r.items) for (let w = 0; w < splitWords(it.text).length; w++) expect(sayText(it, w).length).toBeGreaterThan(0);
  });
  it("heard-as.json only names items that exist", () => {
    const ids = new Set(rungs.flatMap((r) => r.items.map((i) => i.id)));
    for (const id of Object.keys(heardAs as Record<string, unknown>)) expect(ids.has(id), id).toBe(true);
  });
});
