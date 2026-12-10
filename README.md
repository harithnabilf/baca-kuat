# Baca Kuat

For Year One children learning to read Bahasa Melayu. A child reads aloud for about five minutes a day; ILMU's speech model, built for Malaysian speech, listens and marks the words it did not hear clearly, and the session moves on by itself. A parent or teacher just sits nearby and keeps the child focused, and gets one short note on what to practise tomorrow, in Bahasa Melayu, English, Chinese or Tamil.

**Live:** https://bacakuat.pages.dev

Student prototype for ILMUcode: Jom Bina (YTL AI Labs), December 2026. **Not a Ministry of Education tool, not an assessment and not a diagnosis.** It is home practice.

## Who it is for

- **Children aged 5 to 8** who are learning to read Bahasa Melayu, especially before and during Year One.
- **Parents** who want to help for a few minutes a day. Young children lose focus quickly, so the parent's job is to keep the child going, not to check every word. Many parents are more at home in English, Chinese or Tamil than in Malay, so the note comes in their language.
- **Teachers**: a sample class at [/guru/demo](https://bacakuat.pages.dev/guru/demo) shows what a teacher would see (each child's level, minutes and most frequent confusions). Creating and joining classes with a 6-character code is built but switched off on the site and listed as planned, because a judge could not test it alone.

Why it matters: in 2025, 48,636 Year One pupils had still not mastered reading, writing and counting, and the yearly fall had slowed to 1,041 (Deputy Education Minister, Dewan Rakyat, 28 Oct 2026, reported by [The Star](https://www.thestar.com.my/news/nation/2026/10/28/progress-in-tackling-year-one-pupils039-basic-skills-issues-has-slowed-dewan-rakyat-told)). School starts again on 4 January 2027, so December is practice time at home. Duolingo's course list has Indonesian but no Malay (checked 8 December 2026).

## How a session works

The child runs it. The app speaks its instructions aloud in Malay ("Tekan dan baca", "Bagus!", "Cuba lagi", "Dengar dulu", "Tekan yang kamu dengar", "Cukup untuk hari ini. Jumpa esok."), so a child who cannot read the buttons yet can carry on alone. A parent can switch the voice off in settings.

1. The child picks their avatar. No account, no email. Their home is a path: each level a unit with one node per lesson (a new card), done lessons ticked, the next one marked "Mula", every other level and lesson open to start (nothing locked since 10 Dec); plus **Ulang kaji: N** (due today) and, once six words are read, **Cerita saya**.
2. **Letters and syllables (levels 1 to 3): one action per screen.** A new letter is met first (the letter, its picture and its key word, "a 🐔 ayam", with the voice saying "ayam"). Then short exercises: hear "ayam" and tap the letter it starts with; see "a" and tap the picture that starts with it; see "Sebut: ayam" and say it. **The taps are what count.** Saying the word is practice: it never marks anything wrong, and "I am" counts for "ayam". A wrong tap shows the right answer, says the word, and comes back once at the end of the card. The voice says only the key word, never a bare letter.
3. **Words, sentences and short passages (levels 4 to 14):** the child taps the microphone and reads; recording stops by itself after a short silence. ILMU speech-to-text listens. Words it heard clearly turn green; words it did not hear clearly turn orange. Orange means "not heard clearly", not "wrong". On a new-word card each word is read first, then met once more another way, one action per screen: tap its syllables into order, tap the word for its picture, or tap the word you hear among near neighbours (buku, buka, bulu). Reading decides; a wrong tap only takes away "right first time".
4. **Cerita saya (my story):** once a child has read six different words, ILMU's text model writes two or three short sentences from those words. The phone sends only card ids; the Worker (`POST /api/story`) checks every word against the app's own word list, 2 to 6 words a sentence, at least three of the child's words, one retry, and otherwise shows a sentence from level 12 that it does not call AI-written. The child reads it aloud and the listener marks it sentence by sentence. It earns a star and never moves a review gap. The check is word by word, not meaning.
4. Help comes in steps: wait, show the syllables, say it slowly, try again. **After the second try the app moves on by itself.** It never stops to ask a parent anything. A parent may tap any word's mark to flip it at any time, and on the card summary.
5. Each item ends with a short green "Bagus!" or a gentle orange "Kita baca lagi esok" strip, and a bar at the top shows progress through the card.
6. A session is a short review, one new card, sometimes a second, then the orange items again. New items stop after about 8 minutes.
7. At the end: stars, a Malaysian sticker for the first session of the day, tiles for stars, days in a row and words the child can read, and the parent's note for tomorrow, which can be read aloud.

**Spaced repetition works like Anki's SM-2 scheduler.** Each item has an ease (2.5 to start). Read right first time (Anki's Good), its gap grows by the ease: 1 day, then 3, then 8, then 20. Right only after help (Hard), the gap grows by 1.2 and the ease drops by 0.15. Still orange after two tries (Again), the ease drops by 0.2 and the item comes back tomorrow, but its gap is kept (Anki's lapse "new interval" at 100%), so a listener mistake can never undo progress. At most one step of growth per item per day. The review boxes used for passing a level and for "perkataan yang saya boleh baca" are derived from the gap (box 2 means it was read right on two different days). See `shared/scheduler.ts`. The child's home shows **Ulang kaji: N**, the items due today; tapping it runs a review-only session of every due item, up to 15. The parent area shows new today, due today and words the child can read.

The learning rules (boxes, review days, placement, when a level is passed, the parent note) are in [`spec/LEARNING_SYSTEM.md`](spec/LEARNING_SYSTEM.md). The reading content is in [`content/curriculum.json`](content/curriculum.json).

## What is live

- 14 levels, 248 cards, from vowels to short passages with a comprehension question.
- A 2-minute placement check (optional, one tap from the child's home), or pick a level by hand.
- Listening with ILMU (`ilmu-asr-v4.2`), one word per clip on word levels and one sentence per clip above that, lined up with the card by exact match or a **calibrated alias** (see below). No fuzzy letter matching on reading levels, because a real misreading like "buka" for "buku" must stay orange. Only the say-the-key-word practice on letter levels, which never moves a review gap, accepts a word that sounds the same.
- A slow Malay voice for every item and every word of every sentence, and the spoken prompts (`ilmu-tts-v2.1`), cached so each text is made once.
- Parent note in Bahasa Melayu, English, Chinese and Tamil: built from numbers and card ids only, rewritten by `ilmu-mini-v3.3` for Bahasa Melayu, English and Chinese, checked, and read aloud. The child's nickname is added on the phone and never sent to the model. Tamil uses the written template and the phone's own voice.
- Parent area, one tap on **Parents** (the 2-second hold was removed on 10 Dec): week view with one rest day a week, minutes, words the child can read, top confusion with a tip, level − / ＋, an optional parent-marked mode (off by default), spoken prompts on or off, theme, languages, how to add the app to the home screen, and delete everything.
- Teacher view: a sample class with made-up pupils at [/guru/demo](https://bacakuat.pages.dev/guru/demo) (and at /guru). Creating a class and joining it from the parent area are planned; the Worker routes for them remain.
- **Try it now / Cuba sekarang**, the landing's one button: a first visit starts with the main feature, five quick screens before any sign-up, two spoken and three heard (say "ayam" into the mic, hear "ikan" and tap its first letter, say "ikan", hear "ubi" and tap, hear "oren" and tap; ILMU checks each spoken word). Then the child's name and picture, then straight to the child's home with all 14 levels open. The 2-minute speaking check is still there, one tap away on the home, but no longer comes first. One child per phone: after that, Try it now goes straight to today's reading. (Since 10 Dec, at the owner's request: "make it short ... unlock all the other levels also, don't lock anything". From 8 Dec, about 10.10am, a first visit had three spoken screens and then the check came first; before that it got a ready-made "Aina" and the first letters lesson.)
- **The look (8 Dec, about 10am, from `spec/REDESIGN.md`):** a playful, game-like style in our own palette (blue actions, green for right, amber for "try again", gold stars, never red), chunky 3D buttons and cards, Nunito for the interface while the words a child reads keep the phone's own font, and a mascot, **Cil the kancil** (a mouse-deer from the Malay folk tales), drawn in code: on the landing, the name screen, the child's path, the feedback banner, beside the mic while it listens, and cheering on the finish screen.
- **Add to home screen** on Android and iPhone: a web app manifest, PNG icons and an apple-touch-icon. No service worker and no offline mode: the listening runs on ILMU's servers, so the app needs the internet.
- Works when ILMU does not: the browser's own speech recognition and voice. If there is no listener at all (or the microphone is refused), letters and syllables still work by tapping, and the reading levels switch to parent-marked for that session, with one line saying why. The parent note falls back to the written template.
- Light by default with a dark-mode button, phone and laptop, Bahasa Melayu and English interface. **The Bahasa Melayu interface text is written by ILMU** (see below).
- [Privacy Policy](https://bacakuat.pages.dev/privasi) and [Terms of Use](https://bacakuat.pages.dev/terma) pages.

What is planned and not built is on the home page and at [/rancangan](https://bacakuat.pages.dev/rancangan), each item labelled *Dirancang / Planned*.

## The Bahasa Melayu interface text comes from ILMU

English is the source of every interface string. `scripts/translate-ui.mjs` collects them, sends only the English to `ilmu-v3.1` in batches of 40 with a glossary of fixed phrases from the specs (for example "Bagus", "Cuba lagi", "Dengar dulu", "Tekan dan baca", "perkataan yang saya boleh baca", the footer line and the allowed claims about the AI), and checks every answer mechanically: same keys, numbers and quoted Malay words kept, no "salah", no new exclamation marks, the glossary kept, nothing much longer than the source. The result is `shared/ms-ui.json`; the app and the spoken prompts read the Malay from there. A string that fails twice keeps a hand-written draft and is listed when the script runs. Run it by hand at build time (`node scripts/translate-ui.mjs` sends only new strings; `--all` sends everything), never at runtime.

## How it compares

| | Listens to reading | Bahasa Melayu | Shows what to practise next |
| - | - | - | - |
| Baca Kuat (ready to use now, no sign-in) | Yes | Yes | Yes, for parents and carers (a note in 4 languages), and teachers (a class view) |
| [Duolingo](https://www.duolingo.com/courses/all) | Speaking exercises | No (it has Indonesian) | For learners of its courses |
| [Learn Malay (Beginners), BNR Languages](https://apps.apple.com/my/app/id6473058602), an example of the App Store's learn-Malay courses (4.7 from 106 ratings in Malaysia, 8 Dec 2026) | Not in its listing | As a new language, for people who can already read | Not for children |
| [Google Read Along](https://support.google.com/readalong/answer/12281788?hl=en) | Yes | No | No |
| [Microsoft Reading Coach](https://support.microsoft.com/en-us/education/learning-accelerators/reading-coach-language-settings) | Yes | Text can be pasted in | Word practice |
| [Cikgu ILMU](https://www.ilmu.ai/cikguilmu) (YTL) | No | Yes | Explains homework |

Duolingo's course list has Indonesian but no Malay (checked 8 December 2026). The App Store's learn-Malay courses teach Malay as a new language to people who can already read; of those we checked, none is for a child learning to read and none listens to the learner speak (its listing says "for travel, study, work"; reviewers' complaints were ads, lag and one mispronounced word). From each product's own pages; none is connected with Baca Kuat.

## What we know and what we do not

- No child has used it yet. A child's voice has not been tested.
- The listener mishears, more so on single words ("ayam" came back as "I am"). An orange mark means "not heard clearly", and a parent can change any mark.
- On letter levels the voice says a key word rather than the bare letter sound: one letter clip was heard wrong and the rest were never checked by ear.
- The word list was not reviewed by a teacher. The iPhone microphone was not tested.
- It cannot promise that a child will learn to read. The research is for the method (read aloud, help on the spot, short spaced practice), not for this app.
- Next: a small trial with Year One children with a reading check before and after; letter sounds recorded by a teacher; a teacher's review of the word list; calibration on children's voices.

## Research behind the learning system

- Children and teachers welcome a Malay reading app that listens: ALIM (AI Literasi Interaktif Bahasa Melayu), UTHM, 2026, reports that 90.0% of children and 93.3% of teachers agreed it helped reading (abstract). https://periodical.uthm.edu.my/index.php/mari/article/view/21606 . Building on its findings with the ALIM team is on the planned list (no contact yet).
- Reading Malay starts from syllables: Lee, Low, Lee et al., *An Early Reading Assessment Battery for Multilingual Learners in Malaysia*, Frontiers in Psychology, 2020. https://pmc.ncbi.nlm.nih.gov/articles/PMC7365852
- Phonics and syllables for Malaysian children: *Perbandingan Kaedah Huruf dan Kaedah Fonik Bacaan Pintar*, International Journal of Modern Education 8(30), 2026. https://gaexcellence.com/ijmoe/article/download/7851/6931/25086
- A Malay phonics intervention: *Kajian Malaysia* 39(1), 2021. https://ejournal.usm.my/km/article/view/km_vol39-no-1-2021_4
- Parents helping at home: Sénéchal, meta-analysis of parent involvement in learning to read (summary by Carleton University). https://carleton.ca/cllr/parents-and-educators/parent-involvement-and-learning-to-read-meta-analysis/
- A reading tutor that listens: Mostow et al., Project LISTEN Reading Tutor, What Works Clearinghouse review. https://ies.ed.gov/ncee/WWC/Study/95240
- Spaced review: Seabrook, Brown and Solity, 2005, on distributed practice in teaching reading. https://parentingscience.com/spaced-learning/
- Rewards and motivation: Deci, Koestner and Ryan, 1999. https://pubmed.ncbi.nlm.nih.gov/10589297/

The full notes, with what each source was used for, are in [`spec/LEARNING_SYSTEM.md`](spec/LEARNING_SYSTEM.md).

## Calibration and the round-trip test

The speech model sometimes writes a correctly read Malay word another way: "buku" comes back as "book", "kucing" as "kuching". `scripts/calibrate.ts` speaks every reading item with two ILMU voices, sends it through the listener exactly as the app does, and records what came back for a correct reading. Anything that is not the word itself, and is not another word in the curriculum, becomes an alias in [`content/heard-as.json`](content/heard-as.json).

An alias must never be what a child says when they misread the word, or a real mistake would turn green. So `riskyAlias()` in `shared/align.ts` drops any alias that is the word with its ending cut off ("kaca" for "kacang"; a nearly silent final "h" is allowed), the word with its first consonant swapped among b, p, d, t and f ("bintu" for "pintu"), the word without its "ng" or "ny", or one of a short list of real words ("semua" for "semut"). The run on 8 Dec: 432 clips gave 87 aliases; 27 were dropped by that rule and **60 aliases across 50 items** remain. A unit test checks every alias in the file against the rule.

`scripts/roundtrip.ts` checks the whole path on the live site: the app's own voice for a card goes through `/api/listen` and the app's matcher, and so do deliberate misreadings. Result on 8 Dec: **13/13 passed**, including "buka" said for "buku", "babu" for "dadu" and "kaca" for "kacang" (all orange), and a sentence with one word swapped (only that word orange).

These tests use a synthetic adult voice. **The listener has not yet been tested with real children's voices**, which is the main open question.

## How to run

Needs Node 22 or later.

```sh
npm install
cp .dev.vars.example .dev.vars   # then put your ILMU key in .dev.vars
npm run build
npx wrangler dev                  # app and API on http://localhost:8787
```

`npm run dev` runs the front end alone with Vite and sends `/api` to the live site.

Tests:

```sh
npm test                 # unit tests (92): matching, the lesson planner, scheduler, tap choices, curriculum, parent note
npm run typecheck
npm run test:roundtrip   # speak, listen and match through the live site (uses a little ILMU credit)
npx tsx scripts/filter-aliases.ts   # re-apply the alias safety rule to content/heard-as.json (no ILMU calls)
node scripts/warm.mjs --prompts-only   # cache the spoken prompts (node scripts/warm.mjs for everything)
node scripts/make-icons.mjs            # remake the home-screen PNG icons from public/icon.svg (needs Chrome or Edge)
node scripts/translate-ui.mjs          # Bahasa Melayu interface text from ilmu-v3.1 (new strings only; --all for every string)
npx tsx scripts/hear-letters.ts        # what the listener hears for each letter and syllable clip (a couple of sen)
npx tsx scripts/hear-keywords.ts       # what the listener writes for each key word said alone; writes content/heard-key.json
```

Test flags, for demos: `?ilmu=off` makes the app act as if ILMU were down for that tab (`?ilmu=on` undoes it). `?today=2026-12-11` sets a test date on that device (`?today=clear` removes it).

Deploy: the site is on Cloudflare Pages (project `bacakuat`, https://bacakuat.pages.dev). Build with `npm run build`, then from inside `pages/` run `npx wrangler pages deploy --project-name bacakuat --branch main`: `pages/wrangler.jsonc` points at `../dist`, and `pages/functions/api/[[path]].ts` sends every `/api/*` request to the Worker through a service binding, so the Worker still sees each visitor's own address. Do not run `wrangler pages` commands from the repo root: the root `wrangler.jsonc` is the Worker's, and wrangler would treat it as a Worker deploy. The Worker is deployed from the repo root with `npx wrangler deploy` and a Cloudflare token in the environment; it needs the secret `ILMU_API_KEY` and the KV namespace in `wrangler.jsonc`, and it also serves the same build at https://baca-kuat.harithnabilf.workers.dev.

## Spending limits

The ILMU key has a small amount of credit, so the Worker enforces daily caps before calling ILMU: 4,000 seconds of listening, 20,000 characters of speech and 300 parent notes a day for the whole site, plus per-visitor limits of 1,500 clips and 150 notes a day (generous, because judges in one office may share an address). When a cap is reached or ILMU is down, the app moves to the fallbacks above. The key never reaches the browser. `/api/health` shows today's allowance left under these caps and the ILMU account's pay-as-you-go balance as ILMU last reported it: ILMU has no balance endpoint, but it sends the balance in the `x-ilmu-payg-balance-myr` header on audio and chat answers ([docs](https://docs.ilmu.ai/docs/platform/rate-limits)), and the Worker keeps the last value it saw. The landing page shows today's allowance, live; the balance is not shown on the site. The speech route only speaks curriculum items (`/api/say?item=<id>`, or `&part=key` for a letter's key word alone), the fixed prompt list, and (`?word=`) up to 24 words that are all in the app's own card word list, for reading a story slowly; anything else is refused.

## Privacy

- **No audio is stored anywhere.** Each clip is sent once to ILMU to be written as text and then dropped.
- Progress lives on the phone. The server holds only what a class needs: nickname, avatar id and progress numbers, and only if a parent joins a class.
- No accounts, no email, no full names, no analytics, no ads, no cookies.
- *Delete everything* in the parent area removes the profiles on the phone and their class records on the server.

Details at [/privasi](https://bacakuat.pages.dev/privasi).

## How it was built

- **Code:** written by **Claude Opus** (Anthropic), working overnight from the build spec in a Claude Code session, and on the morning of 8 Dec from the planning session's brief `spec/NEXT_BUILD.md` (one action per screen, Ulang kaji, the honest landing, word lessons, Cerita saya, the home path).
- **Mascot, banner and playful restyle:** Claude Opus, from the planning session's brief (`spec/REDESIGN.md`). Cil is one inline SVG (`src/mascot.tsx`); the submission banner and the link preview (`public/banner.png`, `public/og.png`) are rendered from that same SVG by `scripts/banner/make-banner.tsx` with headless Edge, not by an image model. The one-child Try it now flow is also Claude Opus's, from `spec/QUICKSTART.md`.
- **After the deadline (10 Dec, during judging):** the shorter Try it now (two spoken screens instead of three, no check before the levels), every level open, and a tapped level always starting, and the parent area opening without the 2-second hold. Written by Claude Opus at the owner's request and shipped openly; the version submitted on 8 Dec is commit `beff329`, and these commits carry their real dates.
- **Planning, research, the build spec, the learning rules and the reading content:** Claude, in a separate planning session. On 8 Dec that session (Claude Fable) also drafted, and Opus reviewed, tested and wired in: the forgiving say-the-word check `saidWord` in `shared/align.ts`, the key words' heard forms in `content/heard-key.json` and the script that made them (`scripts/hear-keywords.ts`), `keyAliasesFor` in `shared/curriculum.ts`, and the lesson planner `shared/lesson.ts` (Opus wrote its tests and fixed two gaps they found).
- **The product runs on the ILMU API** (YTL AI Labs): `ilmu-asr-v4.2` listens, `ilmu-tts-v2.1` speaks, `ilmu-mini-v3.3` rewrites the parent note and writes the "Cerita saya" story.
- **The Bahasa Melayu interface text was written by `ilmu-v3.1`** from the English source, through `scripts/translate-ui.mjs`, with a glossary of fixed phrases from the specs: all 425 interface strings and the spoken prompts. The reading content in `content/curriculum.json` was written in the planning session and reviewed by ILMU there; the parent note is rewritten by `ilmu-mini-v3.3` at runtime.
- **Work done in ILMUcode:** _(none recorded yet; the owner adds a line here for anything ILMUcode actually does)_

The commit history is the real, unedited history of the build.

## Credits

- [React](https://react.dev) and React DOM (MIT)
- [Vite](https://vite.dev) and [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) (MIT)
- [TypeScript](https://www.typescriptlang.org) (Apache-2.0)
- [Vitest](https://vitest.dev) (MIT)
- [tsx](https://github.com/privatenumber/tsx) (MIT)
- [Wrangler](https://github.com/cloudflare/workers-sdk) and [@cloudflare/workers-types](https://github.com/cloudflare/workerd) (MIT OR Apache-2.0)
- [Nunito](https://github.com/googlefonts/nunito) by Vernon Adams and others (SIL Open Font License 1.1), bundled from npm as [@fontsource-variable/nunito](https://fontsource.org/fonts/nunito) and served from our own host, so there is no font CDN
- Hosted on [Cloudflare Pages](https://pages.cloudflare.com) and [Cloudflare Workers](https://workers.cloudflare.com) with Workers KV, free tier.
- Speech and text: [ILMU API](https://ilmu.ai) by YTL AI Labs.
- Design notes from Apple's public website and Human Interface Guidelines, written up in [`spec/DESIGN.md`](spec/DESIGN.md); the session's feedback pattern (progress bar, feedback strip, chunky buttons) follows common language-learning apps, and the 8 Dec restyle takes their conventions, not their look (`spec/REDESIGN.md`). No Apple or Duolingo assets, fonts or sounds are used. Icons and graphics are drawn in code; the children's avatars and stickers are the phone's own emoji.

## Not

Not affiliated with or endorsed by the Ministry of Education. It does not prepare for or predict any official screening or test. Duolingo is named only to compare course lists; there is no connection with it.
