// Prints Cil's SVG markup, for the banner and a contact sheet.
//   npx tsx scripts/banner/cil-svg.tsx cheer 600      one mood at one size
//   npx tsx scripts/banner/cil-svg.tsx sheet          every mood at 200 and 48px, on light and dark
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as { React?: unknown }).React = React; // tsx may compile JSX with the classic runtime
const { Mascot } = await import("../../src/mascot");
type Mood = "idle" | "happy" | "cheer" | "encourage" | "listen";
const MOODS: Mood[] = ["idle", "happy", "cheer", "encourage", "listen"];
const svg = (mood: Mood, size: number) => renderToStaticMarkup(React.createElement(Mascot, { mood, size, decorative: true }));

if (process.argv[2] === "sheet") {
  const row = (bg: string) =>
    `<div style="display:flex;flex-wrap:wrap;background:${bg};padding:10px;gap:10px;align-items:end">${MOODS.map((m) => svg(m, 200)).join("")}${MOODS.map((m) => svg(m, 48)).join("")}</div>`;
  process.stdout.write(`<!doctype html><html><body style="margin:0">${row("#fff")}${row("#000")}</body></html>`);
} else {
  process.stdout.write(svg((process.argv[2] ?? "cheer") as Mood, Number(process.argv[3] ?? 600)));
}
