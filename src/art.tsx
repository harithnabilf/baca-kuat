// Drawn graphics for the landing and info pages: line glyphs (24 px grid, 2 px stroke, round ends)
// and app-style icons (a coloured rounded square with a white glyph). No emoji, no image files.
import type { ReactNode } from "react";

const G: Record<string, ReactNode> = {
  home: <path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  chat: (
    <>
      <path d="M4 4h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M18.5 8H20a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v3l-4-3h-3" />
    </>
  ),
  school: (
    <>
      <path d="M3 21h18M5 21V10l7-5 7 5v11M9.5 21v-5h5v5" />
      <path d="M12 5V2h3.5" />
    </>
  ),
  family: (
    <>
      <circle cx="8" cy="7" r="3" />
      <circle cx="17" cy="9.5" r="2.4" />
      <path d="M2.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M14 20c.2-2.6 1.6-4.4 3.5-4.4s3.3 1.8 3.5 4.4" />
    </>
  ),
  teacher: (
    <>
      <rect x="10" y="3" width="11.5" height="8.5" rx="1.5" />
      <circle cx="6" cy="9.5" r="2.5" />
      <path d="M2 21c0-3.2 1.8-5.5 4-5.5s4 2.3 4 5.5M8 14l4-2.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3z" />
    </>
  ),
  wave: <path d="M3 10v4M7 7v10M11 4v16M15 8v8M19 10v4" />,
  book: (
    <>
      <path d="M2.5 5.5c3-1.2 6.3-1 9.5 1 3.2-2 6.5-2.2 9.5-1v13.5c-3-1.2-6.3-1-9.5 1-3.2-2-6.5-2.2-9.5-1z" />
      <path d="M12 6.5V20" />
    </>
  ),
  note: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M9 8h6M9 12h6M9 16h3.5" />
    </>
  ),
  levels: <path d="M3 21h18M5 21v-5h4v5M10 21v-9h4v9M15 21V7h4v14" />,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  gift: (
    <>
      <rect x="3" y="8" width="18" height="4.5" rx="1" />
      <path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5M12 8v13" />
      <path d="M12 8c-1.5-3.5-5.5-4-5.5-1.5C6.5 8 9 8 12 8zm0 0c1.5-3.5 5.5-4 5.5-1.5C17.5 8 15 8 12 8z" />
    </>
  ),
  buoy: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="m5.6 5.6 3.6 3.6M18.4 5.6l-3.6 3.6M5.6 18.4l3.6-3.6M18.4 18.4l-3.6-3.6" />
    </>
  ),
  micOff: (
    <>
      <path d="M9 9V6a3 3 0 0 1 6 0v5a3 3 0 0 1-.6 1.8M5.5 11a6.5 6.5 0 0 0 10.6 5M18.5 11c0 .7-.1 1.3-.3 1.9M12 17.5V21" />
      <path d="m3 3 18 18" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5" />,
  shield: (
    <>
      <path d="M12 3 20 6v6c0 4.8-3.4 8-8 9-4.6-1-8-4.2-8-9V6z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
};

export type GlyphName = keyof typeof G;

/** A line glyph in the current text colour (or the colour given). */
export function Glyph({ name, size = 28, color, stroke = 2 }: { name: string; size?: number; color?: string; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? "currentColor"}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: "none", display: "block" }}
    >
      {G[name]}
    </svg>
  );
}

const TONES: Record<string, [string, string]> = {
  blue: ["#2997ff", "#0060df"],
  green: ["#4cd964", "#1f9d3a"],
  orange: ["#ffb340", "#ff7a00"],
  pink: ["#ff6b9a", "#e3245f"],
  purple: ["#c17bff", "#8a3ffc"],
  teal: ["#4fd1d9", "#0a9aa8"],
  red: ["#ff6961", "#d92d20"],
  indigo: ["#7d7aff", "#4b46d6"],
  yellow: ["#ffd60a", "#f5a300"],
  gray: ["#a1a1a6", "#6e6e73"],
};

/** An app-style icon: a coloured rounded square with a white glyph. */
export function AppIcon({ name, tone = "blue", size = 48 }: { name: string; tone?: keyof typeof TONES | string; size?: number }) {
  const [a, b] = TONES[tone] ?? TONES.blue;
  return (
    <span
      className="app-icon"
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size * 0.24, background: `linear-gradient(180deg, ${a}, ${b})` }}
    >
      <Glyph name={name} size={size * 0.58} color="#fff" stroke={2.2} />
    </span>
  );
}
