# Next build: the app and the learning system

Written 8 Dec 2026, about 3.30am, by the planning session, from what the owner said after trying the live app with his own voice. Where this file and `BUILD_SPEC.md` or `spec/LEARNING_SYSTEM.md` differ, this file wins; update `LEARNING_SYSTEM.md` to match as you build.

**Submissions close 8 Dec, 11:59am Malaysia time. The live site is the entry.** Ship in slices that each leave the site working. Stop deploying at 11:00am. Do not stop to ask questions: decide, and write the decision under "Decisions I made" in `MORNING.md`.

---

## 1. What the owner said (his words, lightly tidied)

1. "Work more on the actual app, the system and the learning system. I've been focusing more on the landing page."
2. "Refer to Duolingo and replicate their system. For the spaced repetition, copy Anki's system."
3. "When I say 'ayam' it detects 'I, am'."
4. "It is confusing that it says 'a, ayam'. So do we say 'a ayam', or 'a', or 'ayam'?"
5. "I heard it say 'a, emak'. It should be 'e, emak'."
6. "I don't see the point. Why do I first have to say the word, then tap the one that I heard?"
7. "Is this enough to actually make them know how to read, and how guaranteed is it? Maybe add limitations or future improvements." "We want to show what we actually have. Remove any unnecessary features or bloat. Make it easy to see all the main features."
8. "Show how much of my API I have left on the website, for demo purposes." The site must stay up through judging (9 to 14 Dec, and finals day in January if top 10).
9. On the App Store there are many "learn Malay" apps, one with 106 ratings and 4.7 stars. "Handle that." "Mine seems to be the only one that uses the ILMU model to check. ILMU is trained on Malay. That's our main feature."
10. "Most of what is on the market is for people who want to learn Malay, not for kids. So we can focus on the kids, because that's our strength. Go back to our problem statement about Standard One kids, not a generic one."
11. "Make the app easy for kids to use."
12. "Maybe we can add more AI integration. That would make us stand out more."
13. This session plans only; an Opus session builds.

---

## 2. Decisions

**D1. One action per screen.** The "say it, then tap it" screen on letter and syllable levels goes. Each exercise asks for one thing: tap, or say, or read. This is the Duolingo structure the owner asked for, and it answers point 6.

**D2. On letter and syllable levels the voice says only the key word.** It says "emak", never "e, emak". The owner heard the "e, emak" clip as "a, emak", and nobody has listened to the other 41 letter and syllable clips. A whole word is something the voice says reliably, so the key word carries the sound; the screen shows the letter and highlights it inside the word. `say` in `content/curriculum.json` is left as it is (`keyWordOf` reads the key word from it). Letter sounds recorded by a teacher are a planned improvement. On the site, write only what was observed (one clip heard wrong, the rest unheard), not a general limit of the ILMU voice.

**D3. The child says the word: "ayam".** The screen says exactly that ("Sebut: ayam"). "a, ayam" also counts. A bare "a" cannot be checked. When the word was heard, do not print the raw transcript: "Didengar: I am" next to a green "ayam" is the confusion the owner described.

**D4. Saying the key word is practice.** It never moves a review gap, so its matching is forgiving (D5). On letter and syllable levels the taps decide; on reading levels reading aloud decides. Rule in `outcomeFor` (`shared/lesson.ts`).

**D5. "I am" counts for "ayam" on the say step only.** Measured tonight: ILMU's listener writes "I am" for "ayam" with both ILMU voices too. Reading levels stay strict (exact word or calibrated alias, no sounds-like matching): there "buka" for "buku" is a real misreading.

**D6. No listener prompt on letter and syllable levels.** Measured: 68 of 74 key-word clips accepted with the level's key words as the prompt, 68 of 74 without. It changes nothing, so it is not sent.

**D7. Spaced repetition is already Anki's SM-2** (commit `4fb94f3`, `ANKI` in `shared/scheduler.ts`): ease 2.5, Good multiplies the gap by the ease, Hard by 1.2 and ease −0.15, Again ease −0.2. Keep it, including the one deliberate setting: a miss keeps the gap (Anki's lapse "new interval" at 100%), because the listener mishears. What is missing is that nobody can see it: show how many items are due today, and let a review session take all of them.

**D8. Copy Duolingo's mechanics, not its look.** Short lessons, one action each, a path, mistakes come back, a progress bar, streak. No lives, leaderboards, countdown timers or accuracy figure (`LEARNING_SYSTEM.md` 7 and 9). No mascot, colours, name or artwork from Duolingo.

