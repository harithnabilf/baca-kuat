import { describe, expect, it } from "vitest";
import { align, aliasesFromTranscript, heardLine, riskyAlias, saidWord } from "../shared/align";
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

describe("saidWord: the say-the-key-word practice step on letter and syllable levels", () => {
  it("'I am' counts for 'ayam', however the listener writes it", () => {
    expect(saidWord("ayam", "I am")).toBe(true);
    expect(saidWord("ayam", "i, am")).toBe(true);
    expect(saidWord("ayam", "A, I am.")).toBe(true);
    expect(saidWord("ayam", "Iam", ["iam"])).toBe(true);
    expect(saidWord("ayam", "a ayam")).toBe(true);
    expect(saidWord("ayam", "ayam")).toBe(true);
  });
  it("English spellings of the same sounds count", () => {
    expect(saidWord("wau", "wow")).toBe(true);
    expect(saidWord("emak", "a mark")).toBe(true);
    expect(saidWord("ekor", "e co")).toBe(true);
    expect(saidWord("dada", "dadah")).toBe(true);
    expect(saidWord("yoyo", "耶，yoyo")).toBe(true);
    expect(saidWord("lori", "lorry")).toBe(true);
  });
  it("a different word, a bare letter or silence does not count", () => {
    expect(saidWord("ayam", "ikan")).toBe(false);
    expect(saidWord("ayam", "a")).toBe(false);
    expect(saidWord("ayam", "")).toBe(false);
    expect(saidWord("ubi", "abu")).toBe(false);
    expect(saidWord("bola", "mata")).toBe(false);
  });
  it("reading levels stay strict: align has no sounds-like matching", () => {
    expect(align(T("ayam"), "I am").matched).toEqual([false]);
    expect(align(T("buku"), "buka").matched).toEqual([false]);
  });
});

describe("heardLine: what the 'Heard:' line may print (8 Dec, real strings from the live listener)", () => {
  const shown = (card: string[], said: string, matched = false) => {
    const h = heardLine(card, said, matched);
    return h.kind === "text" ? h.text : h.kind;
  };
  it("Chinese script or unrelated English never reaches the screen", () => {
    expect(shown(["tiga"], "低gate")).toBe("unclear");
    expect(shown(["tiga"], "the gay")).toBe("unclear");
    expect(shown(["sekolah"], "学校")).toBe("unclear");
    expect(shown(["sekolah"], "scholar")).toBe("unclear");
    expect(shown(["ibu"], "i don't know")).toBe("unclear");
  });
  it("a near miss is shown, so the parent can see what the listener heard", () => {
    expect(shown(["buku"], "buka")).toBe("buka");
    expect(shown(["Ali", "suka", "makan", "nasi", "goreng."], "ali suka makan roti goreng")).toBe("ali suka makan roti goreng");
  });
  it("a word that was matched prints nothing, and silence is its own line", () => {
    expect(shown(["buku"], "book", true)).toBe("none");
    expect(shown(["buku"], "  ")).toBe("silent");
  });
});
