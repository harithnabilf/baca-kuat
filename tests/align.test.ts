import { describe, expect, it } from "vitest";
import { align, aliasesFromTranscript, riskyAlias } from "../shared/align";
import { aliasesFor } from "../shared/curriculum";
import heardAs from "../content/heard-as.json";

const T = (...w: string[]) => w.map((text) => ({ text }));

describe("align (BUILD_SPEC 3.2 as updated by LEARNING_SYSTEM 8)", () => {
  it("exact read: all green", () => {
    expect(align(T("Ali", "suka", "makan", "nasi"), "ali suka makan nasi").matched).toEqual([true, true, true, true]);
  });
  it("punctuation and case are ignored", () => {
    expect(align(T("Ini", "buku", "saya."), "Ini buku, saya!").matched).toEqual([true, true, true]);
  });
  it("one wrong word: exactly that word is amber", () => {
    expect(align(T("ali", "suka", "makan", "nasi", "goreng"), "ali suka makan roti goreng").matched).toEqual([true, true, true, false, true]);
  });
  it("skipped word is amber", () => {
    expect(align(T("ali", "suka", "makan", "nasi"), "ali suka nasi").matched).toEqual([true, true, false, true]);
  });
  it("sounded-out word counts: 'bu ku' and 'bu ku buku'", () => {
    expect(align(T("buku"), "bu ku").matched).toEqual([true]);
    expect(align(T("buku"), "bu ku buku").matched).toEqual([true]);
    expect(align(T("rama-rama"), "rama rama").matched).toEqual([true]);
  });
  it("repeated word and fillers are ignored", () => {
    expect(align(T("bola"), "emm bola bola").matched).toEqual([true]);
    expect(align(T("saya", "suka"), "aaa saya saya suka").matched).toEqual([true, true]);
  });
  it("extra heard words never turn a word amber", () => {
    expect(align(T("nyamuk"), "nyamuk kare").matched).toEqual([true]);
  });
  it("empty transcript: everything amber", () => {
    expect(align(T("buku", "bola"), "").matched).toEqual([false, false]);
  });
  it("near misses are amber: no edit-distance matching", () => {
    expect(align(T("buku"), "buka").matched).toEqual([false]);
    expect(align(T("goreng"), "goren").matched).toEqual([false]);
  });
  it("3-letter near miss is amber", () => {
    expect(align(T("api"), "apa").matched).toEqual([false]);
  });
  it("calibrated alias counts", () => {
    expect(align([{ text: "buku", aliases: ["book"] }], "book").matched).toEqual([true]);
    expect(align([{ text: "buku", aliases: ["book"] }], "bulu").matched).toEqual([false]);
  });
  it("reduplication written with 2", () => {
    expect(align(T("kupu-kupu"), "kupu2").matched).toEqual([true]);
  });
});

describe("aliasesFromTranscript (calibration)", () => {
  it("single word heard differently gives an alias", () => {
    expect(aliasesFromTranscript(["buku"], "book")).toEqual({ buku: "book" });
  });
  it("exact read gives no alias", () => {
    expect(aliasesFromTranscript(["nyamuk"], "nyamuk kare")).toEqual({});
  });
  it("one odd word in a sentence", () => {
    expect(aliasesFromTranscript(["saya", "suka", "kuih"], "saya suka kuai")).toEqual({ kuih: "kuai" });
  });
});

describe("calibrated aliases cannot hide a misreading", () => {
  it("riskyAlias drops dropped endings, swapped first consonants, lost ng/ny and listed words", () => {
    expect(riskyAlias("kacang", "kaca")).toBe(true);
    expect(riskyAlias("rambut", "rambu")).toBe(true);
    expect(riskyAlias("pintu", "bintu")).toBe(true);
    expect(riskyAlias("tandas", "pandas")).toBe(true);
    expect(riskyAlias("bangku", "banku")).toBe(true);
    expect(riskyAlias("nyanyi", "yani")).toBe(true);
    expect(riskyAlias("semut", "semua")).toBe(true);
  });
  it("riskyAlias keeps spelling variants, a silent final h and other scripts", () => {
    expect(riskyAlias("buku", "book")).toBe(false);
    expect(riskyAlias("kucing", "kuching")).toBe(false);
    expect(riskyAlias("rumah", "ruma")).toBe(false);
    expect(riskyAlias("kayu", "凯悦")).toBe(false);
  });
  it("every alias in content/heard-as.json passes riskyAlias", () => {
    for (const [, words] of Object.entries(heardAs as Record<string, Record<string, string[]>>))
      for (const [w, list] of Object.entries(words)) for (const a of list) expect(riskyAlias(w, a), `${w} -> ${a}`).toBe(false);
  });
  it("with the real aliases, 'kaca' read for 'kacang' stays amber and 'kuching' for 'kucing' is green", () => {
    const t = (id: string, w: string) => [{ text: w, aliases: aliasesFor(id, w) }];
    expect(align(t("r8-kacang", "kacang"), "kaca").matched).toEqual([false]);
    expect(align(t("r8-kucing", "kucing"), "kuching").matched).toEqual([true]);
    expect(align(t("r4-buku", "buku"), "buka").matched).toEqual([false]);
  });
});
