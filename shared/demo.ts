// Sample class for /guru/demo. Marked "Data contoh" everywhere it is shown.
// Built from whatever rungs and confusions the curriculum has, so it never names item ids.
// Numbers are made up but consistent: a child's "can read" count and confusions follow from their rung.
import { curriculum, rungs } from "./curriculum";

const NAMES = ["Aina", "Hafiz", "Mei Ling", "Kavin", "Sofia", "Danish", "Arjun", "Nur", "Wei Jie", "Iman"];
const AVATARS = ["kucing", "gajah", "penyu", "burung", "ikan", "rusa", "arnab", "harimau", "kerbau", "monyet"];
/** Where each sample child is on the ladder, as a share of the way up. A Year One class is spread out. */
const SPREAD = [0.1, 0.2, 0.25, 0.3, 0.35, 0.45, 0.5, 0.6, 0.7, 0.85];

export function demoClass() {
  const known = new Set(curriculum.confusions.map((c) => c.id));
  const children: Record<string, unknown> = {};
  NAMES.forEach((nick, i) => {
    const idx = Math.min(rungs.length - 1, Math.round(SPREAD[i] * (rungs.length - 1)));
    const rung = rungs[idx];
    const below = rungs.slice(0, idx).reduce((n, r) => n + r.items.length, 0);
    const mastered = Math.round(below * 0.8 + rung.items.length * (0.2 + (i % 3) * 0.1));
    // Confusions come from the focus tags of the child's current rung.
    const tags: string[] = [];
    for (const it of rung.items) for (const f of it.focus ?? []) if (known.has(f) && !tags.includes(f)) tags.push(f);
    const confusions: Record<string, number> = {};
    if (tags.length) confusions[tags[i % tags.length]] = 3 + (i % 4);
    if (tags.length > 1) confusions[tags[(i + 1) % tags.length]] = 1 + (i % 2);
    children[`demo${i}abc`] = {
      nick,
      avatar: AVATARS[i % AVATARS.length],
      rung: rung.id,
      minutes: 15 + idx * 9 + ((i * 7) % 11),
      sessions: 3 + idx + (i % 3),
      mastered,
      confusions,
      lastDay: "",
      updated: Date.now() - i * 3600_000 * 7,
    };
  });
  return { code: "DEMO", name: "Kelas contoh 1 Bestari", created: 0, tokenHash: "", children };
}
