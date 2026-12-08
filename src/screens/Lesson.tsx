// Letter and syllable levels as short exercises, one action each (NEXT_BUILD slice 1, LEARNING_SYSTEM 4):
// meet (see and hear the key word), hear (tap what it starts with), pick (tap the picture word that starts
// with this letter), say (say the key word: practice only). The plan comes from shared/lesson.ts.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { heardLine, saidWord } from "../../shared/align";
import { keyWordOf } from "../../shared/choices";
import { findItem, keyAliasesFor, syllablesFor, type Item, type Rung } from "../../shared/curriculum";
import { buildRight, exercisesFor, isTap, outcomeFor, type Answer, type Exercise } from "../../shared/lesson";
import type { Card } from "../../shared/scheduler";
import { BrowserListener, ListenError, Recorder, markListenDown, sayItem, sayPrompt, stopAudio, transcribe, type ListenEngine } from "../engines";
import { t, tr, trf } from "../i18n";
import { Icon } from "../ui";
import { Mascot } from "../mascot";
import type { ItemResult } from "./Session";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function FeedbackStrip({ good, text }: { good: boolean; text?: string }) {
  return (
    <div className={`feedback ${good ? "good" : "try"}`} role="status">
      {/* Cil reacts: happy on green, encouraging on amber. Picture only; the words and timing are as before. */}
      <Mascot mood={good ? "happy" : "encourage"} size={64} decorative className="feedback-cil" />
      <span className="feedback-ico" aria-hidden="true">{good ? <Icon.tick /> : <Icon.loop />}</span>
      <span>
        <b>{good ? "Bagus!" : tr("Not yet", "Belum lagi")}</b>
        <span className="feedback-sub">{text ?? (good ? tr("You read it well.", "Bacaan yang baik.") : tr("We will read it again tomorrow.", "Kita baca lagi esok."))}</span>
      </span>
    </div>
  );
}

/** The key word with the letter or syllable it starts with picked out: "ayam" with "a" highlighted. */
function KeyWord({ item, big }: { item: Item; big?: boolean }) {
  const kw = keyWordOf(item);
  const n = kw.toLowerCase().startsWith(item.text.toLowerCase()) ? item.text.length : 0;
  return (
    <span className={`key-word ${big ? "big" : ""}`}>
      {n > 0 && <span className="kw-lead">{kw.slice(0, n)}</span>}
      {kw.slice(n)}
    </span>
  );
}

function HearAgain({ onTap, disabled }: { onTap: () => void; disabled?: boolean }) {
  return (
    <button className="icon-btn hear-again" aria-label={tr("Hear it again", "Dengar lagi")} onClick={onTap} disabled={disabled}>
      <Icon.speaker />
    </button>
  );
}

// ---------- meet: see the letter, the picture and the key word; hear the word ----------

function Meet({ item, coach, onNext }: { item: Item; coach: boolean; onNext: () => void }) {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(250);
      if (coach) await sayPrompt("listen");
      if (alive.current) await sayItem(item.id, { key: true });
    })();
    return () => {
      alive.current = false;
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <div className="echo-item">
          <span className="echo-text">{item.text}</span>
          {item.emoji && <span className="ex-pic" aria-hidden="true">{item.emoji}</span>}
          <KeyWord item={item} />
        </div>
        <HearAgain onTap={() => void sayItem(item.id, { key: true })} />
      </div>
      <button className="btn big block go" onClick={() => { stopAudio(); onNext(); }} aria-label={t("next")}>
        {t("next")} <Icon.chev />
      </button>
    </div>
  );
}

// ---------- hear and pick: one tap ----------

