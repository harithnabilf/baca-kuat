# Good morning: Baca Kuat

- **Live:** https://bacakuat.pages.dev
- **Repo:** https://github.com/harithnabilf/baca-kuat (every commit on `main` is pushed and live. The version submitted on 8 Dec is `beff329`; the 10 Dec commits below came after the deadline and were shipped openly during judging, at your request. The `syllables` branch is local: not pushed, not deployed.)
- **Demo class (no sign-in):** https://bacakuat.pages.dev/guru/demo

## A shorter Try it now, and every level open (10 Dec, after the deadline, shipped openly during judging)

Your request on 10 Dec, during judging: Try it now is too long for the judges; make it five rounds with only two spoken, both easy, then open the levels, and lock nothing. Built by Claude Opus in the planning session, on branch `quick-try` cut from `main` (`beff329`, the submitted version), so it could ship without the `syllables` work. You chose to ship it openly: the commits carry their real 10 Dec dates, outside the brief's window ("Your GitHub repo, with commits made between 1 and 7 Dec"), and the README says so. The rules page says nothing else about changes after the deadline (read on 10 Dec).

- **Five screens, two spoken:** say "ayam", hear "ikan" and tap i, say "ikan", hear "ubi" and tap u, hear "oren" and tap o. ayam and ikan are the two key words with heard forms in `content/heard-key.json` ("i am", "i can"), and ikan is heard just before it is said. Without a microphone the three tap screens still run.
- **No check before the levels:** after the name and picture, the child's home opens straight away. The 2-minute check is still the "Semakan ringkas" link on the home. A phone that saved a child before this and never did the check goes to that home too.
- **Nothing locked:** every level and every lesson on the home path can be started (`shared/path.ts`).
- **No 2-second hold for parents** (your request, 10 Dec, later the same evening): **Parents** on the child's home opens the parent area at once. The hold gate, its strings and its styles are gone, and the privacy section no longer says the area is locked. Pushed (`ba2572c`) and live on both links at about 11.29pm, 10 Dec (`index-N_ldAXyt.js`); checked on both that /ibubapa opens with no hold screen.
- **A tapped level always starts** (a change to a learning rule): before, a second session on the same day gave no new items, so a level not read yet showed "That is enough for today". A level tapped on the home (`?rung=`) now always gets a new card, past the daily limit too (`firstCardAllowance` in `shared/scheduler.ts`). **Jom baca** with no level keeps the old rule: a second session the same day is review only, and can still end on "That is enough for today".
- Checked: typecheck, 94 tests, build, and in a local preview with a fresh browser: the five screens, the form, the home with no locked level, level 12 starting from a new child, level 5 starting on a second session the same day, and Try it now from a child saved before the change. **Not checked:** a real voice (the preview browser has no microphone), a phone.
- **Live on both links since about 11.10pm, 10 Dec** (bacakuat.pages.dev and the workers.dev link serve the same bundle, `index-CETPHMzN.js`), pushed to `main` on GitHub (`5d155f9`), deployed from a fresh clone. Checked on bacakuat.pages.dev at 375px with a fresh browser: the five screens, the name form, the home with all 14 levels and no lock, and level 8 starting a lesson. A real voice was not tried.

## The Planned section is back on the landing (8 Dec, about 11.55am)

Your request: "add back the plan or like the potential in future". The landing again has **Planned. Where Baca Kuat could go. Ideas only; none of this is built yet.** between The learning system and Privacy. It shows the same eight ideas as /dirancang in full, so the "no contact" and "no agreement" lines for ALIM, Pandai and the ministry stay, and no new Malay was written. The limits section and its Next list stay off, as you asked at 4.40am. The landing is now about 1,100 visible words at 375px in English (the section is about 350). Commit `ff7b8ac` was pushed at 11:56 and is live on both links at 11:58 (checked: 8 ideas on pages.dev and workers.dev, /api/health answers). Written by Claude Opus in the planning session, since it restores lines that had already shipped.

## Playful restyle, Cil the kancil, shorter landing, banner, and the new Try it now (8 Dec, about 10.20am)

Built by Claude Opus from the planning session's briefs `spec/REDESIGN.md` and `spec/QUICKSTART.md`, plus your own messages during the build. **Everything below is live on both links** (https://bacakuat.pages.dev and the workers.dev link serve the same bundle), each part shipped on its own: typecheck, `npm test` (92 tests, green), build, commit, push, Pages and Worker deploy from a fresh clone. **Nothing was dropped.**

