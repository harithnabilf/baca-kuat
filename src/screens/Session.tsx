// The reading session: the core of the product (BUILD_SPEC 2 P0, LEARNING_SYSTEM 3, 4 and 8).
import { useEffect, useMemo, useRef, useState } from "react";
import { align, saidWord } from "../../shared/align";
import { choicesFor, keyWordOf } from "../../shared/choices";
import {
  aliasesFor,
  curriculum,
  findConfusion,
  findItem,
  findRung,
  keyAliasesFor,
  loc,
  plainSkill,
  rungs,
  segmentsOf,
  splitWords,
  syllablesFor,
  type Item,
  type Rung,
} from "../../shared/curriculum";
import {
  RULES,
  applyOutcome,
  canReadCount,
  isDue,
  newCard,
  newToday,
  placementItems,
  placementNext,
  placementRung,
  reviewCard,
  rereadCard,
  rungPassed,
  startPlacement,
  type Card,
  type Outcome,
  type PlacementState,
} from "../../shared/scheduler";
import {
  BrowserListener,
  ListenError,
  Recorder,
  browserCanListen,
  markListenDown,
  pickListenEngine,
  sayItem,
  sayPrompt,
  stopAudio,
  transcribe,
  type ListenEngine,
} from "../engines";
import { t, uiLang, tr, trf } from "../i18n";
import { STICKERS, avatarEmoji, getState, rungIdxOf, stickerById, streak, today, updateProfile, useStore, type Profile } from "../store";
import { Icon, TopBar, navigate } from "../ui";
import { Missing } from "./ChildHome";
import { ParentLine } from "./ParentLine";

type PlayMode = "echo" | "listen" | "parent";

export interface ItemResult {
  itemId: string;
  rungId: string;
  good: boolean;
  firstTry: boolean;
  /** Words the AI marked (listen mode), for the "parent overrules a third" rule. */
  aiWords: number;
  overrides: number;
  questionWrong: boolean;
  mode: PlayMode;
}

