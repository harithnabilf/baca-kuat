# Baca Kuat

A child reads Malay aloud for about five minutes a day. The AI listens and marks the words it did not hear clearly. The parent decides, and gets one short note on what to practise tomorrow, in BM, English, Chinese or Tamil.

**Live:** https://baca-kuat.harithnabilf.workers.dev

Student prototype for ILMUcode: Jom Bina (YTL AI Labs), December 2026. **Not a Ministry of Education tool, not an assessment and not a diagnosis.** It is home practice.

## Who it is for

- **Children aged 5 to 8** who are learning to read Bahasa Melayu, especially before and during Year One.
- **Parents** who want to help for a few minutes a day but are not sure what to practise. Many are more at home in English, Chinese or Tamil than in Malay, so the note comes in their language.
- **Teachers**, optionally: a class code shows each child's rung, minutes and most frequent confusions, with nothing else collected.
- **Learning-Malay mode** for an older child or adult learning Malay: same ladder, English meaning after each item, no stickers.

Why it matters: in 2025, 48,636 Year One pupils had still not mastered reading, writing and counting, and the yearly fall had slowed to 1,041 (Deputy Education Minister, Dewan Rakyat, 28 Oct 2026, reported by [The Star](https://www.thestar.com.my/news/nation/2026/10/28/progress-in-tackling-year-one-pupils039-basic-skills-issues-has-slowed-dewan-rakyat-told)). School starts again on 4 January 2027, so December is practice time at home.

## How a session works

1. The child picks their avatar. No account, no email.
2. **Echo rungs** (letters and syllables): the app says it, the child says it back, the parent taps *Bagus* or *Cuba lagi*. The AI does not listen on these rungs.
3. **Reading rungs** (words, sentences, short passages): the child taps the microphone and reads. ILMU speech-to-text listens. Words it heard clearly turn green with a tick; words it did not hear clearly turn amber with a loop icon. Amber means "not heard clearly", not "wrong".
4. Help comes in steps: wait, show the syllables, say it slowly, try again. After two tries the app asks *"Ibu bapa, betul ke?"* and the parent's answer is final. Parents can tap any word on the summary to change its mark.
5. A session is a short review, one new card, sometimes a second card, then the amber items again. New items stop after about 8 minutes ("Cukup untuk hari ini. Jumpa esok.").
6. At the end: stars, a Malaysian sticker for the first session of the day, and the parent's note for tomorrow, which can be read aloud.

The learning rules (boxes, review days, placement, when a rung is passed, the parent note) are in [`spec/LEARNING_SYSTEM.md`](spec/LEARNING_SYSTEM.md). The reading content is in [`content/curriculum.json`](content/curriculum.json).

## What is live

- 14-rung reading ladder, 248 items, from vowels to short passages with a comprehension question.
- A 2-minute placement check, or pick a rung by hand.
- Listening with ILMU (`ilmu-asr-v4.2`), one word per clip on word rungs, lined up with the card by exact match or a **calibrated alias** (see below). No fuzzy letter matching, because a real misreading like "buka" for "buku" must stay amber.
- A slow Malay voice for every item and every word of every sentence (`ilmu-tts-v2.1`), cached so each text is made once.
- Parent note in BM, English, Chinese and Tamil: built from numbers and ids only, rewritten by `ilmu-mini-v3.3` for BM, English and Chinese, checked, and read aloud. The child's nickname is added on the phone and never sent to the model. Tamil uses the written template and the phone's own voice.
- Parent area behind a 2-second hold: week view with one rest day a week, minutes, words the child can read, top confusion with a tip, manual rung moves, parent-marked mode, family rewards (made-up examples, each marked *Contoh*), theme, languages, learning-Malay mode, and delete everything.
- Teacher view: create a class, share the 6-character code, see each child's rung, minutes and confusions. Open demo class with sample data at [/guru/demo](https://baca-kuat.harithnabilf.workers.dev/guru/demo).
- Works when ILMU does not: the browser's own speech recognition and voice, and if those fail too, the parent taps. The parent note falls back to the written template.
- Light by default with a dark-mode button, phone and laptop, BM and English interface.

What is planned and not built is listed on the site at [/rancangan](https://baca-kuat.harithnabilf.workers.dev/rancangan), each item labelled *Dirancang / Planned*.

## Calibration and the round-trip test

The speech model sometimes writes a correctly read Malay word another way: "buku" comes back as "book", "kucing" as "kuching". `scripts/calibrate.ts` speaks every reading item with two ILMU voices, sends it through the listener exactly as the app does, and records what came back for a correct reading. Anything that is not the word itself, and is not another word in the curriculum, becomes an alias in [`content/heard-as.json`](content/heard-as.json).

An alias must never be what a child says when they misread the word, or a real mistake would turn green. So `riskyAlias()` in `shared/align.ts` drops any alias that is the word with its ending cut off ("kaca" for "kacang"; a nearly silent final "h" is allowed), the word with its first consonant swapped among b, p, d, t and f ("bintu" for "pintu"), the word without its "ng" or "ny", or one of a short list of real words ("semua" for "semut"). The run on 8 Dec: 432 clips gave 87 aliases; 27 were dropped by that rule and **60 aliases across 50 items** remain. A unit test checks every alias in the file against the rule.

`scripts/roundtrip.ts` checks the whole path on the live site: the app's own voice for a card goes through `/api/listen` and the app's matcher, and so do deliberate misreadings. Result on 8 Dec: **13/13 passed**, including "buka" said for "buku", "babu" for "dadu" and "kaca" for "kacang" (all amber), and a sentence with one word swapped (only that word amber).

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
npm test                 # unit tests: matching, scheduler, curriculum, parent note
npm run typecheck
npm run test:roundtrip   # speak, listen and match through the live site (uses a little ILMU credit)
npx tsx scripts/filter-aliases.ts   # re-apply the alias safety rule to content/heard-as.json (no ILMU calls)
```

Test flags, for demos: `?ilmu=off` makes the app act as if ILMU were down for that tab (`?ilmu=on` undoes it). `?today=2026-12-11` sets a test date on that device (`?today=clear` removes it).

Deploy: `npx wrangler deploy` with a Cloudflare token in the environment. The Worker needs the secret `ILMU_API_KEY` and the KV namespace in `wrangler.jsonc`.

## Spending limits

The ILMU key has a small amount of credit, so the Worker enforces daily caps before calling ILMU: 4,000 seconds of listening, 20,000 characters of speech and 300 parent notes a day for the whole site, plus per-visitor limits. When a cap is reached or ILMU is down, the app moves to the fallbacks above. The key never reaches the browser.

## Privacy

- **No audio is stored anywhere.** Each clip is sent once to ILMU to be written as text and then dropped.
- Progress lives on the phone. The server holds only what a class needs: nickname, avatar id and progress numbers, and only if a parent joins a class.
- No accounts, no email, no full names, no tracking, no ads.
- *Delete everything* in the parent area removes the profiles on the phone and their class records on the server.

Details at [/privasi](https://baca-kuat.harithnabilf.workers.dev/privasi).

## How it was built

- **Code:** written by **Claude Opus** (Anthropic), working overnight from the build spec in a Claude Code session.
- **Planning, research, the build spec, the learning rules and the reading content:** Claude, in a separate planning session.
- **The product runs on the ILMU API** (YTL AI Labs): `ilmu-asr-v4.2` listens, `ilmu-tts-v2.1` speaks, `ilmu-mini-v3.3` rewrites the parent note.
- **Work done in ILMUcode:** _(none recorded yet; the owner adds a line here for anything ILMUcode actually does)_

The commit history is the real, unedited history of the build.

## Credits

- [React](https://react.dev) and React DOM (MIT)
- [Vite](https://vite.dev) and [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) (MIT)
- [TypeScript](https://www.typescriptlang.org) (Apache-2.0)
- [Vitest](https://vitest.dev) (MIT)
- [tsx](https://github.com/privatenumber/tsx) (MIT)
- [Wrangler](https://github.com/cloudflare/workers-sdk) and [@cloudflare/workers-types](https://github.com/cloudflare/workerd) (MIT OR Apache-2.0)
- Hosted on [Cloudflare Workers](https://workers.cloudflare.com) with Workers KV, free tier.
- Speech and text: [ILMU API](https://ilmu.ai) by YTL AI Labs.
- Design notes from Apple's public website and Human Interface Guidelines, written up in [`spec/DESIGN.md`](spec/DESIGN.md). No Apple assets are used. Icons are drawn in code; emoji are the phone's own.

## Not

Not affiliated with or endorsed by the Ministry of Education. It does not prepare for or predict any official screening or test. The rewards are made-up examples, not real offers.
