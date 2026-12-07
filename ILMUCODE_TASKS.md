# Jobs for ILMUcode (optional, morning of 8 Dec)

Three small, self-contained jobs the owner can run in the ILMUcode desktop app if they choose. Each prompt is ready to paste. Each one is real work the app needs, not a demo.

Before starting any of them: open the `baca-kuat` folder in ILMUcode, run `npm install`, and check `npm test` passes.

After each job:

1. Run `npm test` and `npm run typecheck`.
2. Run `npm run build`, then look at the change with `npx wrangler dev`.
3. Commit with a message that says ILMUcode made the change.
4. Deploy, then add one line to the "Work done in ILMUcode" line in `README.md` saying what it actually did.

If a job goes badly, don't commit it. Nothing depends on these.

---

## 1. Check the Chinese and Tamil parent notes

**Why:** the parent note is written from a template when ILMU is unavailable, and always for Tamil. The Chinese and Tamil templates were machine-written overnight and have not been checked by a native speaker. ILMU knows Malaysian Chinese and Tamil usage better than the model that wrote them.

**Prompt:**

```
In this repo, shared/line.ts has a function templateLine() that writes a short note for a parent after their
child's Malay reading practice, in four languages: ms, en, zh and ta. Read the "en" and "ms" branches first:
they are the reference for meaning.

Review only the "zh" and "ta" branches. Make each sentence read naturally to a Malaysian Chinese or Malaysian
Tamil parent: warm, plain and short, as a teacher would write in a note home. Keep exactly the same
information and order as the English: the child's name token {nama}, the two numbers, the streak sentence,
the focus label, and the practice words in quotes. The practice words are Malay and must stay in Malay. Do not
add praise that is not in the English. Also check UNIT_WORDS for zh and ta (the words for letter, syllable,
word, sentence, passage) and fix any that are wrong.

Do not change any other function or file. Then run `npm test` and fix only what your change broke. Show me
the before and after of each changed line, with an English back-translation.
```

---

## 2. Printable practice cards for tomorrow

**Why:** many of the tips in the parent note say "write it on a card" or "stick cards on the fridge". A printable sheet of tomorrow's practice words in big type saves the parent from writing them out.

**Prompt:**

```
This is a React 19 + TypeScript app (Vite) with a tiny hand-written router in src/ui.tsx and routes listed in
src/App.tsx. Child profiles live in localStorage via src/store.ts. Each profile has `sessions`, and the last
session has `practice: string[]`, a list of item ids. shared/curriculum.ts has findItem(id) which returns
{ item, rung }; item.text is the word or sentence and item.syllables its syllables.

Add a page at /app/c/:pid/cetak that shows the last session's practice items as a printable sheet:
- A4, 2 columns, each item in a dashed box about 9 cm wide, text very large (about 64px), lower case as written.
- Under each word, its syllables split with a middle dot (bu·ku), smaller.
- A short heading with the child's nickname and today's date, and one line: "Gunting dan lekat di tempat
  anak selalu lalu." (Cut out and stick where your child often passes.)
- A "Cetak" button that calls window.print(), hidden when printing (@media print).
- If there are no practice items, say so and link back to /app/c/:pid.
Use the existing CSS variables in src/styles.css and the TopBar component from src/ui.tsx. No new
dependencies. Add a link "Cetak kad latihan" next to the practice words in src/screens/ParentLine.tsx that
goes to the new page.

Then run `npm run typecheck` and `npm test`.
```

---

## 3. Add to home screen

**Why:** parents open the app from a link every evening. Letting them add it to the home screen with a proper icon and name makes it feel like an app and saves finding the link again. No offline mode: this is only the manifest and icons.

**Prompt:**

```
This is a Vite + React app served by a Cloudflare Worker with static assets from ./dist (public/ is copied
as-is). There is already public/icon.svg and index.html links it as the favicon.

Make the site installable to a phone's home screen:
- Add public/manifest.webmanifest with name "Baca Kuat", short_name "Baca Kuat", lang "ms", start_url "/app",
  display "standalone", background_color "#ffffff", theme_color "#ffffff", and icons.
- Make PNG icons from public/icon.svg at 192x192 and 512x512 (plus a 512 maskable version with enough
  padding), and a 180x180 apple-touch-icon. Write a small Node script in scripts/ that generates them so it
  can be re-run; if that needs a new devDependency, use one widely used package and say which.
- Link the manifest and apple-touch-icon in index.html, and add <meta name="apple-mobile-web-app-title"
  content="Baca Kuat">.
- Do not add a service worker.

Then run `npm run build` and confirm the manifest and icons are in dist/.
```
