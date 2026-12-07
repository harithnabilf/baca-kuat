// Parent area, behind a press-and-hold gate. Calm lists, plain sentences, no charts.
import { useState } from "react";
import { findConfusion, loc, rungs } from "../../shared/curriculum";
import { withName } from "../../shared/line";
import { canReadCount, dueCount, newToday } from "../../shared/scheduler";
import { t, uiLang, tr, trf } from "../i18n";
import {
  VOUCHERS,
  avatarEmoji,
  daysThisWeek,
  rungIdxOf,
  setState,
  streak,
  testDateActive,
  today,
  updateProfile,
  useStore,
  weekDays,
  weekNumber,
  weekStart,
  wipeAll,
  type Profile,
} from "../store";
import { Footer, HoldButton, Icon, Link, Seg, Toggle, TopBar, navigate } from "../ui";

const GATE_KEY = "bk:parent-ok";

function gateOpen(): boolean {
  const v = Number(sessionStorage.getItem(GATE_KEY) ?? "0");
  return Date.now() - v < 15 * 60_000;
}

export function ParentArea() {
  const [nudge, setNudge] = useState(false);
  const [open, setOpen] = useState(gateOpen());
  useStore((s) => s.settings.ui);
  if (!open) {
    return (
      <div className="shell">
        <TopBar back="/app" title={t("parentArea")} />
        <main className="main">
          <div className="gate">
            <h1 className="headline">{t("parentArea")}</h1>
            <HoldButton
              label={t("holdToEnter")}
              onNudge={() => {
                setNudge(false);
                setTimeout(() => setNudge(true), 30);
              }}
              onDone={() => {
                sessionStorage.setItem(GATE_KEY, String(Date.now()));
                setOpen(true);
              }}
            />
            <p className={`muted hold-hint ${nudge ? "nudge" : ""}`} aria-live="polite">
              {nudge ? (tr("Keep your finger on the lock until the ring is full.", "Tahan jari pada kunci sehingga bulatan penuh.")) : t("holdToEnter")}
            </p>
          </div>
        </main>
      </div>
    );
  }
  return <ParentHome />;
}

