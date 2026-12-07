import { describe, expect, it } from "vitest";
import { align, aliasesFromTranscript } from "../shared/align";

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