export function outcomeOf(r: ItemResult): Outcome {
  return r.good ? (r.firstTry ? "first" : "retry") : "missed";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function modeFor(rung: Rung, engine: ListenEngine, parentMarked: boolean): PlayMode {
  if (rung.mode === "echo") return "echo";
  if (parentMarked || engine === "none") return "parent";
  return "listen";
}

// ---------- one word, with syllables ----------

function WordView({
  text,
  syllables,
  showSyl,
  hi,
  mark,
  emoji,
  gloss,
  active,
  dim,
  onTap,
  label,
}: {
  text: string;
  syllables: string[];
  showSyl: boolean;
  hi: number | null;
  mark: boolean | null;
  emoji?: string;
  gloss?: string;
  active?: boolean;
  dim?: boolean;
  onTap?: () => void;
  label?: string;
}) {
  const cls = `word ${mark === true ? "good pop" : mark === false ? "try" : ""} ${active ? "active" : ""}`;
  const trail = text.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? "";
  return (
    <button className={cls} style={dim ? { opacity: 0.35 } : undefined} onClick={onTap} aria-label={label ?? text} type="button">
      {mark !== null && <span className="mark" aria-hidden="true">{mark ? <Icon.tick /> : <Icon.loop />}</span>}
      {showSyl && syllables.length > 1 ? (
        <span className="syl">
          {syllables.map((s, i) => (
            <span key={i} style={{ display: "inline-flex" }}>
              {i > 0 && <span className="dot">·</span>}
              <span className={hi === i ? "hi" : ""}>{s}</span>
            </span>
          ))}
          {trail}
        </span>
      ) : (
        <span className={hi !== null && syllables.length <= 1 ? "syl" : undefined}>
          <span className={hi !== null && syllables.length <= 1 ? "hi" : ""}>{text}</span>
        </span>
      )}
      {emoji && <span className="emoji" aria-hidden="true">{emoji}</span>}
      {gloss && <span className="gloss">{gloss}</span>}
    </button>
  );
}

function sylIndex(syls: string[], frac: number): number {
  const total = syls.reduce((n, s) => n + s.length, 0) || 1;
  // The voice has a little silence at each end; squeeze the highlight into the middle 80%.
  const f = Math.min(0.999, Math.max(0, (frac - 0.1) / 0.8));
  let acc = 0;
  for (let i = 0; i < syls.length; i++) {
    acc += syls[i].length / total;
    if (f < acc) return i;
  }
  return syls.length - 1;
}

// ---------- one item ----------

type Step = "intro" | "ready" | "rec" | "check" | "result" | "help" | "again" | "mark" | "question" | "qDone" | "done";

function ItemPlayer({
  item,
  rung,
  mode,
  engine,
  coach,
  learningMalay,
  onDone,
  onListenFail,
}: {
  item: Item;
  rung: Rung;
  mode: PlayMode;
  engine: ListenEngine;
  /** Speak "Tekan dan baca" (first item of a card). */
  coach: boolean;
  learningMalay: boolean;
  onDone: (r: ItemResult) => void;
  onListenFail: (why: "unavailable" | "mic") => void;
}) {
  const words = useMemo(() => splitWords(item.text), [item]);
  const segs = useMemo(() => segmentsOf(item, rung.unit), [item, rung]);
  const isSentence = rung.unit === "sentence" || rung.unit === "passage";
  const [marks, setMarks] = useState<(boolean | null)[]>(() => words.map(() => null));
  const [step, setStep] = useState<Step>(mode === "echo" ? "intro" : mode === "parent" ? "mark" : "ready");
  const [seg, setSeg] = useState(0);
  const [tries, setTries] = useState(0);
  const [showSyl, setShowSyl] = useState<Set<number>>(new Set());
  const [hi, setHi] = useState<{ w: number; s: number } | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [level, setLevel] = useState(0);
  const [qPick, setQPick] = useState<number | null>(null);
  const firstTryRef = useRef(true);
  const overrides = useRef(0);
  const qWrong = useRef(false);
  const recRef = useRef<Recorder | null>(null);
  const brRef = useRef<BrowserListener | null>(null);
  const stopping = useRef(false);
  const alive = useRef(true);
  const lang = uiLang();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recRef.current?.cancel();
      brRef.current?.cancel();
      stopAudio();
    };
  }, []);

  const segWords = segs[seg] ?? [];

  // Spoken instruction for a child who cannot read the buttons yet.
  useEffect(() => {
    if (coach && mode === "listen") void sayPrompt("read");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Play the slow voice: whole item, or one word of a sentence. Highlights syllables as it goes. */
  const playSlow = async (w?: number) => {
    const target = w ?? (words.length === 1 ? 0 : null);
    const syls = target !== null ? syllablesFor(item, target) : [];
    await sayItem(item.id, {
      w: isSentence ? w : undefined,
      speed: 0.8,
      onProgress: (f) => {
        if (!alive.current) return;
        if (target !== null && rung.mode !== "echo") setHi({ w: target, s: sylIndex(syls, f) });
      },
    });
    if (alive.current) setHi(null);
  };

  // The child asked to hear it: on reading rungs that is help, so it no longer counts as right on the first try.
  const hearHelp = (w?: number) => {
    if (mode !== "echo") firstTryRef.current = false;
    void playSlow(w);
  };

  // Echo: the voice speaks first ("Dengar dulu"), then the parent marks.
  useEffect(() => {
    if (step !== "intro") return;
    (async () => {
      await sleep(250);
      await playSlow();
      if (alive.current) setStep("mark");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const finish = (finalMarks: (boolean | null)[]) => {
    const good = finalMarks.every((m) => m === true);
    setStep("done");
    setRevealed(true);
    setTimeout(
      () =>
        onDone({
          itemId: item.id,
          rungId: rung.id,
          good,
          firstTry: good && firstTryRef.current,
          aiWords: mode === "listen" ? words.length : 0,
          overrides: overrides.current,
          questionWrong: qWrong.current,
          mode,
        }),
      good ? 1100 : 1400,
    );
  };

  const afterSegment = (m: (boolean | null)[]) => {
    if (seg + 1 < segs.length) {
      setSeg(seg + 1);
      setTries(0);
      setShowSyl(new Set());
      setHeard(null);
      setStep(mode === "parent" ? "mark" : "ready");
      return;
    }
    if (item.question && item.question.options?.length) {
      setRevealed(true);
      setStep("question");
      return;
    }
    finish(m);
  };

  // ----- parent or echo marking -----
  const parentMark = async (good: boolean) => {
    const m = [...marks];
    for (const w of segWords) m[w] = good;
    if (good) {
      setMarks(m);
      if (segs.length === 1 && !item.question) return finish(m);
      return afterSegment(m);
    }
    if (tries === 0) {
      firstTryRef.current = false;
      setTries(1);
      setMarks(m);
      setStep("help");
      setShowSyl(new Set(segWords));
      await sleep(500);
      await playSlow(isSentence ? undefined : 0);
      if (alive.current) setStep("mark");
      return;
    }
    setMarks(m);
    if (segs.length === 1 && !item.question) return finish(m);
    afterSegment(m);
  };

  // ----- listening -----
  const maxMs = isSentence ? 20_000 : 8_000;
  const startRec = async () => {
    stopAudio();
    stopping.current = false;
    setHeard(null);
    try {
      if (engine === "ilmu") {
        const r = new Recorder();
        recRef.current = r;
        await r.start({ maxMs, silenceMs: isSentence ? 1600 : 1100, onAutoStop: () => void stopRec(), onLevel: (v) => alive.current && setLevel(v) });
      } else {
        const b = new BrowserListener();
        brRef.current = b;
        b.start(() => void stopRec(), maxMs, isSentence);
        b.ended().then(() => void stopRec());
      }
      setStep("rec");
    } catch (e) {
      const name = (e as { name?: string })?.name ?? "";
      if (name === "NotAllowedError" || name === "SecurityError" || name === "NotFoundError") onListenFail("mic");
      else onListenFail("unavailable");
    }
  };

  const stopRec = async () => {
    if (stopping.current) return;
    stopping.current = true;
    setStep("check");
    setLevel(0);
    let text = "";
    try {
      if (engine === "ilmu" && recRef.current) {
        const blob = await recRef.current.stop();
        text = blob.size > 1000 ? await transcribe(blob, rung.id) : "";
      } else if (brRef.current) {
        text = await brRef.current.stop();
        // The browser could not listen at all: hand over to the parent instead of marking the child amber.
        if (brRef.current.failure) {
          onListenFail(brRef.current.failure);
          return;
        }
      }
    } catch (e) {
      if (e instanceof ListenError) {
        markListenDown();
        onListenFail("unavailable");
        return;
      }
    }
    if (!alive.current) return;
    setHeard(text);
    const targets = segWords.map((w) => ({ text: words[w], aliases: aliasesFor(item.id, words[w]) }));
    const res = align(targets, text);
    const m = [...marks];
    segWords.forEach((w, i) => {
      m[w] = m[w] === true || res.matched[i];
    });
    setMarks(m);
    const allGood = segWords.every((w) => m[w]);
    if (allGood) {
      setStep("result");
      void sayPrompt("good");
      if (!isSentence) setRevealed(true);
      await sleep(isSentence ? 700 : 900);
      if (alive.current) afterSegment(m);
      return;
    }
    if (tries === 0) {
      // Wait, show, say, again (LEARNING_SYSTEM 4).
      firstTryRef.current = false;
      setTries(1);
      setStep("result");
      await sleep(800);
      if (!alive.current) return;
      const amber = segWords.filter((w) => !m[w]);
      setShowSyl(new Set(amber));
      setStep("help");
      await sayPrompt("listen");
      if (!alive.current) return;
      await sleep(150);
      if (isSentence) {
        for (const w of amber.slice(0, 4)) {
          if (!alive.current) return;
          await playSlow(w);
          await sleep(150);
        }
      } else {
        await playSlow(0);
      }
      if (!alive.current) return;
      setStep("again");
      void sayPrompt("again");
      return;
    }
    // Second try still amber: move on by itself. The word comes back later; nothing asks the parent.
    setStep("result");
    await sleep(1300);
    if (alive.current) afterSegment(m);
  };

  const flip = (w: number) => {
    if (step !== "result" && step !== "done") {
      // Before or during reading, a tap on a word plays it slowly.
      if (step === "ready" || step === "again" || step === "mark") hearHelp(isSentence ? w : undefined);
      return;
    }
    const m = [...marks];
    if (m[w] === null) return;
    m[w] = !m[w];
    overrides.current++;
    setMarks(m);
  };

  // ----- question -----
  const answer = (i: number) => {
    if (!item.question) return;
    setQPick(i);
    const right = i === item.question.answer;
    if (!right) qWrong.current = true;
    setStep("qDone");
    if (right) setTimeout(() => alive.current && finish(marks), 900);
  };

  const answerWords = useMemo(() => {
    if (!item.question) return new Set<number>();
    const opt = splitWords(item.question.options[item.question.answer] ?? "").map((w) => w.toLowerCase().replace(/[^\p{L}]/gu, ""));
    const out = new Set<number>();
    words.forEach((w, i) => {
      if (opt.includes(w.toLowerCase().replace(/[^\p{L}]/gu, ""))) out.add(i);
    });
    return out;
  }, [item, words]);

  // ----- render -----
  const gloss = learningMalay && revealed ? loc(item.gloss, "en") : undefined;
  const emoji = revealed ? item.emoji : undefined;
  const big = !isSentence;
  const wordsCls = `words ${isSentence ? "sentence" : rung.unit === "letter" ? "letters" : ""}`;

  const caption =
    step === "intro" ? "Dengar dulu" :
    step === "mark" ? (mode === "echo" ? t("echoParent") : t("echoParent")) :
    step === "ready" ? t("tapToRecord") :
    step === "rec" ? t("recording") :
    step === "check" ? t("checking") :
    step === "help" ? "Dengar dulu" :
    step === "again" ? t("tryAgain") :
    "";

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <div className={wordsCls}>
          {big ? (
            <WordView
              text={item.text}
              syllables={syllablesFor(item, 0)}
              showSyl={showSyl.has(0) || step === "help"}
              hi={hi && hi.w === 0 ? hi.s : null}
              mark={marks[0] ?? null}
              emoji={emoji}
              gloss={gloss}
              active={step === "rec"}
              onTap={() => flip(0)}
            />
          ) : (
            words.map((w, i) => (
              <WordView
                key={i}
                text={w}
                syllables={syllablesFor(item, i)}
                showSyl={showSyl.has(i)}
                hi={hi && hi.w === i ? hi.s : null}
                mark={step === "qDone" && answerWords.has(i) && qPick !== item.question?.answer ? null : marks[i] ?? null}
                active={(step === "qDone" && qPick !== item.question?.answer && answerWords.has(i)) || (step === "rec" && segWords.includes(i))}
                dim={segs.length > 1 && !segWords.includes(i) && step !== "question" && step !== "qDone" && step !== "done"}
                onTap={() => flip(i)}
              />
            ))
          )}
        </div>
        {isSentence && revealed && (item.emoji || gloss) && (
          <p className="muted" style={{ textAlign: "center" }}>
            {item.emoji && <span style={{ fontSize: 32, marginRight: 8 }}>{item.emoji}</span>}
            {gloss}
          </p>
        )}
        {heard !== null && (step === "result" || step === "help" || step === "again") && (
          <p className="heard">{heard.trim() ? `${t("heard")}: “${heard}”` : tr("No voice heard. Hold the phone closer and speak a little louder.", "Tiada suara didengar. Dekatkan telefon dan bercakap lebih kuat sedikit.")}</p>
        )}
      </div>

      {/* Actions: one primary action at a time */}
      {(step === "ready" || step === "again" || step === "rec") && (
        <div className="record-wrap">
          <button
            className={`record ${step === "rec" ? "on" : ""}`}
            aria-label={step === "rec" ? t("recording") : t("tapToRecord")}
            onClick={() => (step === "rec" ? void stopRec() : void startRec())}
            style={step === "rec" ? { transform: `scale(${1 + level * 0.12})` } : undefined}
          >
            {step === "rec" ? <Icon.stop /> : <Icon.mic />}
          </button>
          <p className="muted" style={{ fontWeight: 600 }}>{caption}</p>
          {step !== "rec" && (
            <button className="btn ghost" onClick={() => hearHelp(isSentence ? undefined : 0)}>
              <span style={{ width: 22, height: 22, display: "inline-flex" }}><Icon.turtle /></span> {t("listenSlow")}
            </button>
          )}
        </div>
      )}

      {step === "check" && <p className="notice" style={{ fontSize: 17 }}>{t("checking")}…</p>}
      {(step === "intro" || step === "help") && <p className="notice" style={{ fontSize: 19, fontWeight: 600, color: "var(--text)" }}>{caption}</p>}

      {step === "mark" && (
        <div className="stack center" style={{ alignItems: "center" }}>
          <p className="muted" style={{ textAlign: "center" }}>
            {mode === "echo" ? t("echoListen") : tr("Your child reads it aloud.", "Anak baca dengan kuat.")}
          </p>
          <p style={{ fontWeight: 600, textAlign: "center" }}>{t("echoParent")}</p>
          <div className="parent-bar">
            <button className="btn good big" onClick={() => void parentMark(true)}>
              <span style={{ width: 22, height: 22, display: "inline-flex" }}><Icon.tick /></span> Bagus
            </button>
            <button className="btn try big" onClick={() => void parentMark(false)}>
              <span style={{ width: 22, height: 22, display: "inline-flex" }}><Icon.loop /></span> {t("tryAgain")}
            </button>
          </div>
          <button className="btn ghost" onClick={() => hearHelp(isSentence ? undefined : 0)}>
            <span style={{ width: 22, height: 22, display: "inline-flex" }}><Icon.speaker /></span> {t("listen")}
          </button>
        </div>
      )}

      {step === "result" && marks.every((m) => m === true) && <p className="notice" style={{ fontSize: 21, fontWeight: 600, color: "var(--good)" }}>Bagus</p>}
      {step === "done" && <FeedbackStrip good={marks.every((m) => m)} />}

      {(step === "question" || step === "qDone") && item.question && (
        <div className="question">
          <p className="title" style={{ textAlign: "center" }}>{loc(item.question.prompt, "ms")}</p>
          {(learningMalay || lang === "en") && item.question.prompt.en && <p className="muted" style={{ textAlign: "center" }}>{item.question.prompt.en}</p>}
          <div className="opts">
            {item.question.options.map((o, i) => (
              <button
                key={i}
                className={`opt ${qPick !== null && i === item.question!.answer ? "good" : qPick === i ? "try" : ""}`}
                disabled={step === "qDone"}
                onClick={() => answer(i)}
              >
                {o}
              </button>
            ))}
          </div>
          {step === "qDone" && qPick !== item.question.answer && (
            <button className="btn big" style={{ alignSelf: "center" }} onClick={() => finish(marks)}>{t("next")}</button>
          )}
        </div>
      )}
    </div>
  );
}

/** Green "Bagus!" or a gentle orange line, sliding up from the bottom for about a second (LEARNING_SYSTEM 2a). */
function FeedbackStrip({ good, text }: { good: boolean; text?: string }) {
  const en = uiLang() === "en";
  return (
    <div className={`feedback ${good ? "good" : "try"}`} role="status">
      <span className="feedback-ico" aria-hidden="true">{good ? <Icon.tick /> : <Icon.loop />}</span>
      <span>
        <b>{good ? "Bagus!" : tr("Not yet", "Belum lagi")}</b>
        <span className="feedback-sub">{text ?? (good ? (tr("You read it well.", "Bacaan yang baik.")) : tr("We will read it again tomorrow.", "Kita baca lagi esok."))}</span>
      </span>
    </div>
  );
}

// ---------- letters and syllables: hear, say it back, tap the one you heard (LEARNING_SYSTEM 4) ----------

type EchoStep = "hear" | "repeat" | "rec" | "check" | "heardOk" | "missed" | "moveOn" | "tap" | "tapped";

function EchoPlayer({
  item,
  rung,
  engine,
  coach,
  retry,
  onDone,
  onListenFail,
}: {
  item: Item;
  rung: Rung;
  engine: ListenEngine;
  /** Speak the instructions (first item of a card, or a second go). */
  coach: boolean;
  /** This item already came back once in this card: no further second chance. */
  retry: boolean;
  onDone: (r: ItemResult, again: boolean) => void;
  onListenFail: (why: "unavailable" | "mic") => void;
}) {
  const choices = useMemo(() => choicesFor(item, rung), [item, rung]);
  const keyWord = useMemo(() => keyWordOf(item), [item]);
  const [step, setStep] = useState<EchoStep>("hear");
  const [keyOk, setKeyOk] = useState(false);
  const [keyMiss, setKeyMiss] = useState(false);
  const [sayTries, setSayTries] = useState(0);
  const [echoHeard, setEchoHeard] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const recRef = useRef<Recorder | null>(null);
  const brRef = useRef<BrowserListener | null>(null);
  const stopping = useRef(false);
  const alive = useRef(true);
  const lang = uiLang();
  const en = lang === "en";

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recRef.current?.cancel();
      brRef.current?.cancel();
      stopAudio();
    };
  }, []);

  // 1. Dengar: the voice says the item with its key word ("ba, baju").
  useEffect(() => {
    if (step !== "hear") return;
    (async () => {
      await sleep(250);
      if (coach) await sayPrompt("listen");
      if (!alive.current) return;
      await sayItem(item.id, { speed: 0.8 });
      if (!alive.current) return;
      if (engine === "none") return setStep("tap");
      if (coach) await sayPrompt("repeat");
      if (alive.current) setStep("repeat");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // 2. Tekan yang kamu dengar: the voice says it once more and three choices appear.
  useEffect(() => {
    if (step !== "tap") return;
    (async () => {
      await sleep(200);
      if (coach) await sayPrompt("tap");
      if (alive.current) await sayItem(item.id, { speed: 0.8 });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // The repeat is practice: the listener checks only the key word, once, and never marks anything amber.
  const startRec = async () => {
    stopAudio();
    stopping.current = false;
    setEchoHeard(null);
    setKeyMiss(false);
    try {
      if (engine === "ilmu") {
        const r = new Recorder();
        recRef.current = r;
        await r.start({ maxMs: 6000, silenceMs: 1100, onAutoStop: () => void stopRec(), onLevel: (v) => alive.current && setLevel(v) });
      } else {
        const b = new BrowserListener();
        brRef.current = b;
        b.start(() => void stopRec(), 6000, false);
        b.ended().then(() => void stopRec());
      }
      setStep("rec");
    } catch (e) {
      const name = (e as { name?: string })?.name ?? "";
      if (name === "NotAllowedError" || name === "SecurityError" || name === "NotFoundError") onListenFail("mic");
      else onListenFail("unavailable");
    }
  };

  const stopRec = async () => {
    if (stopping.current) return;
    stopping.current = true;
    setStep("check");
    setLevel(0);
    let text = "";
    try {
      if (engine === "ilmu" && recRef.current) {
        const blob = await recRef.current.stop();
        text = blob.size > 1000 ? await transcribe(blob, rung.id) : "";
      } else if (brRef.current) {
        text = await brRef.current.stop();
      }
    } catch (e) {
      if (e instanceof ListenError) markListenDown();
    }
    if (!alive.current) return;
    // Forgiving on purpose: saying the key word is practice and never moves a review gap ("I am" counts for "ayam").
    const ok = saidWord(keyWord, text, keyAliasesFor(keyWord));
    setEchoHeard(text.trim());
    if (ok) {
      setKeyOk(true);
      setStep("heardOk");
      await sayPrompt("good");
      if (alive.current) setStep("tap");
      return;
    }
    if (sayTries === 0) {
      // Not heard clearly: say so, play it again, and let the child try once more (LEARNING_SYSTEM 4: two tries).
      setSayTries(1);
      setKeyMiss(true);
      setStep("missed");
      await sayPrompt("again");
      if (!alive.current) return;
      await sayItem(item.id, { speed: 0.8 });
      if (alive.current) setStep("repeat");
      return;
    }
    // Second try still not clear: no mark against the child; move on to the tap, which is what counts.
    setStep("moveOn");
    await sleep(1600);
    if (alive.current) setStep("tap");
  };

  const pick = async (c: string) => {
    if (picked) return;
    stopAudio();
    setPicked(c);
    setStep("tapped");
    const right = c === item.text;
    const result: ItemResult = {
      itemId: item.id,
      rungId: rung.id,
      good: right,
      firstTry: right && !retry,
      aiWords: 0,
      overrides: 0,
      questionWrong: false,
      mode: "echo",
    };
    if (right) {
      await sayPrompt("good");
      await sleep(300);
    } else {
      // Show the right one and say it again. The item comes back later in the card.
      await sleep(400);
      if (alive.current) await sayItem(item.id, { speed: 0.8 });
      await sleep(500);
    }
    if (alive.current) onDone(result, !right && !retry);
  };

  const tapping = step === "tap" || step === "tapped";
  const caption =
    step === "hear" ? (tr("Listen first", "Dengar dulu")) :
    step === "repeat" ? (tr("Now say it back", "Sekarang sebut semula")) :
    step === "rec" ? t("recording") :
    step === "check" ? t("checking") :
    step === "heardOk" ? "Bagus" :
    step === "missed" ? tr("Not heard clearly yet. Listen, then say it once more.", "Belum didengar dengan jelas. Dengar, kemudian sebut sekali lagi.") :
    step === "moveOn" ? tr("Good try. Now tap the one you heard.", "Cubaan yang baik. Sekarang tekan yang kamu dengar.") :
    picked && picked !== item.text ? (tr("This one", "Yang ini")) :
    picked ? "Bagus" :
    tr("Tap the one you heard", "Tekan yang kamu dengar");

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        {tapping ? (
          <>
            <button className="icon-btn hear-again" aria-label={tr("Hear it again", "Dengar lagi")} onClick={() => void sayItem(item.id, { speed: 0.8 })} disabled={!!picked}>
              <Icon.speaker />
            </button>
            <div className={`choices ${rung.unit === "letter" ? "letters" : ""}`} role="group" aria-label={caption}>
              {choices.map((c) => (
                <button
                  key={c}
                  className={`choice ${picked && c === item.text ? "good" : picked === c ? "dim" : ""}`}
                  onClick={() => void pick(c)}
                  disabled={!!picked}
                >
                  {c}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="echo-item">
            <span className="echo-text">{item.text}</span>
            <span className={`echo-key ${keyOk ? "good" : keyMiss ? "try" : ""}`}>
              {item.emoji && <span aria-hidden="true">{item.emoji}</span>} {keyWord}
              {keyOk && <span className="mark-inline" aria-hidden="true"><Icon.tick /></span>}
              {keyMiss && <span className="mark-inline" aria-hidden="true"><Icon.loop /></span>}
            </span>
            {echoHeard !== null && (step === "missed" || step === "moveOn" || (step === "repeat" && sayTries > 0)) && (
              <p className="heard">
                {echoHeard ? `${t("heard")}: “${echoHeard}”` : tr("No voice heard. Hold the phone closer and speak a little louder.", "Tiada suara didengar. Dekatkan telefon dan bercakap lebih kuat sedikit.")}
              </p>
            )}
          </div>
        )}
      </div>

      {(step === "repeat" || step === "rec") && (
        <div className="record-wrap">
          <button
            className={`record ${step === "rec" ? "on" : ""}`}
            aria-label={step === "rec" ? t("recording") : caption}
            onClick={() => (step === "rec" ? void stopRec() : void startRec())}
            style={step === "rec" ? { transform: `scale(${1 + level * 0.12})` } : undefined}
          >
            {step === "rec" ? <Icon.stop /> : <Icon.mic />}
          </button>
          <p className="muted" style={{ fontWeight: 600 }}>{caption}</p>
          {step === "repeat" && (
            <button className="btn plain small" onClick={() => setStep("tap")}>{tr("Skip", "Langkau")}</button>
          )}
        </div>
      )}
      {step !== "repeat" && step !== "rec" && !picked && (
        <p className="notice" style={{ fontSize: 19, fontWeight: 600, color: step === "heardOk" ? "var(--good)" : "var(--text)" }}>{caption}</p>
      )}
      {picked && <FeedbackStrip good={picked === item.text} text={picked === item.text ? (tr("You heard it right.", "Betul, itu yang kamu dengar.")) : trf("This is {letter}. We will try it again soon.", "Ini {letter}. Kita cuba lagi sekejap lagi.", { letter: item.text })} />}
    </div>
  );
}

// ---------- a card of items ----------

function CardPlayer({
  card,
  engine,
  parentMarked,
  learningMalay,
  onDone,
  onListenFail,
}: {
  card: Card;
  engine: ListenEngine;
  parentMarked: boolean;
  learningMalay: boolean;
  onDone: (r: ItemResult[]) => void;
  onListenFail: (why: "unavailable" | "mic") => void;
}) {
  const [idx, setIdx] = useState(0);
  const [queue, setQueue] = useState<string[]>(card.itemIds);
  const [results, setResults] = useState<ItemResult[]>([]);
  const cameBack = useRef(new Set<string>());
  const rung = findRung(card.rungId)!;
  const mode = modeFor(rung, engine, parentMarked);

  if (idx < queue.length) {
    const id = queue[idx];
    const found = findItem(id);
    if (!found) {
      setIdx(idx + 1);
      return null;
    }
    const retry = cameBack.current.has(id);
    return (
      <div className="stack" style={{ gap: 16 }}>
        <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={idx} aria-label={`${idx + 1} / ${queue.length}`}>
          <i style={{ width: `${Math.max(4, Math.round((idx / queue.length) * 100))}%` }} />
        </div>
        {mode === "echo" ? (
          <EchoPlayer
            key={`${id}-${idx}-${engine}`}
            item={found.item}
            rung={rung}
            engine={engine}
            coach={idx === 0 || retry}
            retry={retry}
            onListenFail={onListenFail}
            onDone={(r, again) => {
              if (again) {
                cameBack.current.add(id);
                setQueue((q) => [...q, id]);
              } else {
                setResults((x) => [...x, r]);
              }
              setIdx((i) => i + 1);
            }}
          />
        ) : (
          <ItemPlayer
            key={`${id}-${idx}-${mode}-${engine}`}
            item={found.item}
            rung={rung}
            mode={mode}
            engine={engine}
            coach={idx === 0}
            learningMalay={learningMalay}
            onListenFail={onListenFail}
            onDone={(r) => {
              setResults((x) => [...x, r]);
              setIdx((i) => i + 1);
            }}
          />
        )}
      </div>
    );
  }

  // Card summary: the parent can change any mark. The parent's verdict wins.
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <p className="title">⭐ +1</p>
        <div className="words grid">
          {results.map((r, i) => {
            const it = findItem(r.itemId)!.item;
            return (
              <button
                key={r.itemId + i}
                className={`word ${r.good ? "good" : "try"}`}
                style={{ fontSize: it.text.length > 14 ? 17 : 26, minHeight: 56 }}
                onClick={() =>
                  setResults((rs) =>
                    rs.map((x, j) => (j === i ? { ...x, good: !x.good, overrides: x.overrides + (x.mode === "listen" ? 1 : 0) } : x)),
                  )
                }
              >
                <span className="mark" aria-hidden="true">{r.good ? <Icon.tick /> : <Icon.loop />}</span>
                {it.text}
              </button>
            );
          })}
        </div>
        <p className="small muted" style={{ textAlign: "center" }}>{t("parentCanTap")}</p>
      </div>
      <button className="btn big block" onClick={() => onDone(results)}>{t("next")}</button>
    </div>
  );
}

// ---------- the session ----------

interface Done {
  stars: number;
  sticker: string | null;
  bigSticker: boolean;
  passedRung: string | null;
  enough: boolean;
  canRead: number;
  practice: string[];
  read: number;
  firstTry: number;
  confusion: string | null;
  unit: Rung["unit"];
  streak: number;
  learningMalay: boolean;
}

function pickSticker(p: Profile): string {
  const owned = new Set(p.stickers.map((s) => s.id));
  const fresh = STICKERS.filter((s) => !owned.has(s.id));
  const pool = fresh.length ? fresh : STICKERS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function Session({ pid, kind }: { pid: string; kind: "session" | "placement" }) {
  const profile = useStore((s) => s.profiles.find((p) => p.id === pid));
  const learningMalay = useStore((s) => s.settings.learningMalay);
  useStore((s) => s.settings.ui);
  const [engine, setEngine] = useState<ListenEngine | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [cardNo, setCardNo] = useState(0);
  const [done, setDone] = useState<Done | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const [nothing, setNothing] = useState(false);
  const started = useRef(Date.now());
  const all = useRef<{ card: Card; results: ItemResult[] }[]>([]);
  const placement = useRef<PlacementState | null>(null);
  const plan = useRef({ rungId: "", secondToday: false, firstDay: false, usedNew: 0, newCards: 0, didReread: false, wasDay: false });
  const lang = uiLang();

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const eng = await pickListenEngine();
      setEngine(eng);
      if (eng === "browser") setNotice(t("engineBrowser"));
      if (eng === "none") setNotice(t("engineNone"));
      const day = today();
      if (kind === "placement") {
        placement.current = startPlacement();
        const rid = placementRung(placement.current);
        setCard({ kind: "placement", rungId: rid, itemIds: placementItems(rid) });
        return;
      }
      const q = new URLSearchParams(location.search).get("rung");
      const rung = (q && findRung(q)) || rungs[rungIdxOf(profile)];
      plan.current = {
        rungId: rung.id,
        secondToday: profile.days.includes(day),
        firstDay: profile.days.length === 0,
        usedNew: 0,
        newCards: 0,
        didReread: false,
        wasDay: profile.days.includes(day),
      };
      const first = nextCard(null);
      if (first) setCard(first);
      else setNothing(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!profile) return <Missing />;

  function nextCard(prev: { card: Card; results: ItemResult[] } | null): Card | null {
    const p = getState().profiles.find((x) => x.id === pid)!;
    const day = today();
    const rung = findRung(plan.current.rungId) ?? rungs[0];
    const rIdx = rungs.indexOf(rung);
    const minutes = (Date.now() - started.current) / 60000;
    const usedIds = new Set(all.current.flatMap((c) => c.card.itemIds));
    const kinds = all.current.map((c) => c.card.kind);

    if (!prev && !plan.current.firstDay) {
      const rc = reviewCard(Math.max(rIdx, rungIdxOf(p)), p.boxes, day);
      if (rc) return rc;
    }
    // New cards (none on a second session the same day: review only).
    const allowNew = Math.max(0, RULES.maxNewPerDay - newToday(p.boxes, day));
    const newCount = kinds.filter((k) => k === "new").length;
    if (minutes < RULES.stopNewAfterMin) {
      if (newCount === 0) {
        const nc = newCard(rung, p.boxes, day, usedIds, plan.current.secondToday ? 0 : allowNew);
        if (nc) return nc;
      } else if (newCount === 1 && !plan.current.secondToday && prev?.card.kind === "new") {
        const firstRight = prev.results.filter((r) => r.good && r.firstTry).length;
        if (prev.results.length && firstRight / prev.results.length >= RULES.secondCardShare && minutes < RULES.secondCardBeforeMin && allowNew > 0) {
          const nc = newCard(rung, p.boxes, day, usedIds, allowNew);
          if (nc) return nc;
        }
      }
    }
    if (!plan.current.didReread) {
      plan.current.didReread = true;
      const amber = all.current
        .filter((c) => c.card.kind !== "reread")
        .flatMap((c) => c.results.filter((r) => !(r.good && r.firstTry)).map((r) => ({ itemId: r.itemId, rungId: r.rungId })));
      const rc = rereadCard(amber);
      if (rc) return rc;
    }
    return null;
  }

  const onListenFail = (why: "unavailable" | "mic") => {
    if (why === "mic") {
      setEngine("none");
      setNotice(t("micDenied"));
      return;
    }
    if (engine === "ilmu" && browserCanListen()) {
      setEngine("browser");
      setNotice(t("engineBrowser"));
    } else {
      setEngine("none");
      setNotice(t("engineNone"));
    }
  };

  const onCardDone = (results: ItemResult[]) => {
    if (!card) return;
    const day = today();
    const entry = { card, results };
    all.current.push(entry);
    // Save after every card so nothing is lost if the phone is put down.
    updateProfile(pid, (p) => {
      p.stars += 1;
      if (card.kind !== "placement" && card.kind !== "reread") {
        for (const r of results) p.boxes[r.itemId] = applyOutcome(p.boxes[r.itemId], outcomeOf(r), day);
      }
    });

    if (card.kind === "placement" && placement.current) {
      const right = results.filter((r) => r.good && r.firstTry).length;
      const next = placementNext(placement.current, right, results.length);
      placement.current = next;
      if (next.done) {
        updateProfile(pid, (p) => {
          p.rungId = next.result;
          p.placed = true;
        });
        setPlaced(next.result);
        return;
      }
      const rid = placementRung(next);
      setCard({ kind: "placement", rungId: rid, itemIds: placementItems(rid) });
      setCardNo((n) => n + 1);
      return;
    }

    const nc = nextCard(entry);
    if (nc) {
      setCard(nc);
      setCardNo((n) => n + 1);
      return;
    }
    finishSession();
  };

  function finishSession() {
    const day = today();
    const p0 = getState().profiles.find((x) => x.id === pid)!;
    const scored = all.current.filter((c) => c.card.kind !== "reread").flatMap((c) => c.results);
    const everything = all.current.flatMap((c) => c.results);
    const minutes = Math.max(1, Math.round((Date.now() - started.current) / 60000));
    // Confusions: an item that was amber at any point counts each of its focus tags. A wrong answer counts "faham".
    const conf: Record<string, number> = {};
    for (const r of everything) {
      const it = findItem(r.itemId)?.item;
      if (!it) continue;
      if (!(r.good && r.firstTry)) for (const f of it.focus ?? []) conf[f] = (conf[f] ?? 0) + 1;
      if (r.questionWrong && findConfusion("faham")) conf["faham"] = (conf["faham"] ?? 0) + 1;
    }
    const top = Object.entries(conf).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    // Practice items: today's amber items first, then items due soonest.
    const amberIds = [...new Set(everything.filter((r) => !(r.good && r.firstTry)).map((r) => r.itemId))];
    const practice = [...amberIds];
    const rung = findRung(plan.current.rungId) ?? rungs[0];
    const soon = Object.entries(p0.boxes)
      .filter(([id, s]) => !practice.includes(id) && s.box < 3 && findItem(id))
      .sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : a[1].box - b[1].box))
      .map(([id]) => id);
    for (const id of soon) if (practice.length < 3) practice.push(id);
    const passedBefore = rungPassed(rung, p0.boxes);
    const aiWords = everything.reduce((n, r) => n + r.aiWords, 0);
    const overrides = everything.reduce((n, r) => n + (r.mode === "listen" ? r.overrides : 0), 0);
    const firstSessionToday = !plan.current.wasDay;
    let sticker: string | null = null;
    let passedRung: string | null = null;
    let bigSticker = false;
    const flippedMany = aiWords > 0 && overrides / aiWords > 1 / 3;
    updateProfile(pid, (p) => {
      if (!p.days.includes(day)) p.days.push(day);
      if (flippedMany) p.markHint = rung.id;
      p.minutes += minutes;
      for (const [k, v] of Object.entries(conf)) p.confusions[k] = (p.confusions[k] ?? 0) + v;
      // Rung passed: the next one opens.
      const idx = rungs.findIndex((r) => r.id === p.rungId);
      const cur = rungs[idx < 0 ? 0 : idx];
      if (cur && rungPassed(cur, p.boxes) && idx < rungs.length - 1 && cur.id === rung.id && !passedBefore) {
        passedRung = cur.id;
        p.rungId = rungs[idx + 1].id;
      }
      if (!learningMalay && (firstSessionToday || passedRung)) {
        sticker = pickSticker(p);
        bigSticker = !!passedRung;
        p.stickers.push({ id: sticker, day });
      }
      p.sessions.push({
        day,
        minutes,
        read: scored.length,
        firstTry: scored.filter((r) => r.good && r.firstTry).length,
        confusion: top,
        practice: practice.slice(0, 5),
        unit: rung.unit,
        rungId: rung.id,
      });
      if (p.sessions.length > 60) p.sessions = p.sessions.slice(-60);
    });
    const p1 = getState().profiles.find((x) => x.id === pid)!;
    syncClass(p1);
    setDone({
      stars: all.current.length,
      sticker,
      bigSticker,
      passedRung,
      enough: (Date.now() - started.current) / 60000 >= RULES.stopNewAfterMin,
      canRead: canReadCount(p1.boxes),
      practice: practice.slice(0, 5),
      read: scored.length,
      firstTry: scored.filter((r) => r.good && r.firstTry).length,
      confusion: top,
      unit: rung.unit,
      streak: streak(p1.days, day).count,
      learningMalay,
    });
  }

  const header = (
    <TopBar
      back={() => {
        stopAudio();
        navigate(`/app/c/${pid}`);
      }}
      title={
        <span className="row" style={{ justifyContent: "center", gap: 8 }}>
          <span className="avatar sm">{avatarEmoji(profile.avatar)}</span>
          {card && !done && !placed ? (
            <span className="small muted" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {card.kind === "review" || card.practiceOnly ? t("sessionReview") : card.kind === "reread" ? t("sessionReread") : card.kind === "placement" ? t("sessionPlacement") : t("sessionNew")}
            </span>
          ) : (
            profile.nick
          )}
        </span>
      }
    />
  );

  if (placed) {
    const r = findRung(placed);
    return (
      <div className="shell">
        {header}
        <main className="main">
          <div className="celebrate">
            <div className="sticker-big">🪜</div>
            <h1 className="headline">{t("placedAt")}: {loc(r?.name, lang)}</h1>
            <p className="muted">{plainSkill(loc(r?.skill, lang))}</p>
            <button className="btn big" onClick={() => navigate(`/app/c/${pid}/baca`, true)}>{t("readNow")}</button>
            <button className="btn ghost" onClick={() => navigate(`/app/c/${pid}`)}>{t("home")}</button>
          </div>
        </main>
      </div>
    );
  }

  if (done) return <Finish pid={pid} done={done} header={header} />;

  if (nothing) {
    return (
      <div className="shell">
        {header}
        <main className="main">
          <div className="celebrate">
            <div className="sticker-big">🌙</div>
            <h1 className="headline">{t("enoughToday")}</h1>
            <button className="btn big" onClick={() => navigate(`/app/c/${pid}`)}>{t("home")}</button>
          </div>
        </main>
      </div>
    );
  }

  const parentMarked = !!card && !!(profile as Profile & { parentMarked?: Record<string, boolean> }).parentMarked?.[card.rungId];

  return (
    <div className="shell">
      {header}
      <main className="main session">
        {!engine || !card ? (
          <p className="notice" style={{ marginTop: 64 }}>…</p>
        ) : (
          <CardPlayer
            key={`card-${cardNo}`}
            card={card}
            engine={engine}
            parentMarked={parentMarked}
            learningMalay={learningMalay}
            onDone={onCardDone}
            onListenFail={onListenFail}
          />
        )}
        <div style={{ flex: 1 }} />
        {card && (findRung(card.rungId)?.mode === "listen" || notice) && (
          <p className="tiny" style={{ textAlign: "center" }}>
            {notice ?? (engine === "ilmu" ? t("engineIlmu") : "")}
            {sessionStorage.getItem("bk:ilmu-off") === "1" ? ` · ${t("ilmuOffDemo")}` : ""}
          </p>
        )}
      </main>
    </div>
  );
}

function syncClass(p: Profile) {
  if (!p.classCode) return;
  const mastered = canReadCount(p.boxes);
  fetch(`/api/class/${encodeURIComponent(p.classCode)}/progress`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      childId: p.id,
      nick: p.nick,
      avatar: p.avatar,
      rung: p.rungId,
      minutes: p.minutes,
      sessions: p.sessions.length,
      mastered,
      confusions: p.confusions,
      lastDay: p.days[p.days.length - 1] ?? "",
    }),
  }).catch(() => {});
}

function Finish({ pid, done, header }: { pid: string; done: Done; header: React.ReactNode }) {
  const profile = useStore((s) => s.profiles.find((p) => p.id === pid))!;
  const lang = uiLang();
  useEffect(() => {
    void sayPrompt("enough");
  }, []);
  const st = done.sticker ? stickerById(done.sticker) : null;
  const passed = done.passedRung ? findRung(done.passedRung) : null;
  return (
    <div className="shell">
      {header}
      <main className="main stack-lg">
        <div className="celebrate">
          <p className="stars-row" aria-label={`${done.stars} ${t("stars")}`}>{"⭐".repeat(Math.min(done.stars, 6))}</p>
          {st && (
            <>
              <div className="sticker-big" style={done.bigSticker ? { fontSize: 160 } : undefined}>{st.emoji}</div>
              <p className="title">{tr(st.en, st.ms)}</p>
            </>
          )}
          <h1 className="headline">{t("wellDone")}, {profile.nick}</h1>
          {passed && (
            <p className="lead" style={{ color: "var(--good)" }}>
              {tr("New level open", "Tahap baharu dibuka")}: {loc(rungs[rungs.indexOf(passed) + 1]?.name, lang)}
            </p>
          )}
          <div className="done-tiles">
            <div className="done-tile gold">
              <span className="dt-head">{tr("Stars", "Bintang")}</span>
              <span className="dt-val">⭐ {done.stars}</span>
            </div>
            <div className="done-tile orange">
              <span className="dt-head">{tr("Days in a row", "Hari berturut")}</span>
              <span className="dt-val">🔥 {done.streak}</span>
            </div>
            <div className="done-tile green">
              <span className="dt-head">{tr("Words I can read", "Perkataan yang saya boleh baca")}</span>
              <span className="dt-val">📖 {done.canRead}</span>
            </div>
          </div>
          {done.canRead === 0 && (
            <p className="small muted">{tr("A word joins this list once it is read right on two different days.", "Perkataan masuk ke senarai ini selepas dibaca betul pada dua hari yang berbeza.")}</p>
          )}
          {done.enough && <p className="muted">{t("enoughToday")} {tr("See you tomorrow.", "Jumpa esok.")}</p>}
        </div>

        <section className="card stack">
          <h2 className="title">{t("forParent")}</h2>
          <ParentLine
            pid={pid}
            input={{ read: done.read, firstTry: done.firstTry, confusion: done.confusion, practice: done.practice, unit: done.unit, streak: done.streak }}
          />
        </section>

        <button className="btn big block" onClick={() => navigate(`/app/c/${pid}`)}>{t("finish")}</button>
      </main>
    </div>
  );
}

// Keep tree-shaking honest for helpers only used in some paths.
export const _unused = { isDue, curriculum };
