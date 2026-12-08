import { useState } from "react";
import { loc, plainSkill, rungs } from "../../shared/curriculum";
import { dueCount } from "../../shared/scheduler";
import { pathFor } from "../../shared/path";
import { storyReady } from "../../shared/story";
import { t, uiLang, tr, trf } from "../i18n";
import { STICKERS, avatarEmoji, rungIdxOf, streak, today, updateProfile, useStore } from "../store";
import { Footer, Icon, Link, TopBar, navigate } from "../ui";
import { Mascot } from "../mascot";

function useProfile(pid: string) {
  return useStore((s) => s.profiles.find((p) => p.id === pid));
}

export function Missing() {
  return (
    <div className="shell">
      <TopBar title={t("appName")} back="/app" />
      <main className="main stack center" style={{ alignItems: "center", marginTop: 48 }}>
        <p className="muted">—</p>
        <Link to="/app" className="btn">{t("whoReads")}</Link>
      </main>
    </div>
  );
}

export function ChildHome({ pid }: { pid: string }) {
  const p = useProfile(pid);
  useStore((s) => s.settings.ui);
  if (!p) return <Missing />;
  const cur = rungIdxOf(p);
  const st = streak(p.days, today());
  const lang = uiLang();
  const due = dueCount(p.boxes, today());
  return (
    <div className="shell">
      <TopBar
        back="/"
        title={p.nick}
        end={
          <Link to="/ibubapa" className="btn ghost parent-link" aria-label={t("parentArea")}>
            <Icon.people />
            <span>{tr("Parents", "Ibu bapa")}</span>
          </Link>
        }
      />
      <main className="main stack-lg">
        <div className="hero-child">
          <div className="stats">
            <span className="stat" aria-label={`${p.stars} ${t("stars")}`}>
              <span className="star-ico"><Icon.star /></span>
              {p.stars} <span className="stat-l">{t("stars")}</span>
            </span>
            <span className="stat" aria-label={`${st.count} ${t("streakDays")}`}><span className="flame" aria-hidden="true">🔥</span> {st.count} <span className="stat-l">{t("streakDays")}</span></span>
            <Link to={`/app/c/${pid}/album`} className="stat" aria-label={t("album")}>
              📒 {p.stickers.length} <span className="stat-l">{tr("stickers", "pelekat")}</span>
            </Link>
          </div>
          <span className="avatar lg">{avatarEmoji(p.avatar)}</span>
          <button className="btn big" style={{ minWidth: 220, minHeight: 72, fontSize: 24 }} onClick={() => navigate(`/app/c/${pid}/baca`)}>
            {t("readNow")}
          </button>
          <p className="tiny">{loc(rungs[cur].name, lang)}</p>
          <button
            className="btn review-btn"
            disabled={due === 0}
            onClick={() => navigate(`/app/c/${pid}/baca?review=1`)}
            aria-label={trf("Review: {n}", "Ulang kaji: {n}", { n: due })}
          >
            <Icon.loop /> {trf("Review: {n}", "Ulang kaji: {n}", { n: due })}
          </button>
          {storyReady(p.boxes) && (
            <button className="btn review-btn" onClick={() => navigate(`/app/c/${pid}/cerita`)} aria-label={tr("My story", "Cerita saya")}>
              📖 {tr("My story", "Cerita saya")}
            </button>
          )}
          {due > 0 && (
            <p className="tiny" style={{ marginTop: -8 }}>
              {tr("Due today. Like Anki, a card read right comes back after a longer gap each time.", "Untuk ulang kaji hari ini. Seperti Anki, kad yang dibaca betul kembali selepas jarak yang lebih panjang setiap kali.")}
            </p>
          )}
          {/* For the parent, out of the child's way, in one quiet note. */}
          <div className="home-note">
            <p>{tr("Parents and teachers: sit nearby and keep your child focused. The AI does the listening.", "Ibu bapa dan guru: duduk berdekatan dan pastikan anak fokus. AI yang mendengar.")}</p>
            <p>
              {tr("Can already read?", "Sudah boleh membaca?")}{" "}
              <Link to={`/app/c/${pid}/semak`}>{tr("Quick check (2 minutes)", "Semakan ringkas (2 minit)")}</Link> ·{" "}
              <Link to={`/app/c/${pid}/mula`}>{tr("Pick a level", "Pilih tahap")}</Link>
            </p>
          </div>
        </div>

        <section className="stack">
          <h2 className="title">{t("ladder")}</h2>
          <Path pid={pid} />
        </section>
      </main>
      <Footer />
    </div>
  );
}

// Zig-zag offsets for the path's nodes, in px.
const ZIG = [0, 44, 64, 44, 0, -44, -64, -44];

/**
 * The levels as a path. The child's level shows one node per lesson (a new card): done ones ticked, "Mula" on
 * the next, later ones locked. Levels below fold to one line each and open to show their nodes when tapped
 * (owner, 8 Dec); a node starts that level. Levels above are locked.
 */