**D9. It is for Year One children learning to read, and says so.** Not a general "learn Malay" app. Everything a judge reads leads with the problem statement (48,636 Year One pupils who had not mastered reading, writing and counting in 2025) and with a child reading aloud. Stop presenting it to "learners of Malay".

**D10. A child of five to eight can use it without reading a word of instruction.** Checklist in section 5; it applies to every child screen you touch.

**D11. More AI, kept safe for a child.** The child still never chats with an AI. The new AI piece is a story ILMU writes from the words this child has already read, checked word by word against the app's own word list before it is shown (slice 5).

**D12. Nothing here can guarantee a child learns to read, and the site says so.** No efficacy claim, no accuracy figure. The evidence is for the method, not for this app.

**D13. Do not remove a live feature without the owner's yes.** The class code, the demo teacher view, the parent note, stars, stickers and the streak stay. Trim the landing freely.

**D14. Two extras are cut (owner, 8 Dec, about 3.45am: "Yes, cut both").** Do this as its own commit with slice 3.
- **The made-up family rewards.** Remove the example vouchers from the parent area, the landing, the planned page, the footer fine print and the documents (`VOUCHERS` in `src/store.ts`, the rewards section in `src/screens/Parent.tsx`, `LEARNING_SYSTEM.md` 7, the shot list step 7 and the draft submission text in `MORNING.md`). They were invented, and the site now shows only what exists. Stars, stickers and the streak are real and stay.
- **The "learning Malay" mode.** Remove the setting, the English meaning shown after each item, and every mention of "learners of Malay" as an audience (`learningMalay` in `src/store.ts`, `Parent.tsx` and `Session.tsx`; `LEARNING_SYSTEM.md` 5). A device that had it switched on behaves as if it were off, so stickers come back. The `gloss` field stays in `content/curriculum.json`, unused.

---

## 3. Already in the working tree (uncommitted, written by the planning session, Claude Fable)

Review it, keep what holds, and credit it accurately in the README (section 8).

| File | What it is | State |
| - | - | - |
| `shared/align.ts` | `saidWord(word, transcript, aliases)` and `soundKey`: the forgiving check for the say step. `tokenize` now splits on fullwidth punctuation ("耶，yoyo"). | Tested |
| `shared/curriculum.ts` | `keyAliasesFor(word)`: heard forms from both calibration files. | Used by nothing yet |
| `content/heard-key.json` | Heard forms of the 37 key words, from the run below, plus the owner's own "i am". | Data |
| `scripts/hear-keywords.ts` | Speaks each key word with `voice_1` and `voice_3`, sends it through the listener with and without a prompt, writes `heard-key.json`. | Run once tonight |
| `tests/align.test.ts` | Four `saidWord` tests, including "I am", "i, am", "A, I am." for "ayam". | 57 tests pass, `tsc` clean |
| `shared/lesson.ts` | `exercisesFor(card, opts)`, the choices for each tap exercise, `buildTiles`, `outcomeFor`. | **Not tested, not wired.** Write `tests/lesson.test.ts` first. |

---

## 4. Slices, in ship order

Each slice's commit also corrects the documents it makes false (section 8).

### Slice 0: "ayam" on the live site (about 20 minutes; ship it alone)

Two lines in `EchoPlayer.stopRec` in `src/screens/Session.tsx`: use `saidWord(keyWord, text, keyAliasesFor(keyWord))` in place of the `align` call near line 702, and stop showing the transcript when the word was heard (drop `step === "heardOk"` from the `heard` line near 798). Commit it with the files in section 3 it needs, push, deploy, check.

This fixes the bug the owner reported even if a later slice slips, and it proves the whole ship path. The owner is waiting to say "ayam" into it: that is the only real-voice test there is.

### Slice 1: one action per screen on letters and syllables

Letter and syllable levels (`mode: "echo"`) run on exercises from `exercisesFor`:

| Exercise | The child | Marks |
| - | - | - |
| `meet` | Sees the letter, the picture and the key word with the letter highlighted. Hears the word. Taps "Teruskan". | Nothing |
| `hear` | Hears "ayam". Taps what it starts with: a, i, u. | Yes |
| `pick` | Sees "a". Taps the picture word that starts with it. | Yes |
| `say` | Sees the picture and "Sebut: ayam". Says it. Two tries, a skip button, then moves on. | Practice only |

