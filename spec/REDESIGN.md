# Redesign brief: playful app, a mascot, a shorter landing, a banner

Written 8 Dec 2026 at about 9.45am MYT by the planning session (Claude), from the owner's request:

> "for the app itself, just make it more like Duolingo style, and also add mascot in the UI ... create one mascot. And also I think that the landing page is just too much wording, so clean up where unnecessary." Then: "just do a banner image ... if you want to generate yourself, also can."

The code is written by Claude Opus in its own session, like every build before this one.

## The clock (read this first)

- **Submissions close at 11:59am MYT today.** The owner needs about 30 minutes after the last deploy to fill the form.
- **Freeze: nothing is deployed after 11:15am.** If a slice is not live by then, it is dropped, not rushed.
- **Last known good: `23cf6d7`.** If anything breaks on the live site, redeploy that commit and stop.
- **Slices go out one at a time.** Each one gets typecheck, `npm test` (89 tests, all green), build, commit, push, deploy to **both** hosts, then a look at the live site at 375px in light and dark, English and Malay. Then the next slice starts. Each slice must look finished on its own, because any slice can turn out to be the last.

| Slice | What | Live by |
| - | - | - |
| 1 | Mascot component, on landing hero, child home, finish screen | 10:15 |
| 2 | Banner image (from the mascot) and social preview | 10:30 |
| 3 | Landing trim | 10:50 |
| 4 | App chrome in the playful style | 11:10 |
| 5 | Mascot reactions inside lessons (droppable) | 11:15 |

If you are behind, skip slice 5 first, then cut slice 4 down to buttons, progress bar and path nodes.

## Scope fence

- **Presentation only.** Do not touch `src/engines.ts`, `src/store.ts`, `shared/`, `worker/` or `content/`. No change to what is marked, when a screen advances, the review gaps or any API call.
- **No new mechanics.** No hearts or lives, no XP, no leaderboard, no new rewards. Stars, stickers and the streak already exist; restyle them.
- **No new audio.** Mascot speech bubbles are text only and reuse strings that already exist in `src/i18n.ts` ("Bagus!", "Cuba lagi", and so on). Don't add spoken prompts, since they would need new ILMU clips.
- **Cut or collapse; don't rewrite.** Every new sentence needs a Malay version that nobody can review before the deadline. Where new text is unavoidable, keep it to a few words.
- **"Duolingo style" means the conventions, not Duolingo's look.** Use our own palette, our own mascot (no owl, no green bird), and no copied assets, sounds or font. The landing names Duolingo in the comparison table, so the app must not look like a copy.

## Design rules that stay (from `spec/DESIGN.md`)

- **No red anywhere.** A retry stays amber and comes with the loop icon and the words "Cuba lagi". Colour is never the only signal; a tick or loop icon goes with it.
- Touch targets are at least 48px, bigger on child screens. One action per screen.
- Dark mode works everywhere (system default, the parent-area switch stays). Text contrast is 4.5:1, or 3:1 for large or bold text.
- `prefers-reduced-motion: reduce` turns off every animation you add (bounce, blink, confetti, slide-up).
- **The words a child reads keep today's font.** The reading word, the sentence, the passage, the letter cards, the syllable tiles and the story text stay on the current system stack. A rounded display font changes the shapes of "a" and "g" that a Year One child is learning. Everything else may change font.
- Things the owner asked for by name today stay: the single **Try it now** button (hero and end of page), the **demo class** link, **all six** products in the comparison table, today's **allowance** line, the stats on one line ("1 dalam 4" never wraps), the sources, and the "student prototype" footer.

## Slice 1: the mascot

**Cil the kancil** (a mouse-deer). Sang Kancil is the clever little hero of the Malay folk tales Year One children already know, so he fits a Malay reading app, and it is clearly not anyone else's mascot. In copy he is "Cil"; his aria-label is "Cil si kancil" in Malay and "Cil the mouse-deer" in English.

- **One component, `src/mascot.tsx`:** `<Mascot mood="idle|happy|cheer|encourage|listen" size={n} />`. It is inline SVG drawn from simple shapes, so it is crisp at any size, themable and swappable later. No raster files.
- **Look:** a round, friendly head and a small sitting body, shown as a bust or a sitting figure. Large upright ears in tan with a soft pink inside. Big dark eyes with two white highlights. A small dark nose and a cream muzzle. Warm brown body (around `#B8733A`) with a cream belly and the kancil's pale throat stripes, drawn simply. Thin dark outline (2 to 3px) or none, whichever reads better at 48px. He must read clearly at 48px (path marker) and at 200px (hero). He must also look right on a dark background: give him a soft light rim, or check that the brown and cream hold up.
- **Moods:** these change only the eyes, mouth, ears and arms.
  - `idle`: a soft smile and a slow blink every few seconds.
  - `happy`: closed, arched eyes and an open smile.
  - `cheer`: arms up, a small bounce, two sparkle stars.
  - `encourage`: head tilted, a small smile, one ear bent. Kind, never sad or disappointed.
  - `listen`: one ear perked, a paw to the ear. Use this while the microphone is on.
