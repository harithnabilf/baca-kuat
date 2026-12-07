// "Cerita saya" (NEXT_BUILD slice 5): ILMU writes two or three short sentences from words this child has
// already read; the Worker checks every word against the app's own word list before the child sees it.
// The child reads it aloud and the listener marks it sentence by sentence (the passage reading screen).
// It earns a star and never moves a review gap. Only item ids leave the phone; the nickname never does.
import { useEffect, useMemo, useState } from "react";
import { registerItem } from "../../shared/curriculum";
import { childWords, fallbackStory, readWordIds, storyItem } from "../../shared/story";
import { pickListenEngine, stopAudio, type ListenEngine } from "../engines";
import { t, tr, trf } from "../i18n";
import { avatarEmoji, getState, updateProfile, useStore } from "../store";
import { TopBar, navigate } from "../ui";
import { Missing } from "./ChildHome";
import { ItemPlayer } from "./Session";

type Got = { sentences: string[]; ai: boolean };

export function Story({ pid }: { pid: string }) {
  const profile = useStore((s) => s.profiles.find((p) => p.id === pid));
  useStore((s) => s.settings.ui);
  const [got, setGot] = useState<Got | null>(null);
  const [engine, setEngine] = useState<ListenEngine | null>(null);
  const [reading, setReading] = useState(false);
  const [done, setDone] = useState(false);
  // The story as a made-up passage item, built once per story and made findable for the voice.
  const story = useMemo(() => {
    if (!got) return null;
    const x = storyItem(got.sentences);
    registerItem(x.item, x.rung);
    return x;
  }, [got]);

  useEffect(() => {
    const p = getState().profiles.find((x) => x.id === pid);
    if (!p) return;
    const ids = readWordIds(p.boxes);
    (async () => {
      setEngine(await pickListenEngine());
      try {
        const r = await fetch("/api/story", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids }) });
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as { sentences?: string[]; ai?: boolean };
        if (!j.sentences?.length) throw new Error("empty");
        setGot({ sentences: j.sentences, ai: !!j.ai });
      } catch {
        // No ILMU: a sentence from the app's own cards with one of the child's words, never called AI-written.
        setGot({ sentences: fallbackStory(childWords(ids)).sentences, ai: false });
      }
    })();
    return () => stopAudio();
  }, [pid]);

  if (!profile) return <Missing />;
  const header = <TopBar back={() => { stopAudio(); navigate(`/app/c/${pid}`); }} title={<span className="row" style={{ justifyContent: "center", gap: 8 }}><span className="avatar sm">{avatarEmoji(profile.avatar)}</span>{tr("My story", "Cerita saya")}</span>} />;

  if (done) {
    return (
      <div className="shell">
        {header}
        <main className="main">
          <div className="celebrate">
            <div className="sticker-big">📖</div>
            <h1 className="headline">Bagus, {profile.nick}!</h1>
            <p className="muted">⭐ +1</p>
            <button className="btn big" onClick={() => navigate(`/app/c/${pid}`)}>{t("finish")}</button>
          </div>
        </main>
      </div>
    );
  }

  const note = got?.ai
    ? trf("ILMU wrote this story from words {name} has already read. Every word was checked against the app's word list.", "ILMU menulis cerita ini daripada perkataan yang {name} sudah baca. Setiap perkataan disemak dengan senarai perkataan aplikasi.", { name: profile.nick })
    : tr("A sentence from the app's own cards, with a word your child has read.", "Satu ayat daripada kad aplikasi sendiri, dengan perkataan yang anak anda sudah baca.");

  return (
    <div className="shell">
      {header}
      <main className="main session">
        {!got || !engine || !story ? (
          <p className="notice" style={{ marginTop: 64 }}>…</p>
        ) : reading ? (
          <ItemPlayer
            item={story.item}
            rung={story.rung}
            mode={engine === "none" ? "parent" : "listen"}
            engine={engine}
            coach
            onListenFail={(why) => setEngine(why === "mic" || engine !== "ilmu" ? "none" : "browser")}
            onDone={() => {
              // A star for reading it. Review gaps are not touched: the story is practice.
              updateProfile(pid, (p) => {
                p.stars += 1;
              });
              setDone(true);
            }}
          />
        ) : (
          <div className="stack" style={{ gap: 20 }}>
            <div className="read-card">
              <p className="story-text">{got.sentences.join(" ")}</p>
            </div>
            <button className="btn big block go" onClick={() => setReading(true)}>
              {tr("Read it aloud", "Baca dengan kuat")}
            </button>
            <p className="tiny" style={{ textAlign: "center" }}>{note}</p>
          </div>
        )}
        <div style={{ flex: 1 }} />
        {engine === "none" && <p className="tiny" style={{ textAlign: "center" }}>{t("engineNone")}</p>}
      </main>
    </div>
  );
}
