# Good morning: Baca Kuat

- **Live:** https://baca-kuat.harithnabilf.workers.dev
- **Repo:** https://github.com/harithnabilf/baca-kuat (every commit pushed; the live site matches the last commit)
- **Demo class (no sign-in):** https://baca-kuat.harithnabilf.workers.dev/guru/demo

## Check this first (10 minutes, on your own phone)

Nobody has read into the live app with a real voice yet. Everything below was tested with ILMU's own synthetic voice or with the parent buttons. Do this before anything else:

1. On your phone (ideally one Android with Chrome **and** one iPhone with Safari), open the live link, tap **Cuba sekarang**, make a profile, choose **Saya pilih sendiri → 4. Perkataan dua suku kata**.
2. Allow the microphone. Read five words normally. Count how many turn green.
3. Deliberately misread two (say "buka" for "buku", "babu" for "dadu"). They should turn orange, show the syllables and say the word slowly.
4. Pick rung 12 (Ayat mudah) and read two sentences.
5. Listen to a few letters on rung 1 ("a", "i"). The learning spec warns the voice might say some letters by their English names. If it does, those cards need a different `say` text in `content/curriculum.json`.

If the listener is poor with your voice: the app still works, because after two tries it asks "Ibu bapa, betul ke?", and you can switch any rung to parent-marked in the parent area.

## What you asked for this morning (all live)

- Planned ideas are shown in full on the home page; no click needed.
- The hero names Bahasa Melayu and reads better: "Read aloud in Bahasa Melayu. The AI listens." / "Baca Bahasa Melayu dengan kuat. AI mendengar."
- "How it works" is four numbered steps in one row (two on a tablet, stacked on a phone) instead of boxed cards.
- The hero buttons are **Cuba sekarang** and **Buat kelas**. The demo class is offered after that: on the teacher page, and on a new class while it has no pupils. Name fields focus themselves, so a parent only types a name and taps Create.
- "Why this matters" now has four sourced numbers, why now, how it helps, and source links.
- New section: "How the learning system works" (the 14 rungs, drawn from the curriculum, and six rules).
- "How it was built" is now **"Built on ILMU"**: the three models and what each does, the cost per minute, the fallback. It no longer mentions Claude, as you asked. **The README still says plainly that Claude Opus wrote the code**, because the build brief required that and the organisers may read the repo. Your call whether to keep it; I'd keep it.
- Light mode by default, with a moon/sun button in the top bar. The parent area still offers "Ikut sistem".

## What works (and how it was checked)

| Feature | Checked how |
|---|---|
| Profiles, placement (r4 → r8 → r12 → r13, or down to r3 → r1), pick a rung | Live, phone size |
| Listen mode on word rungs: green, orange, syllables, slow voice, "Ibu bapa, betul ke?" | Live with a fake mic playing ILMU's own voice |
| Echo mode (rungs 1–3): voice first, parent taps Bagus or Cuba lagi | Live, ILMU off |
| Review card first on a new day, new card, read-again card, finish | Live with `?today=` |
| Second session on the same day is review only | Fixed overnight (it was teaching 4 new words), unit test, live |
| Parent note in BM, English, Chinese (ILMU rewrite) and Tamil (template), read aloud | Live |
| Parent area: hold-to-enter gate (Enter key works too), week view, rung − / ＋, parent-marked, rewards unlock at 5 of 5 days, settings, delete everything | Live; delete also emptied the class record on the server |
| Teacher: create class, parent joins with the code, child appears; demo class | Live |
| ILMU unavailable: browser speech, then parent taps; template note | Live with `?ilmu=off`. A browser that refuses the mic now hands over to parent taps (it used to mark the child orange) |
| Light and dark, phone and laptop | Live |
| Spending caps before any ILMU call | `/api/health`; the counter persisted the round-trip usage |
| Unit tests | 46 pass (`npm test`) |
| Round trip through the live listener | 13/13 (`npm run test:roundtrip`) |

## Cut or not done

- **Real child voice: untested.** This is the main open question for the judges too.
- **iPhone recording (mp4) through ILMU: untested.** The app sends Safari's format as-is; the Worker accepts `audio/mp4`. Check on an iPhone first.
- Sentence and passage cards were driven by parent taps and the round-trip script, not by the fake mic in the browser.
- No PWA or offline mode, no sign-in, no pricing, no real partners: all on the "Planned, not built" list.

## Decisions I made overnight (so you can undo any of them)

1. **Alias safety rule.** Calibration produced 87 "heard as" spellings. 27 could have let a real misreading turn green ("kaca" for "kacang", "bintu" for "pintu", "semua" for "semut"), so I dropped them by rule (`riskyAlias` in `shared/align.ts`); 60 remain. A correct "kacang" read as "kaca" by the listener now goes orange, and after two tries the parent decides. This goes beyond the learning spec's calibration rule, on the side of caution.
2. **Asking to hear a word before reading counts as help**, so it is not "right on the first try" (otherwise a child could echo instead of read, and placement would overshoot). Echo rungs are not affected.
3. **Placement** uses 4 words per word rung but **2 sentences** on sentence rungs and **1 passage**, to stay near 2 minutes. On those rungs it needs 2 of 2.
4. Sentence cards hold 3 items; a second session on the same day is review only (practice of seen words, labelled "Ulang kaji").
5. Parent note: up to 450 characters. Chinese and Tamil templates were machine-written and add the tip in English as "(Tip: …)". **Need a native check**; job 1 in `ILMUCODE_TASKS.md` does that.
6. Tamil notes always use the template (the ILMU voice has no Tamil) and the phone's own voice reads them, if it has one.
7. The demo class's numbers are made up but consistent with each pupil's rung.