function Path({ pid }: { pid: string }) {
  const p = useProfile(pid)!;
  const lang = uiLang();
  const cur = rungIdxOf(p);
  const units = pathFor(p.boxes, cur);
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const start = (id: string) => navigate(`/app/c/${pid}/baca?rung=${encodeURIComponent(id)}`);
  const toggle = (id: string) =>
    setOpened((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <div className="path">
      {units.map((u) => {
        // The child's level always shows its nodes, even when every lesson is done but the level is not passed yet.
        const current = u.index === cur;
        const open = current || opened.has(u.rung.id);
        const doneCount = u.nodes.filter((n) => n === "done").length;
        const head = (
          <>
            <span className="path-num">{u.passed ? "✓" : u.locked ? <Icon.lock /> : u.index + 1}</span>
            <span className="grow">{loc(u.rung.name, lang)}</span>
            {!u.locked && !current && <span className="small muted">{doneCount}/{u.nodes.length}</span>}
            {!u.locked && !current && <span className={`path-chev ${open ? "up" : ""}`} aria-hidden="true"><Icon.chev /></span>}
          </>
        );
        return (
          <div key={u.rung.id} className="path-unit">
            {current ? (
              <p className="path-head">{head}</p>
            ) : (
              <button className={`path-line ${u.locked ? "locked" : ""}`} disabled={u.locked} aria-expanded={open} onClick={() => toggle(u.rung.id)}>
                {head}
              </button>
            )}
            {open && (
              <div className="path-nodes">
                {u.nodes.map((st, k) => (
                  <button
                    key={k}
                    className={`path-node ${st}`}
                    style={{ "--x": `${ZIG[k % ZIG.length]}px` } as React.CSSProperties}
                    disabled={st === "locked"}
                    onClick={() => start(u.rung.id)}
                    aria-label={`${loc(u.rung.name, lang)} ${k + 1}${st === "done" ? " ✓" : st === "current" ? `, ${tr("Start", "Mula")}` : ""}`}
                  >
                    {st === "done" ? <Icon.star /> : st === "current" ? <Icon.star /> : st === "locked" ? <Icon.lock /> : k + 1}
                    {st === "current" && <span className="path-start">{tr("Start", "Mula")}</span>}
                    {st === "current" && (
                      <span className={`path-cil ${ZIG[k % ZIG.length] > 0 ? "left" : "right"}`}>
                        <Mascot mood="idle" size={64} decorative />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** All the levels in order, as one list. `mark` is the level the check found, shown as the place to start. */
export function LevelList({ mark, onPick }: { mark?: string; onPick: (rungId: string) => void }) {
  const lang = uiLang();
  return (
    <div className="list">
      {rungs.map((r, i) => (
        <button key={r.id} className={`list-row ${r.id === mark ? "level-mark" : ""}`} onClick={() => onPick(r.id)}>
          <span className="path-num">{i + 1}</span>
          <span className="grow stack" style={{ gap: 2 }}>
            <span style={{ fontWeight: 800 }}>{loc(r.name, lang)}</span>
            <span className="small muted">{plainSkill(loc(r.skill, lang))}</span>
          </span>
          {r.id === mark ? <span className="level-start">{tr("Start", "Mula")}</span> : <span className="chev"><Icon.chev /></span>}
        </button>
      ))}
    </div>
  );
}

export function StartChoice({ pid }: { pid: string }) {
  const p = useProfile(pid);
  useStore((s) => s.settings.ui);
  if (!p) return <Missing />;
  const lang = uiLang();
  return (
    <div className="shell">
      <TopBar back={`/app/c/${pid}`} title={p.nick} />
      <main className="main stack-lg">
        <h1 className="headline" style={{ marginTop: 8 }}>{t("howStart")}</h1>
        <button className="card white stack" style={{ textAlign: "left", cursor: "pointer", border: "2px solid var(--accent)" }} onClick={() => navigate(`/app/c/${pid}/semak`)}>
          <span className="title">{t("placementTitle")}</span>
          <span className="muted">{t("placementBody")}</span>
        </button>
        <div className="stack">
          <h2 className="title">{t("pickMyself")}</h2>
          <LevelList
            onPick={(id) => {
              updateProfile(pid, (x) => {
                x.rungId = id;
                x.placed = true;
              });
              navigate(`/app/c/${pid}`, true);
            }}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function Album({ pid }: { pid: string }) {
  const p = useProfile(pid);
  useStore((s) => s.settings.ui);
  if (!p) return <Missing />;
  const lang = uiLang();
  const counts = new Map<string, number>();
  p.stickers.forEach((s) => counts.set(s.id, (counts.get(s.id) ?? 0) + 1));
  return (
    <div className="shell">
      <TopBar back={`/app/c/${pid}`} title={t("stickerAlbum")} />
      <main className="main stack-lg">
        {p.stickers.length === 0 && <p className="muted" style={{ textAlign: "center" }}>{t("emptyAlbum")}</p>}
        <p className="small muted" style={{ textAlign: "center" }}>{tr("One new sticker for the first session each day, and a big one for each level passed.", "Satu pelekat baharu untuk sesi pertama setiap hari, dan pelekat besar untuk setiap tahap yang lulus.")}</p>
        <div className="album">
          {STICKERS.map((s) => {
            const n = counts.get(s.id) ?? 0;
            return n ? (
              <div key={s.id} className="slot" title={tr(s.en, s.ms)}>
                <span>{s.emoji}</span>
                <small>{tr(s.en, s.ms)}{n > 1 ? ` ×${n}` : ""}</small>
              </div>
            ) : (
              <div key={s.id} className="slot empty" aria-label="?">?</div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
