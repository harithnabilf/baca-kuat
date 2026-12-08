// Small shared pieces: routing, top bar, footer, icons, controls.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { t } from "./i18n";

// ---------- router ----------

const routeListeners = new Set<() => void>();
export function navigate(to: string, replace = false) {
  if (replace) history.replaceState(null, "", to);
  else history.pushState(null, "", to);
  window.scrollTo(0, 0);
  routeListeners.forEach((l) => l());
}
export function usePath(): string {
  const [p, setP] = useState(location.pathname);
  useEffect(() => {
    const f = () => setP(location.pathname);
    routeListeners.add(f);
    window.addEventListener("popstate", f);
    // A child may navigate in its first effect, before this listener exists (Cuba sekarang on a direct /app load).
    f();
    return () => {
      routeListeners.delete(f);
      window.removeEventListener("popstate", f);
    };
  }, []);
  return p;
}

export function Link({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string; "aria-label"?: string }) {
  return (
    <a
      href={to}
      className={className}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

// ---------- icons (drawn here, no icon font) ----------

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const Icon = {
  moon: () => (
    <svg viewBox="0 0 24 24" {...S}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
  ),
  sun: () => (
    <svg viewBox="0 0 24 24" {...S}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" /></svg>
  ),
  back: () => (
    <svg viewBox="0 0 24 24" {...S}><path d="M15 5l-7 7 7 7" /></svg>
  ),
  close: () => (
    <svg viewBox="0 0 24 24" {...S}><path d="M6 6l12 12M18 6L6 18" /></svg>
  ),
  tick: () => (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  ),
  loop: () => (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v5h-5" /></svg>
  ),
  mic: () => (
    <svg viewBox="0 0 24 24" {...S}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
  ),
  stop: () => (
    <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="3" /></svg>
  ),
  speaker: () => (
    <svg viewBox="0 0 24 24" {...S}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>
  ),
  turtle: () => (
    <svg viewBox="0 0 24 24" {...S}><path d="M4 15c0-4 3.5-7 8-7s8 3 8 7z" /><path d="M20 13.5h1.5a1.5 1.5 0 0 0 0-3H19M7 15l-1 3M17 15l1 3" /></svg>
  ),
  gear: () => (
    <svg viewBox="0 0 24 24" {...S}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.2l2 1.2M17.8 15.6l2 1.2M4.2 16.8l2-1.2M17.8 8.4l2-1.2" /></svg>
  ),
  lock: () => (
    <svg viewBox="0 0 24 24" {...S}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>
  ),
  chev: () => (
    <svg viewBox="0 0 24 24" {...S} width="18" height="18"><path d="M9 5l7 7-7 7" /></svg>
  ),
  star: () => (
    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9L3.4 9.5l6-.8z" /></svg>
  ),
  people: () => (
    <svg viewBox="0 0 24 24" {...S}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.5" /><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5" /></svg>
  ),
};

// ---------- chrome ----------

export function TopBar({ title, back, end }: { title?: ReactNode; back?: string | (() => void); end?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="side">
        {back ? (
          <button
            className="icon-btn"
            aria-label={t("back")}
            onClick={() => (typeof back === "string" ? navigate(back) : back())}
          >
            <Icon.back />
          </button>
        ) : (
          <Link to="/" className="brand" aria-label="Baca Kuat">
            <img src="/icon.svg" alt="" />
          </Link>
        )}
      </div>
      <div className="title">{title}</div>
      <div className="side end">{end}</div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p className="fine">{t("footerFine")}</p>
        <div className="legal">
          <span>© 2026 Baca Kuat</span>
          <nav aria-label={t("terms")}>
            <Link to="/privasi">{t("privacyPolicy")}</Link>
            <Link to="/terma">{t("terms")}</Link>
            <a href="https://github.com/harithnabilf/baca-kuat" target="_blank" rel="noopener noreferrer">{t("sourceCode")}</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

/** Parent gate: press and hold for 2 seconds. Keeps a young child out without asking for a password. */
export function HoldButton({ onDone, label, onNudge }: { onDone: () => void; label: string; onNudge?: () => void }) {
  const [p, setP] = useState(0);
  const raf = useRef<number | null>(null);
  const start = useRef(0);
  const stop = () => {
    // Let go too early (or just tapped): say how to open it.
    if (raf.current && performance.now() - start.current < 2000) onNudge?.();
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    setP(0);
  };
  const begin = (e: React.PointerEvent) => {
    e.preventDefault();
    // Keep the pointer while the finger wobbles a little, so a long press on a phone is not cut short.
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* older browsers */
    }
    start.current = performance.now();
    const step = () => {
      const f = Math.min(1, (performance.now() - start.current) / 2000);
      setP(f);
      if (f >= 1) {
        raf.current = null;
        onDone();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => stop(), []);
  const c = 2 * Math.PI * 60;
  return (
    <button
      className="hold"
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onDone();
      }}
      aria-label={label}
    >
      <svg className="ring" viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r="60" fill="none" stroke="var(--bg-3)" strokeWidth="6" />
        <circle cx="66" cy="66" r="60" fill="none" stroke="var(--accent)" strokeWidth="6" strokeDasharray={c} strokeDashoffset={c * (1 - p)} strokeLinecap="round" />
      </svg>
      <Icon.lock />
    </button>
  );
}

export function useTheme(theme: "system" | "light" | "dark") {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "#0f1522" : "#ffffff");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
}
