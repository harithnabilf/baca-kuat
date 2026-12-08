// Cil the kancil (mouse-deer), the app's mascot. Sang Kancil is the clever little hero of Malay folk tales.
// One inline SVG drawn from simple shapes: crisp at any size, no image files. Colours are literal hex so the
// same markup renders outside the app (the banner in scripts/banner). Moods change only eyes, mouth, ears and arms.
// Motion (blink, bounce) is CSS in styles.css, so prefers-reduced-motion turns it off.
import { tr } from "./i18n";

export type Mood = "idle" | "happy" | "cheer" | "encourage" | "listen";

const BROWN = "#B8733A";
const OUT = "#5A3417";
const CREAM = "#F7E6C8";
const TAN = "#D9A066";
const PINK = "#F2B1A8";
const EYE = "#2A1A10";
const GOLD = "#FFB800";

function Ear({ cx, cy, rot, tall = 1 }: { cx: number; cy: number; rot: number; tall?: number }) {
  return (
    <g transform={`rotate(${rot} ${cx} ${cy + 24})`}>
      <ellipse cx={cx} cy={cy} rx={15} ry={31 * tall} fill={TAN} stroke={OUT} strokeWidth={3} />
      <ellipse cx={cx} cy={cy + 4} rx={7.5} ry={21 * tall} fill={PINK} />
    </g>
  );
}

/** An arm as a rounded limb: a dark stroke under a brown one, so it keeps an outline. */
function Arm({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={OUT} strokeWidth={17} />
      <path d={d} stroke={BROWN} strokeWidth={11} />
    </g>
  );
}

function Sparkle({ x, y, s }: { x: number; y: number; s: number }) {
  const d = `M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z`;
  return <path d={d} fill={GOLD} stroke="#C47F00" strokeWidth={1.5} strokeLinejoin="round" />;
}

export function Mascot({
  mood = "idle",
  size = 120,
  decorative = false,
  className,
}: {
  mood?: Mood;
  size?: number;
  /** Hide from screen readers when the words next to Cil already say it (inside a button, say). */
  decorative?: boolean;
  className?: string;
}) {
  const closedEyes = mood === "happy" || mood === "cheer";
  const tilt = mood === "encourage" ? -9 : mood === "listen" ? 5 : 0;
  const a11y = decorative
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": tr("Cil the mouse-deer", "Cil si kancil") };
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`cil cil-${mood}${className ? " " + className : ""}`}
      {...a11y}
    >
      <g className="cil-body">
        {/* body, sitting */}
        <ellipse cx={100} cy={160} rx={46} ry={35} fill={BROWN} stroke={OUT} strokeWidth={3} />
        <ellipse cx={100} cy={170} rx={25} ry={21} fill={CREAM} />
        {/* the kancil's pale throat stripes */}
        <path d="M84 138 Q100 147 116 138" fill="none" stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" />
        <path d="M89 147 Q100 153 111 147" fill="none" stroke={CREAM} strokeWidth={3.5} strokeLinecap="round" />
        {/* feet */}
        <ellipse cx={80} cy={192} rx={12} ry={6} fill={BROWN} stroke={OUT} strokeWidth={3} />
        <ellipse cx={120} cy={192} rx={12} ry={6} fill={BROWN} stroke={OUT} strokeWidth={3} />

        {/* arms */}
        {mood === "cheer" ? (
          <>
            <Arm d="M66 150 Q48 132 42 108" />
            <Arm d="M134 150 Q152 132 158 108" />
          </>
        ) : mood === "listen" ? (
          <>
            <Arm d="M70 152 Q76 168 86 174" />
            <Arm d="M134 150 Q160 128 152 96" />
          </>
        ) : (
          <>
            <Arm d="M70 152 Q76 168 86 174" />
            <Arm d="M130 152 Q124 168 114 174" />
          </>
        )}

        {/* head (tilts for encourage and listen) */}
        <g transform={tilt ? `rotate(${tilt} 100 128)` : undefined}>
          <Ear cx={70} cy={38} rot={mood === "listen" ? -6 : -20} tall={mood === "listen" ? 1.12 : 1} />
          {mood === "encourage" ? <Ear cx={134} cy={44} rot={58} tall={0.9} /> : <Ear cx={130} cy={38} rot={20} />}
          <circle cx={100} cy={88} r={47} fill={BROWN} stroke={OUT} strokeWidth={3} />
          {/* cream muzzle and a light forehead patch */}
          <ellipse cx={100} cy={106} rx={23} ry={16} fill={CREAM} />
          <ellipse cx={100} cy={58} rx={10} ry={6} fill={TAN} opacity={0.7} />
          <ellipse cx={100} cy={97} rx={6.5} ry={4.8} fill={EYE} />
          {/* cheeks */}
          <ellipse cx={70} cy={102} rx={7} ry={4.5} fill={PINK} opacity={0.75} />
          <ellipse cx={130} cy={102} rx={7} ry={4.5} fill={PINK} opacity={0.75} />
          {/* eyes */}
          {closedEyes ? (
            <g fill="none" stroke={EYE} strokeWidth={4} strokeLinecap="round">
              <path d="M73 82 Q81 71 89 82" />
              <path d="M111 82 Q119 71 127 82" />
            </g>
          ) : (
            <g className="cil-eyes">
              <ellipse cx={81} cy={80} rx={8} ry={10} fill={EYE} />
              <ellipse cx={119} cy={80} rx={8} ry={10} fill={EYE} />
              <circle cx={84} cy={76} r={3.4} fill="#fff" />
              <circle cx={122} cy={76} r={3.4} fill="#fff" />
              <circle cx={78.5} cy={84.5} r={1.6} fill="#fff" />
              <circle cx={116.5} cy={84.5} r={1.6} fill="#fff" />
            </g>
          )}
          {/* mouth */}
          {closedEyes ? (
            <g>
              <path d="M89 105 Q100 124 111 105 Z" fill={EYE} stroke={EYE} strokeWidth={2} strokeLinejoin="round" />
              <ellipse cx={100} cy={113.5} rx={5} ry={3.2} fill={PINK} />
            </g>
          ) : mood === "listen" ? (
            <ellipse cx={100} cy={110} rx={3.6} ry={4.2} fill={EYE} />
          ) : (
            <path
              d={mood === "encourage" ? "M93 108 Q100 114 107 108" : "M90 106 Q100 116 110 106"}
              fill="none"
              stroke={EYE}
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
      {mood === "cheer" && (
        <g className="cil-sparkles">
          <Sparkle x={28} y={64} s={11} />
          <Sparkle x={174} y={58} s={8} />
        </g>
      )}
    </svg>
  );
}