- **Where it goes in this slice:**
  - **Landing hero:** Cil, cheer or idle, about 160 to 220px, beside or above the headline.
  - **Child home:** Cil next to the current path node (the "Mula" node), small, idle. On a narrow phone, above the "Let's read" button.
  - **Finish screen:** Cil cheering, big, above the stars.
  - **Profiles ("Who is reading today?"):** a small Cil waving at the top, if it takes under five minutes.
- **The app icon stays the blue "B".** Don't change the manifest icons today.

## Slice 2: the banner and the social preview

The owner wants a banner image for the submission. **Draw it from the same mascot SVG** so it matches the app; an AI image model would draw a different deer and misspell the text.

- Make `scripts/banner/banner.html`: a self-contained page at exactly 1920 × 1080 that inlines the mascot SVG (render `Mascot` to a string, or paste its SVG markup).
- **Content, in English:**
  - Cil in `cheer` mood, large, on the left.
  - The wordmark **Baca Kuat**.
  - The tagline **"A Year One child reads aloud. ILMU listens."**, with the Malay line under it, smaller: **"Anak Tahun Satu membaca dengan kuat. ILMU mendengar."**
  - A tilted phone or card mock-up on the right showing a reading card: "buku" in green with a tick, and "nya·muk" in amber with the loop icon. Use the reading font for those words.
  - Bottom line: **bacakuat.vercel.app** · "Built on the ILMU API".
- **Don't use logos.** No YTL or ILMU logos, and no other company's marks; their names may appear as plain text.
- Use the new palette and a bright, playful background with soft shapes. Keep everything important inside a safe area 120px from each edge, so a 1:1 or 4:3 crop still works.
- Render it with headless Edge. Check the PNG by opening it.

  ```
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1920,1080 --screenshot=<abs path>\public\banner.png file:///<abs path>/scripts/banner/banner.html
  ```

- Make a 1200 × 630 version (`public/og.png`, same design, reflowed) for link previews. Add to `index.html`: `og:title`, `og:description` (the hero line), `og:image` = `https://bacakuat.vercel.app/og.png`, `og:url`, and `twitter:card` = `summary_large_image`.
- **Copy both PNGs to `C:\Users\User\Documents\Claude\IlmuHack\submission\`**, so the owner can upload them without digging into the repo.

## Slice 3: the landing trim

The landing is about **1,530 words** today (measured at 375px, English). The target is **under 650 visible words**, with longer detail folded into `<details>` blocks. Cut in both languages at once. Keep every fact that stays word-for-word as it is now (the Malay is ILMU's translation, and nobody can re-check new Malay today).

| Section | Words now | Target | What to do |
| - | - | - | - |
| Hero | 67 | ≤ 35 | Keep the eyebrow, headline, button and "No login…". Cut the lead to its first two sentences ("Five minutes a day at home. Your child reads short Bahasa Melayu cards aloud."), or one sentence if it reads better. Add Cil. |
| Why this matters | 147 | ≤ 90 | Keep all four stats and their labels. Cut the "School starts on 4 January…" paragraph. Keep the sources line, small. |
| Who it is for | 73 | ≤ 35 | Three tiles: title plus at most one short line each. Keep "See the demo class →" in the Teachers tile. |
| How it works | 209 | ≤ 90 | Keep the four steps and their example screens (the pictures do the work). Each step gets its title plus one short line: keep the first sentence of each body, drop the rest. |
| What you can use today | 69 | 0 | Remove. It repeats How it works. |
| Built on ILMU | 159 | ≤ 80 | Three model tiles, title and first sentence each. Keep the cost "RM 0.06 for five minutes of listening" and today's allowance line, small. |
| How it compares | 265 | ≤ 200 | Keep the table and all six columns as they are. Cut the intro paragraph to its last sentence ("Baca Kuat is for a Year One child learning to read, and it listens."). |
| The learning system | 468 | ≤ 60 visible | Keep the heading and the three level tiles (title plus one line). Move the level-name lists, the four detail blocks (matching, spaced repetition, short sessions, placement check) and "Research behind it" into one `<details>`: "How the learning works, and the research behind it" / "Cara pembelajaran berfungsi, dan kajian di sebaliknya". |
| Privacy | 68 | ≤ 40 | Keep the heading and three short lines. |

Then measure again in the browser (`main.innerText` word count, at 375px, in English) and write the before and after numbers in the commit message. Re-check that the four stats sit on one line at 320, 375 and 1280px in both languages; the font change in slice 4 can break this.

## Slice 4: the app chrome, in the playful style

These are the conventions to borrow. Change `src/styles.css` tokens first, then the components.

- **Font:** Nunito, bundled from npm (`@fontsource-variable/nunito`, OFL licence) and imported in `main.tsx`. **No Google Fonts link, no CDN.** The privacy line promises no third-party requests, and the app must keep working offline from the home screen. Use weights 700 to 900 for headings and buttons and 600 for body in the app. Reading content keeps the system stack (see the design rules).
- **Palette:** our own, not Duolingo's. Light and dark versions are needed for each.
  - Primary (actions): bright blue, around `#2F6FED`, with a darker edge around `#1F4FBF`.
  - Good: green, around `#22A04B`, edge `#17803A`.
  - Try: amber, around `#F2A007`, edge `#C47F00`, with dark text on it.
  - Stars and streak: gold around `#FFB800`. Flame: orange.
  - Surfaces: white cards with a 2px border `#E3E6EC` and a 4px bottom border. Page: white, or a very light cool tint.
  - Kancil brown appears only in Cil.
  - Check contrast on every text and fill pair.
