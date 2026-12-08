// Try it now on a first visit (owner, 8 Dec): the main feature first. The child says "ayam" into the mic and ILMU
// checks it, before any profile exists; nothing is saved from this screen. Then the name + picture form, then the
// 2-minute speaking check, then the score and the levels.
import { useEffect, useState } from "react";
import { rungs } from "../../shared/curriculum";
import { pickListenEngine, stopAudio, type ListenEngine } from "../engines";
import { t } from "../i18n";
import { getState } from "../store";
import { TopBar, navigate } from "../ui";
import { Say } from "./Lesson";

export function FirstTry() {
  const [engine, setEngine] = useState<ListenEngine | null>(null);
  const rung = rungs[0];
  const item = rung.items[0]; // "a" with its key word "ayam"
  const toForm = (wait = 0) => setTimeout(() => navigate("/app", true), wait);

  useEffect(() => {
    // Someone who already has a child has done this: send them on.
    if (getState().profiles.length) return void navigate("/app", true);
    pickListenEngine().then((e) => {
      // No listener at all: there is nothing to try here, so go straight to the name form.
      if (e === "none") toForm();
      else setEngine(e);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        {engine && (
          <Say
            item={item}
            rung={rung}
            engine={engine}
            coach
            // Right or not, the try is done: on to the name form, after the banner has had a moment.
            onAnswer={(right) => toForm(right ? 1200 : 400)}
            onListenFail={() => toForm()}
          />
        )}
      </main>
    </div>
  );
}
