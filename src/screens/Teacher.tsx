// Teacher: create a class (code + private link) and see each child's rung, minutes and confusions.
import { useEffect, useState } from "react";
import { findConfusion, findRung, loc, rungs } from "../../shared/curriculum";
import { t, uiLang } from "../i18n";
import { avatarEmoji, useStore } from "../store";
import { Footer, Link, TopBar, navigate } from "../ui";
import { LangToggle } from "./Landing";

interface Saved {
  code: string;
  token: string;
  name: string;
}

function savedClasses(): Saved[] {
  try {
    return JSON.parse(localStorage.getItem("bk:teacher") ?? "[]") as Saved[];
  } catch {
    return [];
  }
}

function saveClass(c: Saved) {
  const list = savedClasses().filter((x) => x.code !== c.code);
  list.unshift(c);
  localStorage.setItem("bk:teacher", JSON.stringify(list.slice(0, 10)));
}

export function TeacherHome() {
  useStore((s) => s.settings.ui);
  const lang = uiLang();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const mine = savedClasses();

  const create = async () => {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/class", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name.trim() }) });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as Saved;
      saveClass(j);
      navigate(`/guru/${j.code}#t=${j.token}`);
    } catch {
      setErr(t("networkError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell">
      <TopBar back="/" title={t("teacher")} end={<LangToggle />} />
      <main className="main stack-lg">
        <div className="stack">
          <h1 className="headline">{t("forTeachers")}</h1>
          <p className="muted body-text">
            {lang === "en"
              ? "Create a class and give the 6-character code to parents. When a child finishes a session at home, their nickname, level, minutes and most frequent confusions appear here. No audio and no full names are ever sent."
              : "Buat kelas dan beri kod 6 aksara kepada ibu bapa. Apabila anak habis satu sesi di rumah, nama panggilan, tahap, minit dan kekeliruan yang paling kerap muncul di sini. Tiada rakaman suara dan tiada nama penuh dihantar."}
          </p>
        </div>

        <section className="card stack">
          <h2 className="title">{t("createClass")}</h2>
          <label className="field">
            {t("className")}
            <input className="text" value={name} autoFocus maxLength={40} placeholder="1 Bestari" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !busy && void create()} />
          </label>
          <button className="btn big" disabled={busy} onClick={() => void create()}>{t("createClass")}</button>
          {err && <p className="small" style={{ color: "var(--try)" }}>{err}</p>}
        </section>

        {mine.length > 0 && (
          <section className="stack">
            <h2 className="title">{lang === "en" ? "Your classes on this device" : "Kelas anda pada peranti ini"}</h2>
            <div className="list">
              {mine.map((c) => (
                <button key={c.code} className="list-row" onClick={() => navigate(`/guru/${c.code}#t=${c.token}`)}>
                  <span className="grow">{c.name}</span>
                  <span className="pill">{c.code}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="muted small">
          {lang === "en" ? "Want to see what a class looks like with pupils first? " : "Mahu lihat rupa kelas yang sudah ada murid dahulu? "}
          <Link to="/guru/demo">{lang === "en" ? "See the demo class" : "Lihat kelas contoh"} →</Link>
        </p>
      </main>
      <Footer />
    </div>
  );
}

interface Child {
  id: string;
  nick: string;
  avatar: string;
  rung: string;
  minutes: number;
  sessions: number;
  mastered: number;
  confusions: Record<string, number>;
  lastDay: string;
  updated: number;
}

interface ClassData {
  code: string;
  name: string;
  demo?: boolean;
  children?: Child[] | number;
}

function constructOf(rungId: string): string {
  const r = findRung(rungId);
  const m = /(\d+)/.exec(loc(r?.skill, "ms"));
  return m && /konstruk/i.test(loc(r?.skill, "ms")) ? m[1] : "";
}

export function ClassView({ code: raw }: { code: string }) {
  useStore((s) => s.settings.ui);
  const lang = uiLang();
  const code = raw.toUpperCase() === "DEMO" ? "DEMO" : raw.toUpperCase();
  const token = new URLSearchParams(location.hash.slice(1)).get("t") ?? savedClasses().find((c) => c.code === code)?.token ?? "";
  const [data, setData] = useState<ClassData | null>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (token && code !== "DEMO") {
      const known = savedClasses().find((c) => c.code === code);
      if (!known) saveClass({ code, token, name: code });
    }
    fetch(`/api/class/${code}`, { headers: token ? { "x-teacher-token": token } : {} })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        setData((await r.json()) as ClassData);
      })
      .catch(() => setErr(lang === "en" ? "No class with that code." : "Tiada kelas dengan kod itu."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const children = Array.isArray(data?.children) ? (data!.children as Child[]) : null;
  const classConf: Record<string, number> = {};
  for (const c of children ?? []) for (const [k, v] of Object.entries(c.confusions ?? {})) classConf[k] = (classConf[k] ?? 0) + v;
  const topConf = Object.entries(classConf).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const link = `${location.origin}/guru/${code}#t=${token}`;

  return (
    <div className="shell">
      <TopBar back="/guru" title={data?.name ?? code} end={<LangToggle />} />
      <main className="main wide stack-lg">
        {err && <p className="muted">{err}</p>}
        {data && (
          <>
            <div className="stack">
              <div className="row wrap" style={{ gap: 10 }}>
                <h1 className="headline">{data.name}</h1>
                {data.demo && <span className="tag-planned">{t("sampleData")}</span>}
              </div>
              {data.demo ? (
                <p className="muted body-text">
                  {lang === "en"
                    ? "This is a demo class with made-up pupils, so anyone can see what a teacher sees. Create your own class on the previous page."
                    : "Ini kelas contoh dengan murid rekaan, supaya sesiapa boleh melihat apa yang guru lihat. Buat kelas anda sendiri di halaman sebelum ini."}
                </p>
              ) : (
                <div className="card stack">
                  <span className="small muted">{t("classCode")}</span>
                  <span className="code-big">{data.code}</span>
                  {token && (
                    <>
                      <span className="small muted">{t("privateLink")}</span>
                      <div className="row wrap">
                        <code style={{ fontSize: 13, wordBreak: "break-all" }}>{link}</code>
                        <button
                          className="btn ghost"
                          onClick={() => {
                            void navigator.clipboard?.writeText(link).then(() => setCopied(true));
                          }}
                        >
                          {copied ? t("copied") : t("copy")}
                        </button>
                      </div>
                      <span className="tiny">{t("privateLinkHint")}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {!children && (
              <p className="muted">
                {lang === "en"
                  ? `This class has ${data.children ?? 0} pupils. Open the private teacher link to see their progress.`
                  : `Kelas ini ada ${data.children ?? 0} murid. Buka pautan peribadi guru untuk melihat kemajuan.`}
              </p>
            )}

            {children && children.length === 0 && (
              <div className="stack" style={{ gap: 6 }}>
                <p className="muted">{t("noPupils")}</p>
                <p className="muted small">
                  {lang === "en" ? "Meanwhile, see what this page looks like with pupils: " : "Sementara itu, lihat rupa halaman ini apabila ada murid: "}
                  <Link to="/guru/demo">{lang === "en" ? "the demo class" : "kelas contoh"} →</Link>
                </p>
              </div>
            )}

            {children && topConf.length > 0 && (
              <section className="card stack">
                <h2 className="title">{lang === "en" ? "Most frequent confusions in the class" : "Kekeliruan paling kerap dalam kelas"}</h2>
                {topConf.map(([id, n]) => {
                  const c = findConfusion(id);
                  return (
                    <div key={id} className="stack" style={{ gap: 2 }}>
                      <span style={{ fontWeight: 600 }}>{loc(c?.label, lang) || id} <span className="muted small">· {n}</span></span>
                      {c?.tip && <span className="small muted">{loc(c.tip, lang)}</span>}
                    </div>
                  );
                })}
              </section>
            )}

            {children && children.length > 0 && (
              <section className="stack">
                <h2 className="title">{t("pupils")} · {children.length}</h2>
                <p className="tiny scroll-hint">{lang === "en" ? "Swipe the table sideways to see every column →" : "Leret jadual ke tepi untuk melihat semua lajur →"}</p>
                <div style={{ overflowX: "auto" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{lang === "en" ? "Pupil" : "Murid"}</th>
                        <th>{t("ladder")}</th>
                        <th>{lang === "en" ? "Minutes" : "Minit"}</th>
                        <th>{lang === "en" ? "Can read" : "Boleh baca"}</th>
                        <th>{t("topConfusion")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...children]
                        .sort((a, b) => a.nick.localeCompare(b.nick))
                        .map((c) => {
                          const r = findRung(c.rung);
                          const k = constructOf(c.rung);
                          const top = Object.entries(c.confusions ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0];
                          return (
                            <tr key={c.id}>
                              <td className="nw">
                                <span className="row" style={{ gap: 8 }}>
                                  <span className="avatar sm">{avatarEmoji(c.avatar)}</span>
                                  <span style={{ fontWeight: 600 }}>{c.nick}</span>
                                </span>
                              </td>
                              <td className="nw">
                                {r ? `${rungs.indexOf(r) + 1}. ${loc(r.name, lang)}` : c.rung}
                                {k && <span className="small muted"> · K{k}</span>}
                              </td>
                              <td>{c.minutes}</td>
                              <td>{c.mastered}</td>
                              <td>{top ? loc(findConfusion(top)?.label, lang) || top : "—"}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <p className="tiny">
                  {lang === "en"
                    ? "K = the skill number in that level's description. Practice only: this is not an assessment."
                    : "K = nombor kemahiran dalam keterangan tahap itu. Latihan sahaja: ini bukan penilaian."}
                </p>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