- **Chunky 3D buttons:** radius 16px, a solid fill and `box-shadow: 0 4px 0 var(--edge)`. When pressed, `translateY(4px)` and the shadow goes to 0. Labels are bold, 18 to 20px. Secondary buttons are white with a 2px border and a grey edge. Keep 48px minimum (56px or more on child screens).
- **Cards and tiles:** radius 16 to 20px, 2px border, 4px bottom edge. This replaces the soft Apple shadow.
- **Lesson top bar:** a close or back icon on the left, a thick rounded progress bar (14 to 16px) in green with a lighter highlight stripe along the top, and stars on the right if they are already shown there.
- **Feedback:** the existing green and amber states become a bottom banner that slides up. Green has a tick and "Bagus!"; amber has the loop icon and "Cuba lagi". The text is whatever the screen already shows. **It must not add a tap or change timing.** Screens that move on by themselves still do. Where a screen already has a Next or Continue button, that button can sit inside the banner.
- **The path (child home):** big round 3D nodes (about 72px) in a gentle zig-zag. Done nodes are gold with a star. The current node is blue, with a bouncing "Mula" bubble and Cil beside it. Locked nodes are grey with a lock. Folded levels stay one line each, as now.
- **Home header:** stars, streak (flame) and stickers become compact chips in one row at the top. "Let's read" is the big primary 3D button, and "Review: N" is the secondary one.
- **Finish screen:** Cil cheering, a big title, and stat tiles for stars, words and minutes, each with a coloured border. Add a short burst of confetti (CSS only, off under Reduce Motion).
- **Profiles:** the avatar tiles become 3D cards.
- **Parent, teacher, privacy and terms screens:** only take the new tokens and buttons. They stay calm, with no confetti and no mascot.
- **Landing:** take the new font, the buttons and the 3D cards so it matches the app. Its layout stays.

## Slice 5: mascot reactions in lessons (drop it if late)

- In `Lesson.tsx` and `Session.tsx`, show a small Cil (about 64px) in the feedback banner: `happy` on green, `encourage` on amber.
- On the reading screen, show `listen` while recording.
- Don't change logic. Only render a component based on state that already exists.

## Deploying (each slice)

1. Run `npm run typecheck && npm test && npm run build`.
2. Commit. The message says what changed and ends "Written by Claude Opus". The first commit also adds this file and says "Brief by the planning session". **Never rewrite or backdate history.**
3. `git push`.
4. **Vercel.** Make a fresh clone of the pushed commit in a temp folder, so `.dev.vars` is never uploaded. Then run `npm ci`, then `npx vercel deploy --prod` (project `bacakuat`; the CLI on this PC is already signed in).
5. **Worker.**
   1. In the repo, `export CLOUDFLARE_API_TOKEN` set to the value of `CLOUDFLARE_WORKERS_TOKEN` from `C:\Users\User\Documents\Claude\.env`, plus `CLOUDFLARE_ACCOUNT_ID` from the same file. The value named `CLOUDFLARE_API_TOKEN` in that file does not work.
   2. Run `npx wrangler deploy`, so https://baca-kuat.harithnabilf.workers.dev serves the same build.
   3. Never print the token.
6. **Check on https://bacakuat.vercel.app at 375px:**
   - The landing in light and dark, English and Malay.
   - **Try it now** reaches the first letters lesson.
   - One meet, hear and pick card.
   - The child home path.
   - The finish screen. To reach it fast, use `?ilmu=off` and the parent-tap mode, as earlier builds did.

## Docs (last, or with each slice)

- **`README.md`:** one line on the new look and Cil. In the credits, add "Mascot, banner and playful restyle: Claude Opus, from the planning session's brief (`spec/REDESIGN.md`)".
- **`MORNING.md`:** a new top entry, "Playful restyle, Cil the kancil, shorter landing, banner (8 Dec, about 11am)". Say what is live, what was dropped and what was not checked. Add the banner paths. Note that any screenshots or video recorded before this now show the old look.
- **`spec/DESIGN.md`:** add a line at the top: "Superseded for colour, type and buttons by `spec/REDESIGN.md` (8 Dec, about 10am). Contrast, no-red, motion and target-size rules still apply."
