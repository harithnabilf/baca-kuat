// Remove aliases that could hide a misreading (riskyAlias in shared/align.ts) from content/heard-as.json.
// calibrate.ts applies the same rule; this re-applies it to an existing file without calling ILMU.
// Usage: npx tsx scripts/filter-aliases.ts
import fs from "node:fs";
import { riskyAlias } from "../shared/align";

const path = "content/heard-as.json";
const data = JSON.parse(fs.readFileSync(path, "utf8")) as Record<string, Record<string, string[]>>;
const removed: string[] = [];
let kept = 0;
for (const [id, words] of Object.entries(data)) {
  for (const [w, list] of Object.entries(words)) {
    const ok = list.filter((a) => !riskyAlias(w, a));
    for (const a of list) if (!ok.includes(a)) removed.push(`${w} -> ${a}`);
    kept += ok.length;
    if (ok.length) words[w] = ok;
    else delete words[w];
  }
  if (!Object.keys(words).length) delete data[id];
}
fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
console.log(`kept ${kept}, removed ${removed.length}: ${removed.join(", ")}`);
