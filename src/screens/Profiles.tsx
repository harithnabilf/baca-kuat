import { useEffect, useState } from "react";
import { rungs } from "../../shared/curriculum";
import { t, uiLang, tr } from "../i18n";
import { AVATARS, avatarEmoji, getState, newId, setState, today, useStore } from "../store";
import { Footer, Icon, Link, TopBar, navigate } from "../ui";
import { LangToggle } from "./Landing";
import { Mascot } from "../mascot";

export function Profiles() {
  const profiles = useStore((s) => s.profiles);
  useStore((s) => s.settings.ui);
  // "Cuba sekarang" goes straight in (owner, 8 Dec): the first visit gets a ready-made profile, no form.
  if (!profiles.length) return <QuickStart />;
  return (
    <div className="shell">
      <TopBar
        title={t("appName")}
        end={
          <>
            <LangToggle />
            <Link to="/ibubapa" className="btn ghost parent-link" aria-label={t("parentArea")}>
            <Icon.people />
            <span>{tr("Parents", "Ibu bapa")}</span>
            </Link>
          </>
        }
      />
      <main className="main stack-lg">
        <Mascot mood="happy" size={88} className="profiles-cil" />
        <h1 className="headline" style={{ textAlign: "center", marginTop: -16 }}>{t("whoReads")}</h1>
        <div className="profile-grid">
          {profiles.map((p) => (
            <button key={p.id} className="profile-tile" onClick={() => navigate(`/app/c/${p.id}`)}>
              <span className="avatar lg">{avatarEmoji(p.avatar)}</span>
              {p.nick}
            </button>
          ))}
          {profiles.length < 4 && (
            <button className="profile-tile add" onClick={() => navigate("/app/baru")}>
              <span className="avatar lg" style={{ fontSize: 44 }}>＋</span>
              {t("addChild")}
            </button>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

/**
 * A first visit: make a profile called "Aina" with the cat picture and go straight into the first lesson of
 * level 1 (letters: taps and one forgiving "Sebut: ayam"). The parent can rename it; the 2-minute check and the
 * level chooser are linked from the child's home.
 */
function QuickStart() {
  useEffect(() => {
    if (getState().profiles.length) return navigate("/app", true);
    const id = addProfile("Aina", AVATARS[0].id);
    navigate(`/app/c/${id}/baca`, true);
  }, []);
  return null;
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
      placed: false,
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
    navigate(`/app/c/${id}/mula`, true);
  };
  return (
    <div className="shell">
      <TopBar title={t("newProfile")} back={first ? "/" : "/app"} end={<LangToggle />} />
      <main className="main stack-lg">
        {first && (
          <div className="stack center" style={{ alignItems: "center", textAlign: "center", marginTop: 8 }}>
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
              <div className="avatar-grid">
                {AVATARS.map((a) => (
                  <button key={a.id} className="avatar-pick" aria-pressed={avatar === a.id} aria-label={a.ms} onClick={() => setAvatar(a.id)}>
                    <span className="avatar">{a.emoji}</span>
                  </button>
                ))}
              </div>
            </div>
            <button className="btn big block" disabled={!clean} onClick={create}>
              {t("create")}
            </button>
            <p className="tiny" style={{ textAlign: "center" }}>{t("maxProfiles")}</p>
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
