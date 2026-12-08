// Builds the submission banner (1920 x 1080) and the link preview (1200 x 630) from Cil's own SVG, as
// self-contained pages (Cil inlined, Nunito embedded from the npm package), then renders both with headless Edge.
//   npx tsx scripts/banner/make-banner.tsx
// Writes scripts/banner/banner.html, scripts/banner/og.html, public/banner.png and public/og.png.
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

(globalThis as { React?: unknown }).React = React; // tsx may compile JSX with the classic runtime
const { Mascot } = await import("../../src/mascot");

const root = resolve(import.meta.dirname, "../..");
// The live link printed on the banner. If the host changes, edit it here and the og:url / og:image tags in index.html.
const SITE = "bacakuat.pages.dev";
const font = readFileSync(resolve(root, "node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2")).toString("base64");
const cil = renderToStaticMarkup(React.createElement(Mascot, { mood: "cheer", size: 600, decorative: true }));

// The same paths as Icon.tick and Icon.loop in src/ui.tsx.
const tick = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const loop = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>`;
const mic = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>`;

const page = (w: number, h: number, og: boolean) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Baca Kuat banner</title>
<style>
@font-face { font-family: "Nunito"; font-weight: 200 1000; src: url(data:font/woff2;base64,${font}) format("woff2"); }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${w}px; height: ${h}px; overflow: hidden; }
body { font-family: "Nunito", sans-serif; color: #1B2333; position: relative;
  background: radial-gradient(circle at 18% 30%, #FFF3CC 0, transparent 38%), radial-gradient(circle at 85% 80%, #DCF5E4 0, transparent 34%), linear-gradient(160deg, #E8F0FF 0%, #F6F9FF 55%, #FFF8E6 100%); }
.blob { position: absolute; border-radius: 50%; }
.reading { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
.cil { position: absolute; }
.mark { font-weight: 900; color: #2F6FED; letter-spacing: -0.01em; line-height: 1; text-shadow: 0 ${og ? 5 : 8}px 0 #1F4FBF; }
.tag { font-weight: 800; line-height: 1.12; }
.ms { font-weight: 700; color: #4A5568; line-height: 1.25; }
.foot { position: absolute; font-weight: 800; color: #1B2333; display: flex; gap: 18px; align-items: center; }
.foot i { width: 10px; height: 10px; border-radius: 50%; background: #FFB800; display: inline-block; }
.phone { position: absolute; background: #fff; border: 3px solid #E3E6EC; border-bottom-width: 10px; border-radius: 48px; transform: rotate(6deg);
  box-shadow: 0 30px 60px rgba(31, 79, 191, 0.18); display: flex; flex-direction: column; align-items: center; }
.bar { height: 18px; border-radius: 9px; background: #E8EBF1; overflow: hidden; width: 100%; }
.bar i { display: block; height: 100%; width: 62%; border-radius: 9px; background: #22A04B; box-shadow: inset 0 5px 0 rgba(255,255,255,0.35); }
.word { position: relative; border-radius: 26px; border: 4px solid; font-weight: 600; line-height: 1.1; text-align: center; letter-spacing: -0.01em; }
.word.good { background: #E3F5E8; border-color: #22A04B; color: #146C2E; }
.word.try { background: #FFF1DB; border-color: #F2A007; color: #6B3F00; }
.badge { position: absolute; top: -18px; right: -16px; width: 52px; height: 52px; border-radius: 50%; background: #fff; border: 4px solid currentColor; display: flex; align-items: center; justify-content: center; }
.badge svg { width: 28px; height: 28px; }
.dot { opacity: 0.55; padding: 0 4px; }
.micb { width: 110px; height: 110px; border-radius: 50%; background: #2F6FED; box-shadow: 0 8px 0 #1F4FBF; display: flex; align-items: center; justify-content: center; }
.micb svg { width: 52px; height: 52px; }
.label { font-weight: 800; font-size: 22px; letter-spacing: 0.04em; text-transform: uppercase; }
.label.good { color: #146C2E; } .label.try { color: #6B3F00; }
</style></head><body>
${
  og
    ? `
<div class="blob" style="left:-80px;top:-90px;width:360px;height:360px;background:#D6E4FF;opacity:.7"></div>
<div class="blob" style="right:-60px;bottom:-120px;width:320px;height:320px;background:#FFE7A8;opacity:.7"></div>
<div class="cil" style="left:70px;top:95px;width:420px;height:420px">${cil.replace(/width="600" height="600"/, 'width="420" height="420"')}</div>
<div style="position:absolute;left:530px;top:120px;width:630px">
  <div class="mark" style="font-size:112px">Baca Kuat</div>
  <p class="tag" style="font-size:44px;margin-top:34px">A Year One child reads aloud. ILMU listens.</p>
  <p class="ms" style="font-size:27px;margin-top:16px">Anak Tahun Satu membaca dengan kuat.<br>ILMU mendengar.</p>
</div>
<div class="foot" style="left:530px;bottom:62px;font-size:26px">${SITE} <i></i> Built on the ILMU API</div>`
    : `
<div class="blob" style="left:-140px;top:-160px;width:620px;height:620px;background:#D6E4FF;opacity:.7"></div>
<div class="blob" style="left:1180px;top:-220px;width:520px;height:520px;background:#FFE7A8;opacity:.6"></div>
<div class="blob" style="right:-180px;bottom:-200px;width:640px;height:640px;background:#CFEFDA;opacity:.6"></div>
<div class="blob" style="left:520px;bottom:-260px;width:420px;height:420px;background:#FFE7A8;opacity:.5"></div>
<div class="cil" style="left:110px;top:200px;width:600px;height:600px">${cil}</div>
<div style="position:absolute;left:700px;top:250px;width:640px">
  <div class="mark" style="font-size:150px">Baca Kuat</div>
  <p class="tag" style="font-size:58px;margin-top:44px">A Year One child reads aloud. ILMU listens.</p>
  <p class="ms" style="font-size:36px;margin-top:22px">Anak Tahun Satu membaca dengan kuat. ILMU mendengar.</p>
</div>
<div class="phone" style="left:1370px;top:150px;width:400px;height:740px;padding:44px 34px;gap:34px">
  <div class="bar"><i></i></div>
  <div class="label good" style="margin-top:14px">Bagus!</div>
  <div class="word good reading" style="font-size:96px;padding:12px 40px;margin-top:-16px">buku<span class="badge">${tick}</span></div>
  <div class="label try" style="margin-top:14px">Cuba lagi</div>
  <div class="word try reading" style="font-size:80px;padding:12px 26px;margin-top:-16px">nya<span class="dot">·</span>muk<span class="badge">${loop}</span></div>
  <div style="flex:1"></div>
  <div class="micb">${mic}</div>
</div>
<div class="foot" style="left:150px;bottom:120px;font-size:34px">${SITE} <i></i> Built on the ILMU API</div>`
}
</body></html>`;

const edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
for (const [name, w, h, og] of [["banner", 1920, 1080, false], ["og", 1200, 630, true]] as const) {
  const html = resolve(root, `scripts/banner/${name}.html`);
  writeFileSync(html, page(w, h, og));
  const png = resolve(root, `public/${name}.png`);
  execFileSync(edge, ["--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(html).href], { stdio: "ignore" });
  console.log("wrote", png);
}