- Worker: `/api/say?item=<id>&part=key` speaks `keyWordOf(item)`. Client: an option on `sayItem`, with the browser voice as fallback. The cache key already hashes the text.
- `say` uses `saidWord(keyWord, text, keyAliasesFor(keyWord))`. With no listener the planner already leaves `say` out; if the microphone is refused mid-card, skip the remaining `say` exercises.
- A wrong tap shows the right answer, says the word, and the exercise comes back once at the end of the card (`again: true`). Right moves on by itself after about a second.
- Replace `EchoPlayer` and delete it. Keep `ItemPlayer` for `read`. `CardPlayer` walks a queue of exercises, collects `Answer`s, and builds each `ItemResult` from `outcomeFor`; the card summary with the parent's flip stays.
- Spoken prompts: add to `shared/prompts.ts` (English source, Malay draft; ILMU translates them, section 7): "What does it start with?", "Which one starts with this?", "Say the word." Speak a prompt the first time its kind appears in a card.
- Placement and "read again" cards on these levels use `hear` only.

Done when: on the live site, level 1 never shows two actions on one screen; the voice never says a bare letter; the say screen names the word; a wrong tap returns once; tests, `tsc` and build pass.

### Slice 2: Anki made visible (small)

- **"Ulang kaji: N"** on the child's home (`src/screens/ChildHome.tsx`): the number of items due today (`isDue`). Tapping it starts a review-only session.
- A review session takes all due items, card after card, up to 15, instead of one card of five from one level (`nextCard` in `Session.tsx`, `reviewCard` in `shared/scheduler.ts`).
- Parent area: one line with the counts (new today, due today, words the child can read).

### Slice 3: the landing says what is real (mostly text; judges read this first)

1. **Lead with Year One and the main feature:** a Year One child reads Malay aloud and ILMU's speech model, built for Malaysian speech, listens. Then the rest, each easy to find: one-action lessons, spaced review, the parent note in four languages, the class code.
2. **A "What we know and what we do not" section**, plain and short:
   - No child has used it yet. A child's voice has not been tested.
   - The listener mishears, more so on single words ("ayam" came back as "I am"). An orange mark means "not heard clearly". A parent can change any mark.
   - On letter levels the voice says a key word rather than the bare letter sound: one letter clip was heard wrong and the rest were never checked by ear.
   - The word list was not reviewed by a teacher. The iPhone microphone was not tested.
   - It cannot promise that a child will learn to read. The research is for the method (read aloud, help on the spot, short spaced practice), not for this app.
   - Next: a small trial with Year One children, with a reading check before and after; letter sounds recorded by a teacher; a teacher's review of the word list; calibration on children's voices.
3. **Trim.** The landing has ten sections (`src/screens/Landing.tsx`). Cut what repeats and what is only a wish. Fold "Planned" into the short "Next" list above; keep the labelled planned page, shorter. Drop "learners of Malay" as an audience.
4. **Other Malay apps.** One comparison row for App Store "learn Malay" courses, with Learn Malay (Beginners) by BNR Languages as the example. Read on 8 Dec 2026: 4.7 from 106 ratings on the Malaysian App Store (4.4 from 18 in the US); a self-study vocabulary and phrase course for "travel, study, work"; its listing does not mention children, or listening to the learner speak; reviewers' complaints are ads (three), lag (one) and one mispronounced word. Say what is true: those teach Malay as a new language to people who can already read; Baca Kuat is for a child learning to read, and it listens. Do not write "the only app": write that none of the apps we checked is for a child learning to read, and none listens. Listing: https://apps.apple.com/my/app/id6473058602
5. **Today's ILMU allowance, live.** A small readout from `/api/health` (`left.listenSeconds`, `left.speechChars`, `left.parentLines`) in the "Built on ILMU" section. Label it as today's allowance set by the app, not the account balance: the balance has not been readable from the API. Check ILMU's documentation for a balance endpoint; do not guess one.

### Slice 4: word levels get the same structure

A new-word card is: read each word aloud first (so "right first time" still means unprompted), then meet each word once more another way.

| Exercise | The child |
| - | - |
| `read` | Reads the word aloud; the listener marks it (as now). |
| `build` | Hears the word, taps its syllables into order (one extra tile). |
| `picture` | Sees the picture, taps the word that names it. |
| `hearWord` | Hears the word, taps it among near neighbours (buku, buka, bulu). |

- Review cards, sentences and passages stay `read` only.
- Reading aloud moves the review gap. A wrong tap on the same word makes it "right after help" instead of "right first time" (`outcomeFor`).
- The tap component from slice 1 serves `picture` and `hearWord`; `build` is its own.

