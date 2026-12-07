// Sample class for /guru/demo. Marked "Data contoh" everywhere it is shown.
// Built from whatever rungs and confusions the curriculum has, so it never names item ids.
import { curriculum, rungs } from "./curriculum";

const NAMES = ["Aina", "Hafiz", "Mei Ling", "Kavin", "Sofia", "Danish", "Arjun", "Nur", "Wei Jie", "Iman"];
const AVATARS = ["kucing", "gajah", "penyu", "burung", "ikan", "rusa", "arnab", "harimau", "kerbau", "monyet"];

export function demoClass() {
  const conf = curriculum.confusions.map((c) => c.id);
  const children: Record<string, unknown> = {};
  NAMES.forEach((nick, i) => {
    const rung = rungs[Math.min(rungs.length - 1, (i * 7) % Math.max(1, rungs.length))];
    const confusions: Record<string, number> = {};
    if (conf.length) {
      confusions[conf[(i * 3) % conf.length]] = 2 + ((i * 5) % 6);
      confusions[conf[(i * 3 + 2) % conf.length]] = 1 + (i % 3);
    }
    children[`demo${i}abc`] = {
      nick,
      avatar: AVATARS[i % AVATARS.length],
      rung: rung.id,
      minutes: 18 + ((i * 37) % 70),
      sessions: 3 + ((i * 5) % 9),
      mastered: 4 + ((i * 11) % 25),
      confusions,
      lastDay: "",
      updated: Date.now() - i * 3600_000 * 7,
    };
  });
  return { code: "DEMO", name: "Kelas contoh 1 Bestari", created: 0, tokenHash: "", children };
}
