import { useEffect, useState } from "react";
import { rungs } from "../../shared/curriculum";
import { t, uiLang, tr } from "../i18n";
import { AVATARS, avatarEmoji, getState, newId, setState, today, useStore } from "../store";
import { Footer, Icon, Link, TopBar, navigate } from "../ui";
import { LangToggle } from "./Landing";
import { ChildHome } from "./ChildHome";
import { Mascot } from "../mascot";

/**
 * One child per phone (owner, 8 Dec): /app is the name + picture form on a first visit, and that child's home after.
 * A browser that already holds several profiles uses the first one; nothing saved is deleted.
 */
export function Profiles() {
  const profiles = useStore((s) => s.profiles);
  useStore((s) => s.settings.ui);
  if (!profiles.length) return <NewProfile first />;
  return <ChildHome pid={profiles[0].id} />;
}

function addProfile(nick: string, avatar: string): string {
  const id = newId();
  setState((s) => {
    s.profiles.push({
      id,
      nick,
      avatar,
      created: today(),
      rungId: rungs[0].id,
      // Every level is open and the 2-minute check is optional (owner, 10 Dec), so a new child starts at level 1.
      placed: true,
      boxes: {},
      stars: 0,
      stickers: [],
      days: [],
      sessions: [],
      confusions: {},
      minutes: 0,
    });
  });
  return id;
}

export function NewProfile({ first }: { first?: boolean }) {
  useStore((s) => s.settings.ui);
  const count = useStore((s) => s.profiles.length);
  const [nick, setNick] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0].id);
  const clean = nick.replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 12);
  const full = count >= 4;
  const create = () => {
    if (!clean || full) return;
    const id = addProfile(clean, avatar);
    // Straight to the child's home and the levels, all open (owner, 10 Dec). The check stays one tap away there.
    navigate(`/app/c/${id}`, true);
  };
  return (
    <div className="shell">
      <TopBar title={t("newProfile")} back="/" end={<LangToggle />} />
      <main className="main stack-lg">
        {first && (
          <div className="stack center" style={{ alignItems: "center", textAlign: "center", marginTop: 8 }}>
            <Mascot mood="happy" size={96} />
            <h1 className="headline">{t("newProfile")}</h1>
            <p className="muted body-text">{t("tagline")}</p>
          </div>
        )}
        {full ? (
          <p className="muted">{t("maxProfiles")}</p>
        ) : (
          <>
            <label className="field">
              {t("nickname")}
              <input
                className="text"
                value={nick}
                autoFocus
                maxLength={12}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="done"
                onChange={(e) => setNick(e.target.value.slice(0, 12))}
                onKeyDown={(e) => e.key === "Enter" && create()}
                placeholder="Aina"
              />
              <span className="tiny" style={{ fontWeight: 400 }}>{t("nicknameHint")}</span>
            </label>
            <div className="stack">
              <span style={{ fontWeight: 600, fontSize: 15 }}>{t("pickAvatar")}</span>
              <div className="avatar-grid one-row">
                {AVATARS.slice(0, 5).map((a) => (
                  <button key={a.id} className="avatar-pick" aria-pressed={avatar === a.id} aria-label={a.ms} onClick={() => setAvatar(a.id)}>
                    <span className="avatar">{a.emoji}</span>
                  </button>
                ))}
              </div>
            </div>
            <button className="btn big block" disabled={!clean} onClick={create}>
              {t("start")}
            </button>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

export function profileOr404(pid: string) {
  return getState().profiles.find((p) => p.id === pid);
}