export function Tap({ ex, item, rung, coach, onAnswer }: { ex: Exercise; item: Item; rung: Rung; coach: boolean; onAnswer: (right: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const alive = useRef(true);
  const options = ex.options ?? [];
  const kind = ex.kind;
  const isPick = kind === "pick";
  const isWord = kind === "picture" || kind === "hearWord";
  const rightOption = isPick ? item.id : item.text;
  const syl = rung.unit !== "letter";
  const prompt =
    kind === "hear" ? (syl ? "startSyl" : "start") :
    kind === "pick" ? (syl ? "whichSyl" : "which") :
    kind === "picture" ? "picture" :
    "hearWord";
  // What the voice says: the key word (hear), the word itself (hearWord), or the instruction (pick, picture).
  const sayIt = () => (kind === "hear" ? sayItem(item.id, { key: true }) : sayItem(item.id));
  const cue = () => (kind === "hear" || kind === "hearWord" ? sayIt() : sayPrompt(prompt));

  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(250);
      const speaks = kind === "hear" || kind === "hearWord";
      if (coach || !speaks) await sayPrompt(prompt);
      if (alive.current && speaks) await sayIt();
    })();
    return () => {
      alive.current = false;
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = async (o: string) => {
    if (picked) return;
    stopAudio();
    setPicked(o);
    const right = o === rightOption;
    if (right) {
      await sayPrompt("good");
      await sleep(500);
    } else {
      // Show the right one and say its word. The exercise comes back once at the end of the card.
      await sleep(300);
      if (alive.current) await (kind === "hear" || kind === "pick" ? sayItem(item.id, { key: true }) : sayItem(item.id));
      await sleep(900);
    }
    if (alive.current) onAnswer(right);
  };

  const label =
    prompt === "start" ? tr("What letter does it start with?", "Ia bermula dengan huruf apa?") :
    prompt === "startSyl" ? tr("What syllable does it start with?", "Ia bermula dengan suku kata apa?") :
    prompt === "which" ? tr("Which picture starts with this letter?", "Gambar mana yang bermula dengan huruf ini?") :
    prompt === "whichSyl" ? tr("Which picture starts with this syllable?", "Gambar mana yang bermula dengan suku kata ini?") :
    prompt === "picture" ? tr("Tap the word for this picture.", "Tekan perkataan untuk gambar ini.") :
    tr("Tap the word you hear.", "Tekan perkataan yang kamu dengar.");
  const feedback = isWord
    ? trf("This is {word}.", "Ini {word}.", { word: item.text })
    : syl
      ? trf("{word} starts with the syllable {start}.", "{word} bermula dengan suku kata {start}.", { word: keyWordOf(item), start: item.text })
      : trf("{word} starts with the letter {start}.", "{word} bermula dengan huruf {start}.", { word: keyWordOf(item), start: item.text });
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <div className="echo-item">
          {kind === "pick" ? (
            <span className="echo-text">{item.text}</span>
          ) : kind === "hearWord" ? null : (
            item.emoji && <span className="ex-pic" aria-hidden="true">{item.emoji}</span>
          )}
        </div>
        <HearAgain onTap={() => void cue()} disabled={!!picked} />
        <div className={`choices ${kind === "hear" && rung.unit === "letter" ? "letters" : ""} ${isPick ? "pics" : ""} ${isWord ? "wordset" : ""}`} role="group" aria-label={label}>
          {options.map((o) => {
            const it = isPick ? findItem(o)?.item : null;
            return (
              <button
                key={o}
                className={`choice ${isPick ? "pic" : ""} ${picked && o === rightOption ? "good" : picked === o ? "dim" : ""}`}
                onClick={() => void pick(o)}
                disabled={!!picked}
                aria-label={it ? keyWordOf(it) : o}
              >
                {it ? (
                  <>
                    <span className="choice-pic" aria-hidden="true">{it.emoji}</span>
                    <span className="choice-word">{keyWordOf(it)}</span>
                  </>
                ) : (
                  o
                )}
              </button>
            );
          })}
        </div>
      </div>
      {!picked && <p className="notice ex-caption">{label}</p>}
      {picked && <FeedbackStrip good={picked === rightOption} text={feedback} />}
    </div>
  );
}

// ---------- build: hear the word, tap its syllables in order ----------