## Things to know

- **After any deploy, wait about a minute before testing.** For ~60 seconds Cloudflare can serve the new page with the old script. The page now retries itself up to three times, but don't demo in the minute after a deploy.
- The daily caps reset at midnight Malaysia time: 4,000 seconds of listening, 20,000 characters of speech, 300 notes. Usage that an isolate has not flushed (up to a minute's worth) can be lost, so the counter can drift slightly low. Your real limit is the ILMU credit.
- **ILMU spend overnight, my estimate: about RM1** (speech cache 417 clips; calibration 432 spoken + 432 listened clips; two round-trip runs; a few dozen notes). Please check the balance in the ILMU console; I could not read it.
- A test class **"Ujian malam" (43KPSK)** is left on the server with no pupils. Harmless.
- Teacher table shows "K" construct numbers taken from the rung descriptions. The learning spec says to confirm the eight constructs with a Year One teacher; if you can't, consider softening those descriptions (that file belongs to the planning session).

## Test flags

- `?ilmu=off` makes this tab act as if ILMU were down (`?ilmu=on` undoes it). Good for showing the fallback in the video.
- `?today=2026-12-11` sets a test date on this device (`?today=clear` removes it). Good for showing the week view and the reward unlocking.

## 5-minute test script (for you or the real user)

1. Home page → **Cuba sekarang** → name and avatar → **Buat profil**.
2. **Semakan ringkas** (2 minutes), or pick rung 4.
3. Read a card. Misread one word on purpose. Watch: orange, syllables, slow voice, try again, then "Ibu bapa, betul ke?".
4. Finish: stars, sticker, the parent note. Switch the note to English, then 中文. Tap **Bacakan**.
5. Top-right people icon → hold the lock 2 seconds → parent area: week dots, rung, top confusion and tip.
6. Home → **Buat kelas** → copy the code → in the parent area, join the class → refresh the teacher page: the child appears.

## Video shot list (about 90 seconds)

1. Home page, scroll past the numbers (5 s).
2. Create a profile on a phone (5 s).
3. The child reads "buku": green. Misreads a word: orange, syllables light up, slow voice (20 s).
4. "Ibu bapa, betul ke?" and the parent taps (5 s).
5. Finish: stars and a Malaysian sticker (5 s).
6. Parent note in BM, then 中文, then **Bacakan** playing (15 s).
7. Parent area: week dots and the family reward (10 s).
8. Teacher view with the class code, then the demo class's confusions (10 s).
9. `?ilmu=off`: the app keeps going with parent taps (5 s).
10. End on the live link (5 s).

## Draft submission text (edit freely; I did not open the form)

> **Baca Kuat** helps a child aged 5 to 8 practise reading Bahasa Melayu aloud for five minutes a day at home. The child reads a card; ILMU's speech model (`ilmu-asr-v4.2`) listens and marks each word it heard clearly in green, and words it did not hear clearly in orange to try again, with syllables and a slow ILMU voice (`ilmu-tts-v2.1`) as help. The parent decides when it matters and gets one short note on what to practise tomorrow, in BM, English, Chinese or Tamil, reworded by `ilmu-mini-v3.3` from numbers only. A 14-rung ladder, spaced review and a class code for teachers complete it. No accounts, and no audio is stored.
>
> Why: 48,636 Year One pupils had not mastered reading, writing and counting in 2025, and the yearly fall has slowed to 1,041. From 2027 children may start Year One at six.
>
> Real user: _(fill in: who tried it, how many sessions, one sentence from them)_
>
> Live: https://baca-kuat.harithnabilf.workers.dev · Code: https://github.com/harithnabilf/baca-kuat

**How it was built (honest version, for any field that asks):**

> I planned the product and wrote the build spec with Claude. The code was written by Claude Opus (Anthropic) in an overnight Claude Code session, working from that spec, with its full commit history on GitHub. The product runs on the ILMU API: `ilmu-asr-v4.2` listens, `ilmu-tts-v2.1` speaks and `ilmu-mini-v3.3` rewrites the parent note. _(Add a line here for anything you do in ILMUcode.)_

## From the learning spec, section 11 (still yours to do)

- Read through the word list in `content/curriculum.json` once.
- Listen to letters and syllables on rungs 1–3 (see "Check this first", step 5).
- Read five words and two sentences in your own voice, then misread two (same as "Check this first").
- Confirm the eight constructs with a Year One teacher, or soften the rung descriptions to "urutan kemahiran membaca awal".
