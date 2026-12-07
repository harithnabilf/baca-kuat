// The parent's note for tomorrow, in BM, English, Chinese or Tamil, with read aloud.
import { useEffect, useState } from "react";
import { findItem, type Lang, type Unit } from "../../shared/curriculum";
import { sanitizeLineInput, templateLine, withName } from "../../shared/line";
import { browserCanSpeak, ilmuForcedOff, playBlob, sayItem, speakBrowser, speakEngine } from "../engines";
import { t, uiLang } from "../i18n";
import { setState, today, updateProfile, useStore } from "../store";
import { Icon, Seg } from "../ui";

export interface LineData {
  read: number;
  firstTry: number;
  confusion: string | null;
  practice: string[];
  unit: Unit;
  streak: number;
}

const LANGS: { v: Lang; label: string }[] = [
  { v: "ms", label: "BM" },
  { v: "en", label: "English" },
  { v: "zh", label: "中文" },
  { v: "ta", label: "தமிழ்" },
];

export function ParentLine({ pid, input }: { pid: string; input: LineData }) {
  const profile = useStore((s) => s.profiles.find((p) => p.id === pid));
  const lineLang = useStore((s) => s.settings.lineLang);
  const [res, setRes] = useState<{ line: string; source: string; sig?: string; lang: Lang } | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const ui = uiLang();

  useEffect(() => {
    let off = false;
    setRes(null);
    (async () => {
      const body = { ...input, lang: lineLang };
      let out: { line: string; source: string; sig?: string; lang: Lang };
      try {
        if (ilmuForcedOff()) throw new Error("ilmu off");
        const r = await fetch("/api/line", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error(String(r.status));
        out = (await r.json()) as typeof out;
      } catch {
        const clean = sanitizeLineInput(body);
        out = { line: clean ? templateLine(clean) : "", source: "template", lang: lineLang };
      }
      if (off) return;
      setRes(out);
      updateProfile(pid, (p) => {
        p.lastLine = { text: out.line, lang: out.lang, source: out.source, day: today(), sig: out.sig };
      });
    })();
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineLang, pid]);

  if (!profile) return null;
  const text = res ? withName(res.line, profile.nick) : "";

  const readAloud = async () => {
    if (!res) return;
    setBusy(true);
    setSpeaking(true);
    try {
      if (res.lang !== "ta" && res.sig && speakEngine() === "ilmu") {
        const r = await fetch("/api/say-line", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: res.line, lang: res.lang, sig: res.sig, nick: profile.nick }),
        });
        if (r.ok) {
          setBusy(false);
          await playBlob(await r.blob());
          return;
        }
      }
      setBusy(false);
      await speakBrowser(text, res.lang, 0.95);
    } catch {
      setBusy(false);
      await speakBrowser(text, res.lang, 0.95);
    } finally {
      setSpeaking(false);
    }
  };

  const canSpeak = res && (res.lang !== "ta" || browserCanSpeak("ta"));

  return (
    <div className="stack">
      <Seg
        label={t("lineLanguage")}
        value={lineLang}
        options={LANGS}
        onChange={(v) => setState((s) => void (s.settings.lineLang = v))}
      />
      <p className="line-box" lang={res?.lang ?? lineLang} aria-live="polite">
        {res ? text : <span className="muted">{uiLang() === "en" ? "Writing the note…" : "Menulis nota…"}</span>}
      </p>
      {res && (
        <p className="tiny">
          {res.source === "ilmu" ? t("lineFromIlmu") : t("lineFromTemplate")}
          {res.lang === "ta" && !browserCanSpeak("ta") ? (ui === "en" ? " No Tamil voice on this phone." : " Tiada suara Tamil pada telefon ini.") : ""}
        </p>
      )}
      <div className="row wrap">
        {canSpeak && (
          <button className="btn secondary" disabled={!res || speaking} onClick={() => void readAloud()}>
            <span style={{ width: 22, height: 22, display: "inline-flex" }}><Icon.speaker /></span>
            {busy ? "…" : t("readAloud")}
          </button>
        )}
      </div>
      {input.practice.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>{t("practiseTomorrow")}</span>
          <div className="row wrap" style={{ gap: 8 }}>
            {input.practice.map((id) => {
              const it = findItem(id)?.item;
              if (!it) return null;
              return (
                <button key={id} className="pill" style={{ minHeight: 44, fontSize: 17, border: 0, cursor: "pointer" }} onClick={() => void sayItem(id, { speed: 0.8 })}>
                  <span style={{ width: 18, height: 18, display: "inline-flex" }}><Icon.speaker /></span> {it.text}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