function Build({ ex, item, coach, onAnswer }: { ex: Exercise; item: Item; coach: boolean; onAnswer: (right: boolean) => void }) {
  const tiles = ex.tiles ?? [];
  const need = syllablesFor(item, 0).length;
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(250);
      if (coach) await sayPrompt("build");
      if (alive.current) await sayItem(item.id);
    })();
    return () => {
      alive.current = false;
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = async (i: number) => {
    if (result !== null || chosen.includes(i)) return;
    const next = [...chosen, i];
    setChosen(next);
    if (next.length < need) return;
    const right = buildRight(item, next.map((j) => tiles[j]));
    setResult(right);
    stopAudio();
    if (right) {
      await sayPrompt("good");
      await sleep(500);
    } else {
      await sleep(300);
      if (alive.current) await sayItem(item.id);
      await sleep(900);
    }
    if (alive.current) onAnswer(right);
  };

  const label = tr("Put the syllables in order.", "Susun suku kata mengikut urutan.");
  const shown = result === false ? syllablesFor(item, 0).map((x) => x.toLowerCase()) : chosen.map((j) => tiles[j]);
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <div className="build-slots" aria-live="polite">
          {Array.from({ length: need }, (_, k) => (
            <button
              key={k}
              className={`slot-tile ${shown[k] ? "on" : ""} ${result === true ? "good" : result === false ? "try" : ""}`}
              onClick={() => result === null && setChosen((c) => c.slice(0, k))}
              disabled={result !== null || !shown[k]}
              aria-label={shown[k] ?? "_"}
            >
              {shown[k] ?? ""}
            </button>
          ))}
        </div>
        <HearAgain onTap={() => void sayItem(item.id)} disabled={result !== null} />
        <div className="choices wordset" role="group" aria-label={label}>
          {tiles.map((x, i) => (
            <button key={i} className={`choice ${chosen.includes(i) ? "dim" : ""}`} onClick={() => void tap(i)} disabled={result !== null || chosen.includes(i)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      {result === null && <p className="notice ex-caption">{label}</p>}
      {result !== null && <FeedbackStrip good={result} text={trf("This is {word}.", "Ini {word}.", { word: item.text })} />}
    </div>
  );
}

// ---------- say: say the key word (practice; never moves a review gap) ----------

type SayStep = "intro" | "ready" | "rec" | "check" | "heard" | "missed" | "moveOn";

export function Say({
  item,
  rung,
  engine,
  coach,
  onAnswer,
  onListenFail,
}: {
  item: Item;
  rung: Rung;
  engine: ListenEngine;
  coach: boolean;
  onAnswer: (right: boolean | null) => void;
  onListenFail: (why: "unavailable" | "mic") => void;
}) {
  const keyWord = useMemo(() => keyWordOf(item), [item]);
  const [step, setStep] = useState<SayStep>("intro");
  const [tries, setTries] = useState(0);
  const [heard, setHeard] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const recRef = useRef<Recorder | null>(null);
  const brRef = useRef<BrowserListener | null>(null);
  const stopping = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    (async () => {
      await sleep(250);
      if (coach) await sayPrompt("say");
      if (!alive.current) return;
      await sayItem(item.id, { key: true });
      if (alive.current) setStep("ready");
    })();
    return () => {
      alive.current = false;
      recRef.current?.cancel();
      brRef.current?.cancel();
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRec = async () => {
    stopAudio();
    stopping.current = false;
    setHeard(null);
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
      // The card skips the say steps once there is no listener; this one is skipped by the card too.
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
        // Never leave the child waiting: a listener that has not answered in 8 seconds counts as not heard.
        text = blob.size > 1000 ? await Promise.race([transcribe(blob, rung.id), sleep(8000).then(() => "")]) : "";
      } else if (brRef.current) {
        text = await brRef.current.stop();
      }
    } catch (e) {
      if (e instanceof ListenError) markListenDown();
    }
    if (!alive.current) return;
    // Forgiving on purpose: saying the key word is practice ("I am" counts for "ayam"; NEXT_BUILD D4, D5).
    if (saidWord(keyWord, text, keyAliasesFor(keyWord))) {
      setStep("heard");
      await sayPrompt("good");
      await sleep(500);
      if (alive.current) onAnswer(true);
      return;
    }
    setHeard(text.trim());
    if (tries === 0) {
      setTries(1);
      setStep("missed");
      await sayPrompt("again");
      if (!alive.current) return;
      await sayItem(item.id, { key: true });
      if (alive.current) setStep("ready");
      return;
    }
    // Second try still not clear: no mark against the child, and on to the next exercise.
    setStep("moveOn");
    await sleep(1600);
    if (alive.current) onAnswer(false);
  };

  // "Sebut: ayam" with the key word drawn by KeyWord: the sentence around it comes from the translated template.
  const sayParts = trf("Say: {word}", "Sebut: {word}", { word: "\u0001" }).split("\u0001");
  const caption =
    step === "rec" ? t("recording") :
    step === "check" ? t("checking") :
    step === "missed" ? tr("Not heard clearly yet. Listen, then say it once more.", "Belum didengar dengan jelas. Dengar, kemudian sebut sekali lagi.") :
    step === "moveOn" ? tr("Good try. On to the next one.", "Cubaan yang baik. Mari ke seterusnya.") :
    "";

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="read-card">
        <div className="echo-item">
          {item.emoji && <span className="ex-pic" aria-hidden="true">{item.emoji}</span>}
          <span className={`say-line ${step === "heard" ? "good" : step === "missed" || step === "moveOn" ? "try" : ""}`}>
            {sayParts[0]}
            <KeyWord item={item} big />
            {sayParts[1]}
            {step === "heard" && <span className="mark-inline" aria-hidden="true"><Icon.tick /></span>}
            {(step === "missed" || step === "moveOn") && <span className="mark-inline" aria-hidden="true"><Icon.loop /></span>}
          </span>
          {heard !== null && (step === "missed" || step === "moveOn" || (step === "ready" && tries > 0)) && (() => {
            // Only a Latin-letter transcript close to the key word is printed (heardLine). On "missed" the caption
            // below already says it was not heard clearly, so an unclear transcript adds no second line there.
            const h = heardLine([keyWord], heard, false);
            if (h.kind === "none" || (h.kind === "unclear" && step === "missed")) return null;
            return <p className="heard">{h.kind === "text" ? `${t("heard")}: “${h.text}”` : h.kind === "silent" ? tr("No voice heard. Hold the phone closer and speak a little louder.", "Tiada suara didengar. Dekatkan telefon dan bercakap lebih kuat sedikit.") : tr("Not heard clearly.", "Tidak didengar dengan jelas.")}</p>;
          })()}
        </div>
        <HearAgain onTap={() => void sayItem(item.id, { key: true })} disabled={step === "rec" || step === "check"} />
      </div>

      {(step === "intro" || step === "ready" || step === "rec") && (
        <div className="record-wrap">
          {step === "rec" && <Mascot mood="listen" size={64} decorative className="rec-cil" />}
          <button
            className={`record ${step === "rec" ? "on" : ""}`}
            aria-label={step === "rec" ? t("recording") : trf("Say: {word}", "Sebut: {word}", { word: keyWord })}
            onClick={() => (step === "rec" ? void stopRec() : void startRec())}
            disabled={step === "intro"}
            style={step === "rec" ? { transform: `scale(${1 + level * 0.12})` } : undefined}
          >
            {step === "rec" ? <Icon.stop /> : <Icon.mic />}
          </button>
          {step === "rec" && <p className="muted" style={{ fontWeight: 600 }}>{caption}</p>}
          {step !== "rec" && (
            <button className="btn plain small" onClick={() => { stopAudio(); onAnswer(null); }}>{tr("Skip", "Langkau")}</button>
          )}
        </div>
      )}
      {(step === "check" || step === "missed" || step === "moveOn") && <p className="notice ex-caption">{caption}</p>}
      {step === "heard" && <FeedbackStrip good text={trf("You said {word}.", "Kamu sebut {word}.", { word: keyWord })} />}
    </div>
  );
}

// ---------- the card: a queue of exercises ----------

export function Lesson({
  card,
  rung,
  engine,
  isNew,
  renderRead,
  onDone,
  onListenFail,
}: {
  card: Card;
  rung: Rung;
  engine: ListenEngine;
  /** Not read before this card: it is met first. Read once, when the card starts. */
  isNew: (itemId: string) => boolean;
  /** Word levels: the reading screen (ItemPlayer) for a "read" exercise. */
  renderRead?: (item: Item, coach: boolean, done: (r: ItemResult) => void) => ReactNode;
  onDone: (results: ItemResult[]) => void;
  onListenFail: (why: "unavailable" | "mic") => void;
}) {
  const [queue, setQueue] = useState<Exercise[]>(() => exercisesFor(card, { isNew, canListen: engine !== "none" }));
  const [idx, setIdx] = useState(0);
  const answers = useRef<Answer[]>([]);
  const reads = useRef(new Map<string, ItemResult>());
  const finished = useRef(false);
  const ex = queue[idx] as Exercise | undefined;

  // No listener any more (microphone refused mid-card): the say steps that are left are skipped.
  const skipSay = engine === "none";
  const nextIdx = (from: number, q: Exercise[]) => {
    let i = from + 1;
    while (i < q.length && skipSay && q[i].kind === "say") i++;
    return i;
  };
  useEffect(() => {
    if (ex && ex.kind === "say" && skipSay) setIdx((i) => nextIdx(i, queue));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex, skipSay]);

  useEffect(() => {
    if (ex || finished.current) return;
    finished.current = true;
    const results: ItemResult[] = [];
    for (const id of card.itemIds) {
      const o = outcomeFor(id, answers.current);
      if (!o) continue;
      // Word levels: the reading result (listener's marks, mode) with "first time" taken away by a wrong tap.
      const read = reads.current.get(id);
      results.push(read ? { ...read, good: o.good, firstTry: o.firstTry } : { itemId: id, rungId: rung.id, good: o.good, firstTry: o.firstTry, aiWords: 0, overrides: 0, questionWrong: false, mode: "echo" });
    }
    onDone(results);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex]);

  if (!ex) return null;
  const found = findItem(ex.itemId);
  if (!found) {
    queueMicrotask(() => setIdx((i) => nextIdx(i, queue)));
    return null;
  }

  const answer = (right: boolean | null) => {
    let q = queue;
    if (right !== null) {
      answers.current.push({ kind: ex.kind, itemId: ex.itemId, right });
      if (!right && isTap(ex.kind) && !ex.again) {
        // It comes back once at the end of the card, with the choices in new places.
        const options = ex.options ? [...ex.options.slice(1), ex.options[0]] : undefined;
        const tiles = ex.tiles ? [...ex.tiles.slice(1), ex.tiles[0]] : undefined;
        q = [...queue, { ...ex, again: true, options, tiles }];
        setQueue(q);
      }
    }
    setIdx(nextIdx(idx, q));
  };

  // Speak the instruction the first time each kind of exercise appears in this card.
  const coach = queue.findIndex((e) => e.kind === ex.kind) === idx;
  const k = `${idx}-${ex.kind}-${ex.itemId}-${engine}`;
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={idx} aria-label={`${idx + 1} / ${queue.length}`}>
        <i style={{ width: `${Math.max(4, Math.round((idx / queue.length) * 100))}%` }} />
      </div>
      {ex.kind === "read" && renderRead ? (
        <Fragment key={k}>
          {renderRead(found.item, coach, (r) => {
            reads.current.set(ex.itemId, r);
            answers.current.push({ kind: "read", itemId: ex.itemId, right: r.good, firstTry: r.firstTry });
            setIdx(nextIdx(idx, queue));
          })}
        </Fragment>
      ) : ex.kind === "build" ? (
        <Build key={k} ex={ex} item={found.item} coach={coach} onAnswer={answer} />
      ) : ex.kind === "meet" ? (
        <Meet key={k} item={found.item} coach={coach} onNext={() => answer(null)} />
      ) : ex.kind === "say" ? (
        skipSay ? null : <Say key={k} item={found.item} rung={rung} engine={engine} coach={coach} onAnswer={answer} onListenFail={onListenFail} />
      ) : (
        <Tap key={k} ex={ex} item={found.item} rung={rung} coach={coach} onAnswer={answer} />
      )}
    </div>
  );
}