const DAY_LETTERS: Record<string, string[]> = {
  ms: ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

function ParentHome() {
  const profiles = useStore((s) => s.profiles);
  const settings = useStore((s) => s.settings);
  const lang = uiLang();
  const day = today();
  const testDate = testDateActive();

  // Family rewards: days in this week when any child finished a session.
  const familyDays = [...new Set(profiles.flatMap((p) => p.days))];
  const weekCount = daysThisWeek(familyDays, day);
  const unlocked = weekCount >= 5;
  const voucher = VOUCHERS[weekNumber(day) % VOUCHERS.length];
  const pastWeeks = [...new Set(familyDays.map((d) => weekStart(d)))]
    .filter((w) => w !== weekStart(day) && daysThisWeek(familyDays, w) >= 5)
    .sort()
    .reverse();

  return (
    <div className="shell">
      <TopBar back="/app" title={t("parentArea")} />
      <main className="main stack-lg">
        {testDate && (
          <p className="pill" style={{ alignSelf: "flex-start" }}>
            {tr("Test date", "Tarikh ujian")}: {testDate} · <a href="?today=clear">{tr("clear", "padam")}</a>
          </p>
        )}

        {profiles.length === 0 && (
          <div className="card stack">
            <p>{t("noSessions")}</p>
            <Link to="/app/baru" className="btn">{t("addChild")}</Link>
          </div>
        )}

        {profiles.map((p) => (
          <ChildCard key={p.id} p={p} />
        ))}

        {profiles.length > 0 && profiles.length < 4 && (
          <Link to="/app/baru" className="btn secondary" >＋ {t("addChild")}</Link>
        )}

        <section className="stack">
          <h2 className="title">{t("rewards")}</h2>
          <p className="muted body-text">{t("vouchersIntro")}</p>
          <div className="card stack">
            <div className="row between">
              <span style={{ fontWeight: 600 }}>{t("thisWeek")}</span>
              <span className="pill">{Math.min(weekCount, 5)} / 5 {t("daysThisWeek")}</span>
            </div>
            <div className={`voucher ${unlocked ? "unlocked" : ""}`}>
              <span className="v-emoji" aria-hidden="true">{unlocked ? voucher.emoji : "🔒"}</span>
              <span className="stack grow" style={{ gap: 4 }}>
                <span className="tag-planned" style={{ alignSelf: "flex-start" }}>Contoh</span>
                <span style={{ fontWeight: 600 }}>{tr(voucher.en, voucher.ms)}</span>
                <span className="small muted">
                  {unlocked ? `${t("unlocked")} · ${tr("made-up example, not a real offer", "contoh rekaan, bukan tawaran sebenar")}` : `${5 - weekCount} ${t("daysToGo")}`}
                </span>
              </span>
            </div>
            {pastWeeks.length > 0 && (
              <p className="small muted">
                {tr("Earlier weeks unlocked", "Minggu lepas yang dibuka")}: {pastWeeks.length}
              </p>
            )}
          </div>
          <p className="small muted body-text">{t("vouchersIdea")}</p>
        </section>

        <section className="stack">
          <h2 className="title">{t("settings")}</h2>
          <div className="list">
            <div className="list-row" style={{ flexWrap: "wrap", cursor: "default" }}>
              <span className="grow">{t("theme")}</span>
              <Seg
                label={t("theme")}
                value={settings.theme}
                options={[
                  { v: "system", label: t("themeSystem") },
                  { v: "light", label: t("themeLight") },
                  { v: "dark", label: t("themeDark") },
                ]}
                onChange={(v) => setState((s) => void (s.settings.theme = v))}
              />
            </div>
            <div className="list-row" style={{ cursor: "default" }}>
              <span className="grow">{t("uiLanguage")}</span>
              <Seg
                label={t("uiLanguage")}
                value={settings.ui}
                options={[
                  { v: "ms", label: "Bahasa Melayu" },
                  { v: "en", label: "English" },
                ]}
                onChange={(v) => setState((s) => void (s.settings.ui = v))}
              />
            </div>
            <div className="list-row" style={{ flexWrap: "wrap", cursor: "default" }}>
              <span className="grow">{t("lineLanguage")}</span>
              <Seg
                label={t("lineLanguage")}
                value={settings.lineLang}
                options={[
                  { v: "ms", label: "Bahasa Melayu" },
                  { v: "en", label: "English" },
                  { v: "zh", label: "中文" },
                  { v: "ta", label: "தமிழ்" },
                ]}
                onChange={(v) => setState((s) => void (s.settings.lineLang = v))}
              />
            </div>
            <div className="list-row" style={{ cursor: "default" }}>
              <span className="grow stack" style={{ gap: 2 }}>
                <span>{t("learningMalay")}</span>
                <span className="small muted">{t("learningMalayHint")}</span>
              </span>
              <Toggle label={t("learningMalay")} checked={settings.learningMalay} onChange={(v) => setState((s) => void (s.settings.learningMalay = v))} />
            </div>
            <div className="list-row" style={{ cursor: "default" }}>
              <span className="grow stack" style={{ gap: 2 }}>
                <span>{tr("Spoken instructions", "Arahan bersuara")}</span>
                <span className="small muted">{tr("The app says \"Tekan dan baca\", \"Bagus!\" and \"Cuba lagi\" aloud, so a child who cannot read yet can carry on alone.", "Aplikasi menyebut \"Tekan dan baca\", \"Bagus!\" dan \"Cuba lagi\", supaya anak yang belum boleh membaca boleh teruskan sendiri.")}</span>
              </span>
              <Toggle label={tr("Spoken instructions", "Arahan bersuara")} checked={!settings.mutePrompts} onChange={(v) => setState((s) => void (s.settings.mutePrompts = !v))} />
            </div>
          </div>
          {settings.learningMalay && (
            <p className="small muted">{tr("In this mode there are no stickers; stars and the ladder stay.", "Dalam mod ini tiada pelekat; bintang dan tahap kekal.")}</p>
          )}
          <p className="small muted body-text">
            {tr("Add to home screen: on Android, open the Chrome menu (⋮) and tap Add to Home screen. On iPhone, tap Share in Safari, then Add to Home Screen. The app still needs the internet, because the listening runs on ILMU's servers.", "Tambah ke skrin utama: di Android, buka menu Chrome (⋮) dan tekan Tambah ke skrin utama. Di iPhone, tekan Kongsi dalam Safari, kemudian Tambah ke Skrin Utama. Aplikasi masih perlukan internet kerana pendengaran berlaku di pelayan ILMU.")}
          </p>
        </section>

        <section className="stack">
          <button
            className="btn plain"
            style={{ color: "var(--try)" }}
            onClick={async () => {
              if (!window.confirm(t("deleteConfirm"))) return;
              await Promise.all(
                profiles
                  .filter((p) => p.classCode)
                  .map((p) =>
                    fetch(`/api/class/${encodeURIComponent(p.classCode!)}/progress`, {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({ childId: p.id, delete: true }),
                    }).catch(() => {}),
                  ),
              );
              wipeAll();
              sessionStorage.removeItem(GATE_KEY);
              navigate("/", true);
            }}
          >
            {t("deleteAll")}
          </button>
          <p className="tiny">{tr("No audio is ever stored. This removes nicknames, progress and class records.", "Tiada rakaman suara pernah disimpan. Ini memadam nama panggilan, kemajuan dan rekod kelas.")}</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function ChildCard({ p }: { p: Profile }) {
  const lang = uiLang();
  const day = today();
  const week = weekDays(day);
  const st = streak(p.days, day);
  const cur = rungIdxOf(p);
  const rung = rungs[cur];
  const weekMinutes = p.sessions.filter((s) => week.includes(s.day)).reduce((n, s) => n + s.minutes, 0);
  const recent = p.sessions.slice(-7);
  const conf: Record<string, number> = {};
  for (const s of recent) if (s.confusion) conf[s.confusion] = (conf[s.confusion] ?? 0) + 1;
  const topId = Object.entries(conf).sort((a, b) => b[1] - a[1])[0]?.[0];
  const top = topId ? findConfusion(topId) : undefined;
  const marked = !!p.parentMarked?.[rung.id];
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const join = async () => {
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 6) {
      setMsg(tr("The code has 6 characters.", "Kod ada 6 aksara."));
      return;
    }
    try {
      const r = await fetch(`/api/class/${c}`);
      if (!r.ok) {
        setMsg(tr("No class with that code.", "Tiada kelas dengan kod itu."));
        return;
      }
      const j = (await r.json()) as { name?: string };
      updateProfile(p.id, (x) => {
        x.classCode = c;
        x.className = j.name;
      });
      await fetch(`/api/class/${c}/progress`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          childId: p.id,
          nick: p.nick,
          avatar: p.avatar,
          rung: p.rungId,
          minutes: p.minutes,
          sessions: p.sessions.length,
          mastered: canReadCount(p.boxes),
          confusions: p.confusions,
          lastDay: p.days[p.days.length - 1] ?? "",
        }),
      });
      setMsg("");
      setCode("");
    } catch {
      setMsg(t("networkError"));
    }
  };

  const leave = async () => {
    if (!p.classCode) return;
    await fetch(`/api/class/${encodeURIComponent(p.classCode)}/progress`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ childId: p.id, delete: true }),
    }).catch(() => {});
    updateProfile(p.id, (x) => {
      delete x.classCode;
      delete x.className;
    });
  };

  return (
    <section className="card stack" aria-label={p.nick}>
      <div className="row">
        <span className="avatar">{avatarEmoji(p.avatar)}</span>
        <div className="grow stack" style={{ gap: 2 }}>
          <span className="title">{p.nick}</span>
          <span className="small muted">
            🔥 {st.count} {t("streakDays")} · {weekMinutes} {lang === "en" ? (weekMinutes === 1 ? "minute" : "minutes") : "minit"} · {tr("words your child can read", "perkataan yang anak boleh baca")}: {canReadCount(p.boxes)}
          </span>
        </div>
        <button className="btn ghost" onClick={() => navigate(`/app/c/${p.id}`)} aria-label={`${t("readNow")} ${p.nick}`}>
          {t("read")}
        </button>
      </div>

      <p className="small">
        {trf("Today: {fresh} new, {due} due for review (spaced like Anki). Words your child can read: {read}.", "Hari ini: {fresh} baharu, {due} perlu diulang (dijarakkan seperti Anki). Perkataan yang anak boleh baca: {read}.", { fresh: newToday(p.boxes, day), due: dueCount(p.boxes, day), read: canReadCount(p.boxes) })}
      </p>

      <div className="week" aria-label={t("thisWeek")}>
        {week.map((d, i) => {
          const on = p.days.includes(d);
          const rest = st.restDays.includes(d);
          return (
            <span key={d} className={`d ${d === day ? "today" : ""}`}>
              <i className={on ? "on" : rest ? "rest" : ""} aria-label={on ? "✓" : rest ? t("restDay") : ""}>{on ? "✓" : ""}</i>
              {(DAY_LETTERS[lang] ?? DAY_LETTERS.ms)[i]}
            </span>
          );
        })}
      </div>
      <p className="tiny">{t("streakNote")}</p>

      <div className="list" style={{ background: "var(--bg)" }}>
        <div className="list-row" style={{ cursor: "default" }}>
          <span className="grow stack" style={{ gap: 2 }}>
            <span className="small muted">{t("rungNow")}</span>
            <span style={{ fontWeight: 600 }}>{cur + 1}. {loc(rung.name, lang)}</span>
          </span>
          <button className="icon-btn filled" aria-label={t("moveDown")} disabled={cur === 0} onClick={() => updateProfile(p.id, (x) => void (x.rungId = rungs[Math.max(0, cur - 1)].id))}>
            −
          </button>
          <button className="icon-btn filled" aria-label={t("moveUp")} disabled={cur === rungs.length - 1} onClick={() => updateProfile(p.id, (x) => void (x.rungId = rungs[Math.min(rungs.length - 1, cur + 1)].id))}>
            ＋
          </button>
        </div>
        {p.markHint && rung.mode === "listen" && !marked && (
          <p className="small muted">
            {tr("You changed many of the AI's marks last time. If the listener often mishears your child, you can mark this level yourself below.", "Anda banyak menukar tanda AI kali lalu. Jika AI kerap salah dengar suara anak, anda boleh tanda sendiri tahap ini di bawah.")}{" "}
            <button className="link-btn" onClick={() => updateProfile(p.id, (x) => void delete x.markHint)}>{tr("OK", "Baik")}</button>
          </p>
        )}
        {rung.mode === "listen" && (
          <div className="list-row" style={{ cursor: "default" }}>
            <span className="grow stack" style={{ gap: 2 }}>
              <span>{tr("Let the parent mark this level", "Biar ibu bapa yang tanda tahap ini")}</span>
              <span className="small muted">{tr("Off by default. When on, the AI does not listen and you tap right or try again.", "Tutup secara lalai. Jika dibuka, AI tidak mendengar dan anda tekan betul atau cuba lagi.")}</span>
            </span>
            <Toggle
              label="parent marks"
              checked={marked}
              onChange={(v) => updateProfile(p.id, (x) => void (x.parentMarked = { ...(x.parentMarked ?? {}), [rung.id]: v }))}
            />
          </div>
        )}
        {top && (
          <div className="list-row" style={{ cursor: "default" }}>
            <span className="grow stack" style={{ gap: 2 }}>
              <span className="small muted">{t("topConfusion")}</span>
              <span style={{ fontWeight: 600 }}>{loc(top.label, lang)}</span>
              {top.tip && <span className="small">{loc(top.tip, lang)}</span>}
            </span>
          </div>
        )}
        {p.lastLine && (
          <div className="list-row" style={{ cursor: "default" }}>
            <span className="grow stack" style={{ gap: 2 }}>
              <span className="small muted">{t("lastLine")} · {new Date(p.lastLine.day + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "ms-MY", { day: "numeric", month: "long" })}</span>
              <span lang={p.lastLine.lang}>{withName(p.lastLine.text, p.nick)}</span>
            </span>
          </div>
        )}
      </div>

      <div className="stack" style={{ gap: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 15 }}>{t("classCode")}</span>
        {p.classCode ? (
          <div className="row wrap">
            <span className="pill">{t("joined")}: {p.className ?? ""} · {p.classCode}</span>
            <button className="btn ghost" onClick={() => void leave()}>{t("leave")}</button>
          </div>
        ) : (
          <>
            <div className="row">
              <input
                className="text grow"
                style={{ minWidth: 0, textTransform: "uppercase", letterSpacing: "0.12em" }}
                value={code}
                maxLength={6}
                placeholder="ABC234"
                aria-label={t("classCode")}
                autoCapitalize="characters"
                autoComplete="off"
                onChange={(e) => setCode(e.target.value)}
              />
              <button className="btn" onClick={() => void join()}>{t("join")}</button>
            </div>
            <span className="tiny">{t("classCodeHint")}</span>
          </>
        )}
        {msg && <span className="small" style={{ color: "var(--try)" }}>{msg}</span>}
      </div>

      <button
        className="btn ghost"
        style={{ alignSelf: "flex-start", color: "var(--text-2)" }}
        onClick={() => {
          if (!window.confirm(`${t("removeProfile")}: ${p.nick}?`)) return;
          if (p.classCode)
            void fetch(`/api/class/${encodeURIComponent(p.classCode)}/progress`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ childId: p.id, delete: true }),
            }).catch(() => {});
          setState((s) => void (s.profiles = s.profiles.filter((x) => x.id !== p.id)));
        }}
      >
        <span style={{ width: 18, height: 18, display: "inline-flex" }}><Icon.close /></span> {t("removeProfile")}
      </button>
    </section>
  );
}
