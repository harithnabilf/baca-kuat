// Try it now on a first visit (owner, 8 Dec): the main feature first, before any profile exists. Five quick screens
// on the vowels, like a short lesson: say "ayam", hear a word and tap the letter it starts with, say that word, hear
// another, say it (three spoken, two heard). ILMU checks each spoken word. Nothing is saved from these screens.
// Then the name + picture form, then the 2-minute speaking check, then the score and the levels.
import { useEffect, useMemo, useState } from "react";
import { rungs } from "../../shared/curriculum";
import { exercisesFor, type Exercise } from "../../shared/lesson";
import { pickListenEngine, stopAudio, type ListenEngine } from "../engines";
import { t } from "../i18n";
import { getState } from "../store";
import { TopBar, navigate } from "../ui";
import { Say, Tap } from "./Lesson";

export function FirstTry() {
  const [engine, setEngine] = useState<ListenEngine | null>(null);
  const [noMic, setNoMic] = useState(false);
  const [idx, setIdx] = useState(0);
  const rung = rungs[0];
  const [a, i, u] = rung.items; // ayam, ikan, ubi
  const steps = useMemo<Exercise[]>(() => {
    // The "hear" screens come from the lesson planner itself (a placement card on the vowels gives hear-and-tap only).
    const [hearI, hearU] = exercisesFor({ kind: "placement", rungId: rung.id, itemIds: [i.id, u.id] }, { isNew: () => false, canListen: true });
    return [{ kind: "say", itemId: a.id }, hearI, { kind: "say", itemId: i.id }, hearU, { kind: "say", itemId: u.id }];
  }, [rung, a, i, u]);
  // Without a microphone the spoken screens are skipped; the two tap screens still run.
  const shown = noMic ? steps.filter((s) => s.kind !== "say") : steps;
  const toForm = () => navigate("/app", true);

  useEffect(() => {
    // Someone who already has a child has done this: send them on.
    if (getState().profiles.length) return void navigate("/app", true);
    pickListenEngine().then((e) => {
      if (e === "none") setNoMic(true);
      setEngine(e);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (engine && idx >= shown.length) toForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, shown.length, engine]);

  const next = (wait: number) => setTimeout(() => setIdx((n) => n + 1), wait);
  const ex = shown[idx];
  const item = ex && rung.items.find((x) => x.id === ex.itemId);

  return (
    <div className="shell">
      <TopBar
        back={() => {
          stopAudio();
          navigate("/");
        }}
        title={t("tryNow")}
      />
      <main className="main session">
        <div className="stack" style={{ gap: 16 }}>
          <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={shown.length} aria-valuenow={idx} aria-label={`${Math.min(idx + 1, shown.length)} / ${shown.length}`}>
            <i style={{ width: `${Math.max(4, Math.round((idx / shown.length) * 100))}%` }} />
          </div>
          {engine && ex && item && (ex.kind === "say" ? (
            <Say
              key={`say-${idx}`}
              item={item}
              rung={rung}
              engine={engine}
              coach={idx === 0}
              onAnswer={(right) => next(right ? 700 : 200)}
              onListenFail={() => {
                // The microphone was refused: keep the tap screens, drop the spoken ones from here on.
                const done = shown.slice(0, idx).filter((s) => s.kind !== "say").length;
                setNoMic(true);
                setIdx(done);
              }}
            />
          ) : (
            <Tap key={`tap-${idx}`} ex={ex} item={item} rung={rung} coach={idx === 1} onAnswer={() => next(0)} />
          ))}
        </div>
      </main>
    </div>
  );
}
