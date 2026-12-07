// Make the home-screen icons from public/icon.svg with a local Chrome or Edge (headless). No new dependency.
// Usage: node scripts/make-icons.mjs [path-to-chrome-or-edge]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const svg = fs.readFileSync(path.join(root, "public", "icon.svg"), "utf8");
// The glyph without its rounded tile, for full-bleed icons (iOS and Android round them themselves).
const glyph = svg.replace(/<rect[^>]*\/>/, "").replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

const candidates = [
  process.argv[2],
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browser = candidates.find((p) => fs.existsSync(p));
if (!browser) throw new Error("No Chrome or Edge found. Pass its path as the first argument.");

const jobs = [
  // name, size, html body
  ["icon-192.png", 192, svg],
  ["icon-512.png", 512, svg],
  // Maskable: full-bleed colour, glyph inside the central 70% safe zone.
  ["icon-maskable-512.png", 512, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0071e3"/><g transform="translate(9.6 9.6) scale(0.7)">${glyph}</g></svg>`],
  // Apple touch icon: full-bleed, iOS adds the rounded corners.
  ["apple-touch-icon.png", 180, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0071e3"/><g transform="translate(4.8 4.8) scale(0.85)">${glyph}</g></svg>`],
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bk-icons-"));
for (const [name, size, body] of jobs) {
  const html = path.join(tmp, `${name}.html`);
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">${body.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  const out = path.join(root, "public", name);
  execFileSync(browser, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--default-background-color=00000000",
    `--window-size=${size},${size}`,
    `--screenshot=${out}`,
    "file:///" + html.replace(/\\/g, "/"),
  ], { stdio: "ignore", timeout: 60_000 });
  console.log(name, fs.statSync(out).size, "bytes");
}
fs.rmSync(tmp, { recursive: true, force: true });