- **Banner for the submission:** `C:\Users\User\Documents\Claude\IlmuHack\submission\baca-kuat-banner-1920x1080.png` and `baca-kuat-og-1200x630.png` (also at https://bacakuat.pages.dev/banner.png and /og.png). Drawn from Cil's own SVG by `scripts/banner/make-banner.tsx` and headless Edge; no logos; the text says bacakuat.pages.dev, since Vercel is gone. Link previews (og/twitter tags) use og.png.
- **Cil the kancil** (slice 1, `376eafb`): one inline SVG mascot with five moods, on the landing hero, the name screen, beside the current node on the path, and cheering on the finish and check-result screens.
- **Landing** (slice 3, `55cde04`, then your follow-ups `621ea4f` and `f262707`): 1,528 visible words this morning, 624 after the cut, now **748** at 375px in English, because you asked for a short description back under every tile ("I think you remove too much already"). The comparison table now has the same parts in every column (name, maker, source) and a mark plus a short phrase in every cell; the "Parents" tile says which parents; the big gap above the last Try it now is gone. Longer detail on the learning system is in one fold-out. Cuts kept ILMU's Malay word for word; the new comparison phrases and the score line are new short Malay drafts.
- **The look** (slice 4, `abf2a58`): Nunito (bundled, no CDN) for the interface; the words a child reads keep the phone's font. Our own palette, chunky 3D buttons, bordered cards, a thick progress bar, round 3D path nodes, chips for stars, streak and stickers, coloured finish tiles and a short CSS confetti. Never red; Reduce Motion turns every new animation off; dark mode is a deep navy.
- **Cil in lessons** (slice 5, `7d3bc6a`): happy in the green banner, encouraging in the amber one, and listening beside the mic while it records.
- **Try it now, from `spec/QUICKSTART.md` and your messages** (`3ee4822`, `eff8c4b`, `427a1a9`): one child per phone. A first visit starts with **five quick screens before any sign-up**: say "ayam" into the mic, hear "ikan" and tap its first letter, say "ikan", hear "ubi" and tap, say "ubi" (ILMU checks each spoken word; nothing is saved). Then the name and one row of five pictures, then **the 2-minute speaking check**; the result shows "You read N of M right", the level found and all 14 levels. Try it now later goes straight to reading. The demo class back arrow now goes to the landing, and no back arrow loops. The child home's loose notes are one quiet card. If the microphone is refused, the spoken screens drop out and the two tap screens still run.
- **Two fixes found in review** (`eff8c4b`): the landing's sentence cutter used a regex that older iPhone Safari (below 16.4) cannot parse, which would have stopped the whole app loading there; and the green finish tile's header went back to dark text (white on green was about 3.4:1).
- **The comparison table's new short phrases** were checked against two sources after writing them: Google's Read Along page lists no Malay and says nothing about practice next; the Cikgu ILMU page shows homework help and Bahasa Melayu and says nothing about listening to a child read. The Duolingo, BNR and Reading Coach phrases restate the earlier marks and were not re-checked.

**Please know before you record or submit:**
- **Any screenshot or video recorded before about 10am now shows the old look** (and the old "Aina" quick start).
- **The check is all speaking only while the child reads well.** After two or three misses it steps down to the syllable and letter levels, and those show tap screens ("What syllable does it start with?"). That comes from `shared/lesson.ts`, which this build was not allowed to change; the brief said to tell you rather than redesign the check. A judge who reads well climbs instead to sentences, where a comprehension question is a tap too.
- **Three restyle items were restyled rather than rebuilt:** the progress bar sits under the top bar (not inside it), word-reading screens still mark each word inline (only tap screens and the say-the-word screen use the bottom banner), and the finish tiles show stars, days in a row and words read (not minutes), as before.
- **Your browser's existing "Aina"** has not done the check, so your next Try it now opens the check for Aina, as the brief intended.

**Checked on the live site at 375px:** the landing in light and dark, English and Malay (Cil, Nunito loading from our own host, the four big numbers on one line at 320, 375 and 1280px in Malay, the fold-out, the table at 1280px); the first-visit flow on the final build's own empty preview address (Try it now → "Say: ayam" 1 of 5 → microphone refused → the two tap screens → the form → the check with parent taps → "You read 12 of 12 right", "Start at: Sentences with understanding" and the levels); on the build before: every back arrow, a second Try it now going straight to reading, the finish screen in light with its score line, and the check with misses stepping down to "Vowels" and still ending at the result; the child home path and chips, a word card with the Bagus / Try again parent buttons, the build and pick steps, the green and amber banners with Cil, and the finish screen with Cil, tiles and confetti (dark, English, on the workers.dev link with its "Uji" test profile and a `?today=` test date, cleared after).

**Not checked:** a real voice (the checking browser blocks the microphone, so every spoken screen went through parent taps or Skip, and Cil's listening pose was never on screen); an iPhone or Safari; the lesson screens in Malay; colour contrast with a tool (pairs were worked out by hand); Reduce Motion with the setting actually on (the CSS turns the animations off, but nobody switched it on to look).

**Overnight voice stress run (05:25 to 05:57, measurement only, nothing deployed): read [`spec/VOICE_STRESS.md`](spec/VOICE_STRESS.md).**
- **What ran:** ILMU's listener heard all 248 of the app's own clips (233 as the card) plus a second ILMU voice and a few Gemini clips, 500 clips in all, for about RM 0.19.
- **Worth acting on before 11:00:** `content/heard-as.json` lets "buku" mark the *pokok* card green (alias "book") and "ikan" the *kasut* card (alias "can"). Tonight's own pokok and kasut clips needed neither alias. That is a one-line fix each, your call.
- **Please listen to 15 clips** (links in the page); nine cards were heard right in neither ILMU voice.
- **The ILMU balance fell RM 1.89 in one step at 5:34 to 5:35am, and it was not this run or the live site.** Did you use the account then? Only the ILMU console can say.

## Live link: https://bacakuat.pages.dev, English first (8 Dec, about 10.05am)

- **Put https://bacakuat.pages.dev on the submission form.** Cloudflare Pages serves the site; a small Pages Function (`pages/functions/api/[[path]].ts`) passes every `/api/*` request to the `baca-kuat` Worker through a service binding. The Worker still holds the ILMU key, KV, the caches and the spending caps, and still serves the same build at https://baca-kuat.harithnabilf.workers.dev.
- **Vercel is gone.** It hosted the site for about 30 minutes this morning (bacakuat.vercel.app); at your request ("just delete vercel", confirmed "Yes, delete it") the Vercel project was deleted after pages.dev passed its checks, `vercel.json` was removed and this PC was signed out of the Vercel CLI. bacakuat.vercel.app now returns 404.
- **Your three requests from about 9.10am, live (commit `6fd77c9`, written by a Claude Opus subagent):** a first visit opens in English (Bahasa Melayu is one tap away; the reading cards and the parent note stay Malay); the four pills under the hero are gone; the big numbers in "Why this matters" sit on one line at every width ("1 dalam 4" no longer breaks), at the cost of being about a third smaller on a laptop.
- **Checked on pages.dev:** `/`, `/guru/demo`, `/privasi`, `/terma`, the manifest and icon load; `/api/health` returns JSON with all three engines on (so the Function reaches the real Worker, not a fallback page); a real round trip (the app's own "batu" clip fetched through pages.dev and sent to `/api/listen` through pages.dev) came back as "batu"; English on first load, no pills, all four numbers on one line at phone size; Try it now starts the first letters lesson with no console errors. **Not checked:** your own voice through pages.dev, an iPhone, and whether the Worker now sees each visitor's own address (expected with a service binding; nothing measured it).
- **A slip, fixed:** the first `wrangler pages project create` (run in the repo root) went to Cloudflare's newer "Pages on Workers" route and deployed a stray Worker named `bacakuat` (no ILMU key, never linked anywhere); it was deleted a few minutes later and `baca-kuat` was checked before and after. The Pages project was then created with `--force`, which wrangler calls the previous version of Cloudflare Pages.
- Deploys: Pages with `npx wrangler pages deploy --project-name bacakuat --branch main` from inside `pages/` of a clean clone after `npm ci && npm run build`; the Worker with `npx wrangler deploy` from the repo root. Pages is not connected to GitHub, so a push does not deploy by itself.

## This morning's build (8 Dec, from `spec/NEXT_BUILD.md`)

Built by Claude Opus from the planning session's brief (`spec/NEXT_BUILD.md`, now committed). **All seven slices (0 to 6) and your two cuts are live**, each shipped on its own with typecheck, tests (89 at the end) and build passing at its commit, pushed, deployed and looked at on the live site at phone size. Nothing was skipped: the story and the path were started at about 4.00am and 4.10am, well before their 8.30am and 9.30am gates. In order below.

**At 8am: the drill in [`DRILL.md`](DRILL.md)** (about 30 minutes, with a table to fill in: letters, words, hard sounds, sentences, the story, stress tests, each with a test-date link). Send me the ⚠️ and ❌ rows with their "Didengar" text by about 10:00, so fixes can ship before 11:00.

**What nobody has checked, so please do (5 minutes):**
1. **Say "ayam" on Huruf vokal** (the say screen, "Sebut: ayam"). That is the only real-voice test of slice 0 there is. Also say a wrong word: it should go orange, say "Cuba lagi", play "ayam" and give one more try.
2. **Listen to a few key words** on Huruf vokal and Suku kata terbuka ("ayam", "emak", "baju"). Every letter screen now plays the key word alone; nobody has listened to all 42 clips.
3. **Read one "Cerita saya"** (it appears once a profile has read six different words). A story is checked word by word against the app's word list, not for sense, so an odd one can come up.
4. On an **iPhone**, one session from the home-screen icon (the microphone there was never tested).

Nobody could check from a build session: a child's voice, any voice into the microphone (the say step, reading a new-word card, reading a story), an iPhone, or how the new key-word clips sound.

**Your requests at about 4.40am, all live (about 4.50am), checked on the live site at phone size (and the level lists at laptop size):**
- The "What we know and what we do not" section and its "Next" list are off the landing. The same limits stay in the README for anyone reading the code.
- On the path, tapping a level below yours (for example Huruf vokal once you have moved on) now opens it to show its lesson nodes: done lessons are gold stars, the rest numbered; tapping a node starts that level. Your current level shows its nodes as before, with the blue "Mula" star.
- The tile now reads "Add to the phone's home screen" (no "light and dark mode").
- Classes: "Buat kelas" is gone from the landing; the sample class is now a quiet "Lihat kelas contoh" link in the landing's Guru tile, /guru opens the sample class too, and the parent area no longer offers to join a class (a child already in one can still leave it). "Classes for teachers" is on the planned page. Wording that promised a class code now says "a sample class shows what a teacher would see".
- The "ILMU credit left" readout is off the landing (you asked at about 4.45am). The app's own daily allowance stays there, and `/api/health` still reports the balance if you want to look: https://baca-kuat.harithnabilf.workers.dev/api/health
- The three level lists under "The learning system" now start on one line on a laptop (you asked at about 4.48am).
- **"How it compares" is rebuilt like Apple's compare-models page, with all six shown at once** (you asked at about 4.52am, then for no dropdowns): Baca Kuat first, then Learn Malay (BNR), Duolingo, Google Read Along, Microsoft Reading Coach and Cikgu ILMU side by side. Each feature is a row with a mark (✓ yes, ● partly, – no) and one short line: who it is for, listens to a child reading aloud, Bahasa Melayu, shows what to practise next. On a laptop all six fit in one view (the section is a little wider); on a phone the Baca Kuat column stays pinned and the other five swipe sideways, with a "swipe" hint. Every value is the same sourced fact as before; only the "who it is for" line is new, from each product's own description, and each column links to its source.
- A bug I found while checking the drill, fixed: opening /app directly as a new visitor (not through the landing) left the screen on the profiles list. The router now re-reads the address once it starts listening.
- "Cuba sekarang" goes straight in (changed again at about 5.15am, below): on a first visit it makes a profile called "Aina" with the cat picture, without the form, and starts the first letters lesson; it used to open "Macam mana nak mula?" (the 2-minute check or pick a level). More children can still be added.

**Your "Heard: 低gate" report (fixed about 5.05am):** the listener sometimes answers in Chinese script or unrelated English, and request settings do not stop it (the planning session tried six settings on 26 clips; details and caveats in `spec/LEARNING_SYSTEM.md` section 8). The marks were right and are unchanged; only what is printed changed. A green word prints nothing; a near miss such as "buka" for "buku" still prints "Didengar: buka"; anything in another script or unrelated ("低gate", "the gay", "学校", "scholar") shows "Tidak didengar dengan jelas." instead. Tests use those real strings.

**One button, straight into reading (about 5.15am, your request through the planning session):** the landing has one action, **Cuba sekarang**, big (full width on a phone up to 360px, 72px tall), in the hero and once more at the end of the page. A first visit goes straight into the first letters lesson ("a 🐔 ayam") with no screen between; a phone with one child saved goes to that child's home; several go to the picker. "Lihat kelas contoh" is a small link in the Guru tile. Because the level chooser and the 2-minute check are no longer shown first, the child's home has one small line for the parent, "Sudah boleh baca? Semakan ringkas (2 minit) · Pilih tahap", and the finish screen links the check too: that is how to reach the word and sentence levels. The parent area can now change a child's name and picture ("Tukar nama atau gambar"), so the ready-made "Aina" can be renamed.

**Summary of the slices:**
- **Slice 0, live (about 3.35am): "ayam" counts.** On the say-it-back step for letters and syllables, the check is now `saidWord` (drafted by the planning session): the exact key word, its heard forms from `content/heard-key.json` (your own "I am" is in there), or a word that sounds the same, such as "I am", "i, am" or "A, I am.". When the word was heard, the screen no longer prints what the listener wrote. Reading levels are unchanged and stay strict. Checked: 57 unit tests (four new for this), typecheck, build, and the live page loads the new script. Not checked: a real voice. You are the test: say "ayam" on **Huruf vokal**.
- **Slice 1, live (about 3.45am): one action per screen on letters and syllables.** The "say it, then tap it" screen is gone. A card is now short exercises: **meet** (new letters only: the letter, the picture, "ayam" with the "a" picked out, the voice says "ayam"; tap the arrow), **hear** (the voice says "ayam"; tap a, e or u), **pick** (see "a"; tap the picture that starts with it), **say** ("Sebut: ayam"; practice only, two tries, Langkau). The voice now says only the key word ("emak"), never "e, emak". A wrong tap shows the right answer, says the word, and comes back once at the end of the card. The taps move the review gap; saying never does. The planner (`shared/lesson.ts`, drafted by the planning session) got its first tests (13) and two fixes: every pick choice has a picture (five key words have none, so those letters get a different exercise), and with no listener no letter is asked the same way twice. Checked: 70 unit tests, typecheck, build, a full session on Huruf vokal by tapping at phone size (meet, hear, pick, a wrong tap coming back, Langkau on the say screen, card summary, read-again card, finish screen), and on the live site the syllable level plays the key word alone (`part=key` in the network log). All 42 key-word clips and the new prompts were cached afterwards (`node scripts/warm.mjs --keys`). Not checked: the say step with a real voice, and how the 37 key-word clips sound (each is a whole word, which the voice says reliably, but nobody has listened to all of them).
- **Slice 2, live (about 3.50am): Anki made visible.** The child's home has an **Ulang kaji: N** button (items due today) with one small line under it. It starts a review-only session: every due item from any level, card after card, up to 15, then the usual read-again card; no new items. The parent area shows one line per child: new today, due for review today, words the child can read. The gaps are unchanged (Anki's SM-2 since `4fb94f3`). Checked: 3 new unit tests (73 in all), typecheck, build; locally with a test date (`?today=2026-12-09`), "Ulang kaji: 4" ran one review card and a read-again card to the finish screen, and the button then said 0.
- **Your two extras are cut, as you answered ("Yes, cut both"), live (about 3.55am).** The made-up family rewards are gone from the parent area, the landing, the planned page, the footer and the Terms; the "learning Malay" switch and the English meanings after each item are gone, and "learners of Malay" is no longer an audience anywhere. A phone that had the switch on now behaves as if it were off, so its stickers come back. Stars, stickers and the streak stay. `gloss` stays in `content/curriculum.json`, unused.
- **Slice 3, live (about 3.56am): the landing says what is real.** It leads with Year One: "Anak Tahun Satu membaca dengan kuat. ILMU mendengar.", then four plain points (one action per screen, spaced review like Anki, the parent note in 4 languages, the class code). Who it is for: Year One children, parents, teachers. Step 1 is one thing per screen; step 3 is spaced review with "Ulang kaji". New section **"What we know and what we do not"** (no child has used it; the listener mishears, "ayam" as "I am"; the voice says a key word, not the letter sound; no teacher review, no iPhone test; no promise that a child learns to read) with a short **Next** list and a link to the planned page; the Planned section is off the landing. **How it compares** has a row for the App Store's learn-Malay courses (Learn Malay (Beginners) by BNR Languages, 4.7 from 106 ratings) and says only that none we checked is for a child learning to read or listens. **Your API balance, live, as you asked (taken off the landing again at your request at about 4.45am):** ILMU has no balance endpoint (I had its docs checked), but it sends `x-ilmu-payg-balance-myr` on every audio and chat answer, so the Worker keeps the last value and the "Built on ILMU" section shows "Baki kredit ILMU: RM x.xx" with the time ILMU reported it, plus today's allowance under the app's own caps. It read **RM18.51** at about 3.53am when I checked the header with one tiny call, and RM18.47 on the live page at 3.56am. Checked: typecheck, tests, build, the page at phone size, and the readout on the live site.
- **Slice 4, live (about 4.00am): word levels get the same structure.** A new-word card now reads each word aloud first (the same reading screen, the listener marks it), then meets each word once more another way: **build** (hear it, tap its syllables in order, one extra tile), **picture** (tap the word for the picture) or **hear the word** (tap it among near neighbours). Reading decides; a wrong tap only takes away "right first time". Review cards, sentences and passages are unchanged. Checked: 3 new planner tests (76 in all), typecheck, build, and a full new-word card on Perkataan dua suku kata locally in the parent-marked mode (read, build with a wrong answer coming back, picture, hear the word, card summary). Not checked: reading with a real voice in the new card (the reading screen itself is unchanged).
- **Slice 5, live (about 4.10am): "Cerita saya", the new AI piece.** Once a child has read six different words, the child's home (and the finish screen) shows **📖 Cerita saya**. The phone sends only the ids of word cards already read; the Worker looks the words up and asks `ilmu-mini-v3.3` for four short sentences using the child's words and 40 everyday words from the sentence cards. Then it checks mechanically: every word must be in the app's own word list (234 words), 2 to 6 words a sentence, one full stop each, no digits or symbols; it keeps the 2 or 3 sentences that pass (those with more of the child's words first) and needs at least 3 of the child's words. One retry, told which words were refused. If that still fails (or ILMU is down), it shows a level-12 sentence with one of the child's words and does **not** call it AI-written. The child reads it aloud with the passage screen (the listener marks it sentence by sentence; syllables and heard forms looked up by word; the slow voice speaks only card words through `/api/say?word=`, which refuses anything else). It earns a star and never moves a review gap. The screen says: "ILMU wrote this story from words {name} has already read. Every word was checked against the app's word list." Privacy Policy has a new "My story" paragraph. Checked: 9 unit tests for the check and fallback, typecheck, build; on the live site 4 of 4 story requests passed the check (after a first prompt that passed 1 in 4 offline, I gave the model a short helper list instead of all 234 words), free text to `/api/say?word=` is refused (403), and the story screen and its reading screen open at phone size with the slow voice. A story was also read to its end on the live site in the parent-tap mode (listeners switched off in the page): three sentences, the finish screen, one star, review state unchanged. Not checked: a voice reading a story aloud. **The check is word by word, not meaning** (the landing's limits now say so): a story can be odd ("Mata saya suka sayang." came up once). It uses one parent-note allowance per story.
- **Slice 6, live (about 4.10am; folded at 4.17am): the child's home is a path.** The 14 bars are replaced by a path like Duolingo's mechanics (not its look): the child's level shows one round node per lesson (a lesson is one new card: 4 letters or words, 3 sentences, 1 passage), done lessons ticked green, the next one marked **Mula**, later ones locked. Levels below fold to one line each ("0/5" lessons done; tap to practise) and levels above are locked lines, so after placement on level 8 "Mula" is below seven short lines rather than 35 nodes. Worked out from what is already saved (items read per level); nothing new is stored. Checked: 4 unit tests, typecheck, build, the home at phone size on the live site for a level-1 child and a child placed on level 8. Not checked: how a five-year-old reads the path.
- **Four fixes from the planning session's check, live (about 4.25am).** The second big number on the landing was labelled "Musim luruh, 2025" (autumn) since `ed3cfb6`: the English is now "The yearly drop, 2025" and ILMU's Malay "Penurunan tahunan, 2025". The learning-system heading no longer says the cards are "checked" or that the AI never writes what a child reads (Cerita saya does): it now reads "14 levels and 248 fixed cards. A story by ILMU uses only words from those cards." ("Cerita oleh ILMU hanya guna perkataan dari kad-kad itu."; a first wording with "may" came back as "mungkin", perhaps, so I reworded it). "Ulang kaji" is now in the translation glossary and every place reads it as two words (the home button had "Ulangkaji: 0"). The unused voucher styles are gone.

## Check this first (10 minutes, on your own phones)

Nobody has read into the live app with a real child's voice yet. The listening was tested with ILMU's own synthetic voice played through a stand-in microphone, and you said "ayam" into it at 3am. Do this before anything else, ideally on one Android phone with Chrome **and** one iPhone with Safari:

1. Open the live link, tap **Cuba sekarang** (it makes a profile called Aina and starts a letters lesson), then on the child's home tap **Pilih tahap → Perkataan dua suku kata**. Allow the microphone. Read five words normally and count how many turn green.
2. Misread two on purpose ("buka" for "buku", "babu" for "dadu"). They should turn orange, show the syllables, say the word slowly, let you try once more, then **move on by themselves**.
3. Pick **Ayat dan kefahaman** and read two sentences, then answer the question.
4. Pick **Huruf vokal**. One thing per screen: see "a 🐔 ayam" and hear "ayam"; hear "ayam" and tap the letter it starts with; see "a" and tap the picture that starts with it; see "Sebut: ayam" and say it (or tap **Langkau**). The voice says only the key word now ("ayam", "emak"), so the "e, emak" that sounded like "a, emak" is no longer played. Listen to a few key words: if one sounds wrong, that is the item to fix.
5. Listen to the spoken prompts ("Tekan dan baca", "Bagus!", "Cuba lagi", "Dengar dulu", "Huruf apa permulaannya?", "Gambar mana yang bermula dengan huruf ini?", "Sebut perkataan itu.", "Cukup untuk hari ini. Jumpa esok."). If one sounds unnatural, job 3 in `ILMUCODE_TASKS.md` is for that.
6. **Add to home screen** on both phones (Android: Chrome menu ⋮ → Add to Home screen; iPhone: Share → Add to Home Screen). It should open full screen with the blue "B" icon. **Then do one reading session from the home-screen icon**: the microphone in a home-screen app on iPhone is the part most likely to misbehave, and I could not test it without a phone.

### Letter and syllable audio, as the listener heard it

**Since slice 1 (8 Dec) the app no longer plays these "a, ayam" clips: letter screens play the key word alone.** The table is kept for the record. Nobody has listened to these clips yet. I sent each cached clip (exactly what the app plays) once through ILMU's listener (`npx tsx scripts/hear-letters.ts`). Where the sound before the comma did not come back, the row says "yes": listen to those first. A listener writing "you" for "u" or "see" for "c" may only be the listener's spelling, so this list tells you where to listen, not what is wrong. I did not change any `say` text (that is the planning session's file).

| Level | Said (`say`) | Heard by the listener | Listen first? |
|---|---|---|---|
| r1 | a, ayam | A, I am |  |
| r1 | i, ikan | i ikan |  |
| r1 | u, ubi | you ubi | yes |
| r1 | o, oren | oh oren | yes |
| r1 | e, emak | A, a mark | yes |
| r1 | e, ekor | e e co |  |
| r2 | b, bola | b bola |  |
| r2 | k, kaki | k kaki |  |
| r2 | m, mata | m mata |  |
| r2 | s, susu | s susu |  |
| r2 | t, topi | T topi |  |
| r2 | l, lori | l lori |  |
| r2 | n, nasi | e n nasi | yes |
| r2 | p, pipi | pay pay | yes |
| r2 | d, dadu | d dadu |  |
| r2 | r, roti | R roti |  |
| r2 | g, gigi | gig gig | yes |
| r2 | h, hati | h hati |  |
| r2 | j, jam | J jam |  |
| r2 | c, cawan | see chow one | yes |
| r2 | y, yoyo | 耶，yoyo | yes |
| r2 | w, wau | we wow | yes |
| r3 | ba, baju | baa baju | yes |
| r3 | bi, biru | B, biru | yes |
| r3 | bu, buku | bu buku |  |
| r3 | ka, kaki | ka kaki |  |
| r3 | ki, kita | key kita | yes |
| r3 | ku, kuda | hu kuda | yes |
| r3 | ma, mata | ma mata |  |
| r3 | mu, muka | mu muka |  |
| r3 | sa, sapu | sa sapu |  |
| r3 | si, siku | see siku | yes |
| r3 | su, susu | su susu |  |
| r3 | ta, tali | ta tali |  |
| r3 | ti, tiga | t tiga | yes |
| r3 | la, lari | la lari |  |
| r3 | li, lima | li lima |  |
| r3 | pa, paku | pa pa ku |  |
| r3 | da, dada | dah dadah | yes |
| r3 | du, dua | du du |  |
| r3 | ro, roti | ro roti |  |
| r3 | to, topi | tu topi | yes |

17 of 42 to listen to first.

## What changed overnight

### The planning session's two changes (about 1.20am), both built

- **The child runs the session; the parent only supervises.**
  - The app never asks a parent anything. "Ibu bapa, betul ke?" is gone.
  - After two tries, a word moves on by itself.
  - A parent may still flip any mark: during the item, and on the card summary.
  - Letters and syllables are now **hear → say it back → tap the one you heard**. The tap moves the review box. The say-it-back step is practice only and never marks anything orange.
  - Orange items no longer drop a box: they stay where they are and come back tomorrow.
  - The app speaks its instructions in Malay (cached ILMU voice), with a mute switch ("Arahan bersuara") in the parent area.
  - Parent-marked mode is a setting, off by default. If a parent flipped more than a third of the marks, the parent area mentions the setting once, quietly. It never asks during the session.
- **Build for the demo path.**
  - Home-screen install: manifest, icons, iPhone tags, a how-to line in the parent area, and no service worker.
  - Every step of the demo path was walked on a phone-size screen (table below).

### What you asked for overnight (all live)

- **Saying the wrong thing now gets feedback.** On letters and syllables, the say-it-back step used to move on silently when the listener did not hear the key word. Now it shows what was heard, turns the key word orange, says "Cuba lagi", plays the sound again and gives one more try; after a second miss it moves gently to the tap, which is what counts. On every listening screen, if no voice reached the listener at all, it says "Tiada suara..." (hold the phone closer, speak louder): **if you see that line on your phone, the microphone is the problem, not the listener.**

- **Spaced repetition like Anki (SM-2).** Each word has an ease (2.5). Read right first time = Good: the gap grows 1, 3, 8, 20 days. Right only after help = Hard: gap ×1.2, ease −0.15. Still orange = Again: ease −0.2, back tomorrow. One deliberate difference from Anki's default: a miss keeps the word's gap (Anki's lapse "new interval" set to 100%), because the listener sometimes mishears and the learning spec says a listener mistake must never undo progress. Boxes for passing a level and "perkataan yang saya boleh baca" are now derived from the gap; progress saved before carries on. Unit-tested (53 tests).
- **Landing trimmed of repeats:** "How it helps" removed, "What works today" no longer repeats How it works, two rules that repeated the steps removed. **Duolingo moved into the comparison table** (no Malay course, it has Indonesian; speaking exercises; practice for learners of its own courses); the comparison column is now "Shows what to practise next", for parents, carers, teachers and learners of Malay, not only parents.

- **The Malay on the website comes from ILMU (`ilmu-v3.1`), not from me.** English is the source of every interface string. `scripts/translate-ui.mjs` sends the English (only the English) in batches of 40, with a glossary of fixed phrases from the specs ("Bagus", "Cuba lagi", "Dengar dulu", "Tekan dan baca", "Tekan yang kamu dengar", "perkataan yang saya boleh baca", the footer line and the allowed claims), checks every answer (same keys, numbers, quoted Malay words, no "salah", no new exclamation marks, glossary kept, not much longer) and writes `shared/ms-ui.json`. Strings with numbers use `{placeholders}` so they go through ILMU too, and the reward examples and sticker names are included. **Result: all 401 interface strings and the 7 spoken prompts are ILMU's; none kept a hand-written draft.** I changed the English of two strings that were ambiguous ("Well read." became "You read it well.", "Now you say it" became "Now say it back") and told ILMU who is spoken to ("kamu" for the child, "anda" for parents), which tap word to use ("tekan") and which spec phrases are fixed; I did not edit its Malay. Not covered: the reading content in `content/curriculum.json` (the planning session had ILMU review it), the parent note's written template (ILMU rewrites the note itself at runtime), and a few fixed glossary words such as "Bagus". Some of ILMU's choices differ from what I wrote, for example the hero now reads "Baca kuat dalam Bahasa Melayu. AI akan dengar."; job 3 in `ILMUCODE_TASKS.md` is a read-through with the screens in view.
- **No "BM" anywhere:** it is "Bahasa Melayu" in the language switch, the note's tabs and all copy.
- **ALIM is now evidence we build on, not a competitor.** Its 2026 UTHM paper (an Android app that listens, tested with preschool children and teachers) reports that 90.0% of children and 93.3% of teachers agreed it helped; that is first in "Research behind it", and "Building on ALIM's research" is a planned item (no contact yet). We only have their published results, not their data. The comparison table keeps Google Read Along, Microsoft Reading Coach and Cikgu ILMU. **Pandai** appears in Planned as a clearly labelled proposal: no contact, no agreement.
- **"Research behind it"** under the learning system: the seven studies the levels and rules draw on, with links.

- **Landing, Apple style, ordered for a judge:** why it matters (a band of sourced numbers, plain dark grey, visible on the first screen), who it is for, how it works (four equal steps in reading order, each with a framed example screen that does not look clickable), what works today, built on ILMU (cost shown as RM 0.06), how it compares, the learning system with its research, how it helps, planned, privacy.
  - Plain blue line icons, one large panel for the 14 levels, compact tiles for what works today, and a centred top bar whose language switch does not move when pressed.
  - **New logo:** a lowercase "b" with two sound waves (read aloud), white on a blue gradient; favicon and home-screen icons regenerated.
  - A "Planned" section with more of the potential: Duolingo has no Malay, all three Rs, schools and districts, sponsors with placeholder rewards (cut on 8 Dec; were RM5, RM3, 50%, 2 kuih, all marked *Contoh*), pricing, and an app-store app.
  - No sideways scrolling, no number or tick badges, and no emoji on the landing: icons are drawn in code.
- **Footer like apple.com:** fine print, then Privacy Policy, Terms of Use and Source Code. The landing no longer repeats links to things already on the page.
- **New pages:** a fuller **Privacy Policy** (phone, server, voice, parent note, limits and logs, children, deletion, contact) and a short **Terms of Use**.
- **No "rung" anywhere a person reads it.** It is "level" in English and "tahap" in Bahasa Melayu. The "Construct 1:" prefix is gone from the level picker.
- **Duolingo-like feel in the session:**
  - a green progress bar that fills;
  - a "Bagus!" or "Belum lagi" strip that slides up for about a second;
  - chunky buttons;
  - a finish screen with tiles for stars, days in a row and words the child can read (no accuracy figure, as the learning spec says).
- **Supervision line on the child's home screen:** "Ibu bapa dan guru: duduk berdekatan dan pastikan anak fokus. AI yang mendengar."
- Earlier in the night, also done:
  - light mode by default with a dark-mode button;
  - "Buat kelas" in the hero;
  - "Built on ILMU" instead of crediting Claude on the site;
  - the learning-system section.

**The README still says plainly that Claude Opus wrote the code**, because the build brief required that and the organisers may read the repo. The website no longer mentions Claude, as you asked. Your call whether to keep the README line; I would keep it.

## What works (and how it was checked)

| Feature | Checked how |
|---|---|
| Landing (light and dark, phone and laptop), footer, Privacy Policy, Terms of Use | Live, screenshots |
| Profile without email, level picker in plain words | Live, phone size |
| Letters and syllables, one action per screen: meet, hear (tap the letter it starts with), pick (tap the picture), say (practice, Langkau); a wrong tap shows the right one and comes back once at the end of the card | A full session by tapping at phone size (8 Dec, about 3.40am); 13 unit tests for the planner and 3 for the choices. The say step was not tried with a voice |
| Sentences: read, all green, question; misread twice → orange, syllables, slow voice, "Cuba lagi", then moves on by itself; wrong answer highlights the answer words | Live, phone size, real ILMU listener with a stand-in microphone playing ILMU's voice |
| Card summary with parent flip, read-again card, finish screen with tiles, sticker and the ILMU-rewritten note with read-aloud | Live, same run |
| Parent area: 2-second touch hold (pointer events), week, level, top confusion and tip, last note, settings, mute switch, home-screen how-to (the example reward and the learning-Malay switch were cut on 8 Dec) | Live, phone size |
| Demo class with swipe hint on phones | Live, phone size |
| Manifest, icons and iPhone tags served correctly | `curl`: `application/manifest+json`, `image/png` |
| Spoken prompts cached; unknown prompt keys refused | `/api/say?p=tap` 200 audio, `?p=hello` 404 |
| Spending caps before any ILMU call | `/api/health` |
| Unit tests | 49 pass (`npm test`) |
| Round trip through the live listener | 13/13 (`npm run test:roundtrip`), re-run at about 2.10am on the final Worker |
| Cold-user checks by a cheaper model | Two runs; the first run's findings were fixed (labels, wording, the hold button, the two "e" cards now show their key words); see the final report for the second |

## Cut or not done

- **A real child's voice: untested.** This is the main open question for the judges too.
- **iPhone recording (mp4) through ILMU: untested.** The app sends Safari's format as is; the Worker accepts `audio/mp4`.
- No offline mode or service worker (on purpose), no sign-in, no pricing, no real partners: all labelled planned.
- Passage cards (level 14) were not walked in the browser tonight; they use the same per-sentence path as sentences.

## Decisions I made this morning (8 Dec build; undo any of them)

1. **A pick (tap the picture) always shows three pictures.** Five key words have no picture (ekor, pipi, kita, siku, dada), so those letters get the other tap or the say step instead.
2. **The hear screen shows the picture but never the key word**, so the child listens rather than matching letters by sight.
3. **A tap that comes back moves its choices** (rotated), so the child cannot answer by position.
4. **Letter and syllable wordings are separate strings** ("Huruf apa permulaannya?" and "Suku kata apa permulaannya?"): ILMU's first Malay said "huruf" for syllables too.
5. **The say step gives two tries** (the old one gave one), then moves on with "Cubaan yang baik"; a listener that has not answered in 8 seconds counts as not heard, so no screen hangs.
6. **Ulang kaji takes due items from any level** (up to 15), not only levels at or below the child's, so the count on the home matches what the session takes; it ends with the usual read-again card.
7. **Your ILMU balance** is kept by the Worker from ILMU's `x-ilmu-payg-balance-myr` header (there is no balance endpoint) and written to KV at most once a minute. It was on the landing until you asked to remove it at about 4.45am; `/api/health` still shows it.
8. **Cerita saya asks for four sentences and keeps the two or three that pass**, from the child's words plus 40 everyday words from the sentence cards (the first prompt with all 234 words passed 1 in 4). Temperature 0.4, one retry naming the refused words. Each story uses one of the 300 daily parent-note allowances.
9. **The story's slow voice can speak a whole story sentence** (`/api/say?word=` takes up to 24 words, each must be a card word), not only one word as the brief said, so "Dengar perlahan-lahan" works on the story.
10. **On the path, only the child's level shows nodes**; levels below fold to one line each (tap to practise) and levels above are locked lines. Within the child's level, lessons after "Mula" are locked, as the brief says.
11. **The English meanings (`gloss`) are no longer shown anywhere**, with the learning-Malay mode gone.
12. **`npm run test:roundtrip` passed 13 of 13 on the live site at 4.18am**, after the last Worker change (the listening route now also notes ILMU's balance, and `tokenize` splits on fullwidth punctuation): sentences, single words, and the misreadings "buka", "babu", "kaca" still go orange.
13. **I committed `spec/NEXT_BUILD.md`** (the planning session's brief) so the pointers to it in this file and the README work in the public repo. It names where the Cloudflare token lives on your machine but holds no secret.
14. Every new interface string went through `scripts/translate-ui.mjs`: **425 strings, all ILMU's**. Two of its answers changed quoted words and kept my draft, so I reworded the English (no quotes) and re-ran until none kept a draft.

## Decisions I made overnight (so you can undo any of them)

1. **Alias safety rule.** Calibration produced 87 "heard as" spellings. 27 could have let a real misreading turn green ("kaca" for "kacang", "bintu" for "pintu", "semua" for "semut"), so I dropped them by rule (`riskyAlias` in `shared/align.ts`); 60 remain. A correct "kacang" heard as "kaca" now goes orange and comes back tomorrow.
2. **Asking to hear a word before reading counts as help**, so it is not "right on the first try" on reading levels.
3. **Placement** uses 4 words per word level but **2 sentences** and **1 passage**, to stay near 2 minutes.
4. **Superseded 8 Dec (slice 1):** the voice now says only the key word on letter levels (`/api/say?part=key`), never the bare letter or "a, ayam".
5. **The say step on letters has a "Langkau" (skip) button** and two tries, so a shy child never gets stuck.
6. **A wrong tap brings the exercise back once** at the end of the same card; the second answer is the one that counts.
7. **When there is no listener at all** (or the microphone is refused), reading levels switch to parent-marked for that session, as the learning spec says. The line on screen says why and how to allow the microphone. It is the only case where a parent marks.
8. **A wrong answer to a comprehension question waits for the child's "Seterusnya"** so they can look at the highlighted answer; everything else moves on by itself.
9. **The progress bar replaced the dots** the learning spec mentions, because you asked for a Duolingo feel.
10. **Duolingo claim:** the site says only what I could check, that Duolingo's own course list has Indonesian but no Malay (8 Dec 2026). I found no statement either way about plans to add Malay, so the site does not claim any.
11. Parent note: up to 450 characters. Sentences are quoted without their full stop. Chinese and Tamil templates were machine-written; job 1 in `ILMUCODE_TASKS.md` checks them. Tamil always uses the template and the phone's own voice.
12. The demo class's numbers are made up but consistent with each pupil's level.
13. **"The ILMU-written Malay text"** turned out to be the planning session's instruction that the website's Bahasa Melayu comes from `ilmu-v3.1`. It is done: see "What you asked for overnight" above.

## Things to know

- **After any deploy, wait about a minute before testing.** For about 60 seconds Cloudflare can serve the new page with the old script. The page retries itself up to three times, but don't demo in the minute after a deploy. Seen this morning: right after the slice 6 deploy, one load came up **unstyled** (an old cached page pointing at a stylesheet the deploy had replaced); a reload fixed it. The last deploy was at about 4.50am (commit with the level lists, after 06282a8).
- Per-visitor limits are now 1,500 clips and 150 notes a day, because judges in one office may share an address. The site-wide daily caps below still bound the spend.
- Daily caps reset at midnight Malaysia time: 4,000 seconds of listening, 20,000 characters of speech, 300 notes. Usage an isolate has not flushed (up to a minute's worth) can be lost, so the counter can drift slightly low. Your real limit is the ILMU credit.
- **ILMU balance: RM18.47 at 3.56am on 8 Dec**, read from ILMU's own header (the landing shows it live). This morning's build spent a few sen: about 60 new short clips (key words, prompts), about 30 translation calls, a dozen story requests.
- **ILMU spend overnight, my estimate: about RM1 to RM2** (speech cache, calibration, three round-trip runs, a few dozen notes, the spoken prompts, a few test sentences, 42 letter clips through the listener, and about 45 calls to `ilmu-v3.1` for the interface text, whose price I do not know). Please check the balance in the ILMU console; I could not read it.
- A test class **"Ujian malam" (43KPSK)** is left on the server with no pupils. Harmless.
- The demo class table shows "K" numbers taken from the level descriptions in the curriculum. The learning spec says to confirm the eight constructs with a Year One teacher.

## Test flags

- `?ilmu=off` makes this tab act as if ILMU were down (`?ilmu=on` undoes it).
- `?today=2026-12-11` sets a test date on this device (`?today=clear` removes it). Good for the week view and for making items due ("Ulang kaji").

## 5-minute test script (for you or a real user)

1. Home page → **Cuba sekarang**: straight into the first letters lesson (a profile called Aina is made for you, no form).
2. **Semakan ringkas** (2 minutes), or pick a level.
3. On a word card, misread one word on purpose. Watch: orange, syllables, slow voice, "Cuba lagi", then it moves on by itself.
4. Finish: stars, sticker, tiles, the parent note. Switch the note to English, then 中文. Tap **Bacakan**.
5. **Ibu bapa** (top right; opens at once, no hold since 10 Dec) → week dots, today's new and due counts, level, top confusion and tip, settings.
6. Landing → "Untuk siapa" → Guru → **Lihat kelas contoh**: the sample class a teacher would see (creating and joining classes is planned).

## Video shot list: the nine-step demo path (about 90 seconds)

This is the demo path from `BUILD_SPEC.md` section 2, in the order a judge will follow it.

1. **Landing page**, then **Cuba sekarang** (8 s). Let the top of "Kenapa ini penting" show under the hero.
2. **Cuba sekarang** goes straight into the first letters lesson (no profile form); later, the home: the path with "Mula", "Ulang kaji: N", and "Semakan ringkas" for a child who can already read (8 s).
3. **One letter or syllable lesson**: meet "ba 👕 baju", hear "baju" and tap "ba" out of three, see "ba" and tap the shirt, then "Sebut: baju" into the microphone; "Bagus!" (15 s).
4. **One word card**: a word read right turns green; a misread word turns orange, shows its syllables, is said slowly, is tried again, and the app moves on by itself (15 s).
5. **One sentence with its question** (10 s).
6. **The finish screen**: stars, sticker, and "Perkataan yang saya boleh baca"; then **Cerita saya**: ILMU's three-sentence story from the child's own words, with the line saying every word was checked (12 s).
7. **The parent area**: tomorrow's note in Bahasa Melayu and one other language, read aloud; the week; today's new and due counts (15 s).
8. **The sample class** in the teacher view, from the "Lihat kelas contoh" link in the landing's Guru tile (8 s).
9. **Light and dark mode**, and the app opening from the **home screen** (10 s).

End on the live link.

## Draft submission text (edit freely; I did not open the form)

> **Why:** 48,636 Year One pupils had not mastered reading, writing and counting in 2025, and the yearly fall has slowed to 1,041. From 2027 children may start Year One at six. The "learn Malay" apps on the app stores are for people who can already read; none we checked is for a child learning to read, and none listens.
>
> **Baca Kuat** is for a Year One child learning to read Bahasa Melayu, five minutes a day at home. The child reads aloud and ILMU's speech model (`ilmu-asr-v4.2`), built for Malaysian speech, listens: words heard clearly turn green, the rest turn orange and get help on the spot (syllables, a slow ILMU voice from `ilmu-tts-v2.1`, one more try), then the app moves on by itself. Letters and syllables come as short exercises with one action per screen (hear a key word and tap its first letter, tap the picture, say the word). Review is spaced like Anki, and the child's home shows what is due today. New this week: once a child has read six words, ILMU's text model writes a three-sentence story from those words; every word is checked against the app's own word list before the child reads it aloud. The app speaks every instruction, so a parent or teacher only sits nearby, then gets one short note on what to practise tomorrow in Bahasa Melayu, English, Chinese or Tamil, reworded by `ilmu-mini-v3.3` from numbers only. A class code shows a teacher each child's level. No accounts, and no audio is stored.
>
> **Limits, plainly:** no child has used it yet; the listener mishears, more so on single words; it cannot promise that a child will learn to read.
>
> Real user: _(fill in from the drill: "Tested by the builder (an adult) on [phone], 8 Dec: [N] checks, [✅] as expected; [one finding]. No child has used it yet." Then, as related evidence and clearly not ours: "ALIM (UTHM, 2026), a different Malay reading app that listens, reports 90.0% of children and 93.3% of teachers agreed it helped reading." Wording in `DRILL.md`.)_
>
> Live: https://bacakuat.pages.dev · Code: https://github.com/harithnabilf/baca-kuat

**How it was built (honest version, for any field that asks):**

> I planned the product and wrote the build spec with Claude. The code was written by Claude Opus (Anthropic) in an overnight Claude Code session, working from that spec, with its full commit history on GitHub. The product runs on the ILMU API: `ilmu-asr-v4.2` listens, `ilmu-tts-v2.1` speaks and `ilmu-mini-v3.3` rewrites the parent note and writes the story. The Bahasa Melayu interface text was written by ILMU (`ilmu-v3.1`). _(Add a line here for anything you do in ILMUcode.)_

## From the learning spec, section 11 (still yours to do)

- Read through the word list in `content/curriculum.json` once.
- Listen to letters and syllables on levels 1 to 3 (see "Check this first", step 4).
- Read five words and two sentences in your own voice, then misread two (same as "Check this first").
- Confirm the eight constructs with a Year One teacher, or soften the level descriptions to "urutan kemahiran membaca awal".