### Slice 5: a story from the child's own words (the new AI piece)

**Start only if it is before 8:30am.** Otherwise write it into the "Next" list on the landing and go to the documents.

After a session, and from the child's home once they have read at least six words: **"Cerita saya"**. ILMU writes two or three short sentences using words this child has already read; the child reads them aloud and the listener marks them, sentence by sentence.

- Worker `POST /api/story` takes item ids only (never free text). It looks the words up in the curriculum, asks `ilmu-mini-v3.3` for JSON, and checks the answer mechanically: every word is in the curriculum's own word list, two or three sentences, at most six words each, at least three of the child's words, each sentence ends with a full stop, no digits. One retry. If it still fails, return a sentence from level 12 that holds one of the child's words, and do not call it AI-written.
- Counts under the existing `lines` caps.
- Reading it reuses `ItemPlayer` with a made-up item (unit `passage`). Aliases and syllables are looked up by word. The slow voice for a story word goes through `/api/say?word=<w>`, allowed only for words in the curriculum.
- It earns a star. It does not move review gaps.
- On screen, plainly: "ILMU wrote this story from words {name} has already read. Every word was checked against the app's word list."
- No name, nickname or free text goes to the model. Add one line to the Privacy Policy.

### Slice 6: the home screen as a path (last)

**Start only if it is before 9:30am.**

Replace the 14 bars in `ChildHome.tsx` with a path: each level is a unit with one node per lesson (a lesson is one new card: `RULES.newCardSize`). Done nodes ticked, the current one marked "Mula", later ones locked. Derive it from what is saved (items seen per level); add no new stored state.

---

## 5. Easy for a child (applies to every child screen you touch)

- The app speaks every instruction. Nothing the child must do depends on reading a sentence.
- One big action per screen. Tap targets at least 64 px. A speaker button to hear it again on every exercise.
- Pictures before words wherever the item has one.
- Right and "try again" are shown with colour, an icon and a sound, not text alone. Never red, never a cross, never "salah".
- It moves on by itself. No screen waits for a parent, and no screen is a dead end.
- Text meant for parents (supervision line, engine notices, fine print) is small and out of the child's way, or in the parent area.

---

## 6. How to ship each slice

1. `npx tsc -p tsconfig.json`, `npm test`, `npm run build`.
2. Commit with a real message. Never amend, rebase or backdate. `git add` by path.
3. `git push` (checked at 3.30am: works).
4. Deploy with `npx wrangler deploy`. `wrangler` is not logged in. Checked at 3.30am: the value of `CLOUDFLARE_WORKERS_TOKEN` in `Documents\Claude\.env` (`../../.env` from the repo) works when exported as `CLOUDFLARE_API_TOKEN`, together with `CLOUDFLARE_ACCOUNT_ID`; the value named `CLOUDFLARE_API_TOKEN` in that file does not. Load it into the environment without printing it. The owner approved the public repo and the public deploy for this project on 8 Dec.
5. Wait a minute (Cloudflare can serve the new page with the old script), then open the live site at phone size and walk the changed path. `npm run test:roundtrip` after any change to listening.

Nobody can speak into the microphone from a build session. Say exactly what was and was not checked.

---

## 7. Strings

English is the source of every interface string; the Malay people see comes from ILMU. After adding or changing strings (`tr`, `trf`, `src/i18n.ts`, `shared/prompts.ts`), run `node scripts/translate-ui.mjs` and commit `shared/ms-ui.json`. Otherwise the README's "all interface Malay is ILMU's" stops being true. For the child, "kamu"; for parents and teachers, "anda". Never "salah".

---

## 8. Documents (update with the slice that changes them)

- `spec/LEARNING_SYSTEM.md`: section 4 (letter and syllable levels), 3 (a session), 8 rule 9, and the story if built.
- `README.md`: who wrote what. Claude Opus wrote the code; the pieces in section 3 above were drafted by Claude Fable in the planning session; the Malay is ILMU's. Test count. The new routes.
- `MORNING.md`: "Check this first" (step 4 describes the old screen), the shot list (step 3), the draft submission text (Year One first), the limits, and "Decisions I made".
- The Privacy Policy line for the story, if built.

---

## 9. Do not

- Print or commit a secret. Rewrite history. Open or submit the submission form.
- Change the words in `content/curriculum.json`.
- Claim it teaches reading, give an accuracy figure, or say it is the only app of its kind.
- Let free text from a child or parent reach a model.
- Add lives, leaderboards, timers, or anything of Duolingo's look.
