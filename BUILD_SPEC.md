# Baca Kuat — build spec

Entry for ILMUcode: Jom Bina (YTL AI Labs). **Submissions close Tue 8 Dec 2026, 11:59am MYT.** The owner is asleep from about 1am to 7am. In the morning they test it, record a 2-minute video and submit. Everything in this file must be working and live by **7:00am**.

The research behind the idea is in `../baca-kuat-idea.md`. Read section 1 and section 6 of it before you start.

---

## 0. Decisions already made by the owner (do not reopen)

- **Who codes:** Claude Opus writes the code. The README must say so plainly. Never write or imply that ILMUcode wrote code it did not write.
- **Runtime AI:** the ILMU API only (speech-to-text, text-to-speech, text). Key is `ILMU_API_KEY` in `C:\Users\User\Documents\Claude\.env`. It has about RM20 of credit. That has to last through judging on 14 Dec.
- **Features:** "core + rewards live" (section 2). Everything else is a labelled *planned* page.
- **Publish:** public GitHub repo `baca-kuat` and a public `workers.dev` link. Both approved.
- **Spend nothing.** Free tiers only. Other free resources are listed in `C:\Users\User\Documents\Claude\resources.md`.
- **Design:** follow Apple's approach. Look at apple.com and the Human Interface Guidelines in the browser before designing. Do not work from memory.

How judges score: working product 40%, a real user used it 30%, creativity 20%, demo video 10%. "It runs and does what it claims" matters more than any extra feature. **Never claim something the app does not do.**

---

## 1. The product

**A child reads Malay aloud for five minutes. The AI listens. The parent is told what to practise tomorrow.**

People and their screens:

| Who | What they do | Sign-in |
| - | - | - |
| Child (5–8) | Runs the session themselves: listens, reads aloud, taps, collects stars and stickers | None. A profile on the parent's phone: nickname and an avatar. Or joins a class with a 6-character code. |
| Parent | Sits nearby and keeps the child on task. May correct a mark but never has to. Reads the daily line, sees the week, opens family rewards | None. A parent gate (hold a button for 2 seconds) keeps the child out. |
| Teacher | Sees each child's rung, minutes and common confusions for a class | None tonight. Creating a class gives a private teacher link. An open demo class is always available. |
| Learner of Malay (older child or adult, including foreigners) | Same ladder, with English meanings shown | None. A switch in settings: "I am learning Malay". |

The child never chats with an AI. The cards are fixed content from `content/curriculum.json`. The AI listens and marks.

---

## 2. Features

### Two changes from the owner at about 1.20am on 8 Dec (these override anything below that disagrees)

**A. The child runs the session and the parent only supervises.** Children have short attention, so the parent's job is to keep the child going, not to check words. The app never stops to ask a parent anything. Full rules: `spec/LEARNING_SYSTEM.md` sections 2a, 4, 5 and 8.

**B. Build for what will be shown, not for completeness.** Stop adding breadth. The demo path below must be flawless on a phone. Anything already built that works may stay. Anything half-built or shaky that is off the demo path gets hidden or removed, not finished. Nothing visible on the live site may be broken, because judges open the link themselves.

The demo path, in the order the video and a judge's visit will follow it:

1. Landing page, then "Cuba sekarang".
2. Make a child profile: nickname and avatar.
3. One letter or syllable item: hear it, repeat it, tap the one you heard. Marked by the app.
4. One word card: a word read right turns green; a misread word turns amber, shows its syllables, is said slowly, and is tried again. The app moves on by itself.
5. One sentence with its question.
6. The finish screen: stars, sticker, "perkataan yang saya boleh baca".
7. The parent area: tomorrow's note in Malay and one other language, read aloud; the week; one example family reward.
8. The open demo class in the teacher view.
9. Light and dark mode, and adding the app to the home screen.

Work order from here: change A in the reading session, then home-screen install, then the ILMU-written Malay text, then tests and the cold-user check along the demo path, then README, `MORNING.md` and `ILMUCODE_TASKS.md`. Aim to be finished by 5.30am rather than 7.00am.

### Live and working (judged)

**P0 — must work on a phone on the live link**

1. **Reading session.** Pick rung → card of 4–6 items → child reads.
   - `mode: "echo"` rungs (letters, single syllables): the app says the item with its key word and the child repeats it (the listener checks only the key word); then the app says it again and the child taps the one they heard out of three. The tap is what counts. No parent marking. See `spec/LEARNING_SYSTEM.md` section 4.
   - `mode: "listen"` rungs (words and up): record → ILMU speech-to-text → line the transcript up against the card (section 3.2) → each word turns green (heard right) or amber (try again). Amber words: tap to hear slowly with the syllables highlighted, then try again, at most twice.
   - The parent can tap any word to flip the AI's mark, and their mark then wins. The app never asks for this and never waits for it.
   - The app speaks its prompts aloud in Malay so a child who cannot read the buttons can run the session alone.
   - Never show red, a cross, "salah" or a score against other children.
2. **Parent line.** After a session: one or two sentences on what went well, the confusion that showed up most, and the 3–5 items to practise tomorrow. BM, English, Chinese or Tamil. A "read aloud" button speaks it. Built from a fixed template first; the ILMU text model only rephrases it (section 4.3). If the model fails, the template is shown.
3. **Profiles with no email.** Up to 4 children per phone. Nickname (first name only, max 12 characters) and an avatar. Stored on the device.
4. **Light and dark mode.** Follows the system, with a manual switch.
5. **Works when ILMU does not.** If the ILMU API is down, out of credit or over the daily cap, fall back to the browser's own speech recognition (`ms-MY`) and speech synthesis, and say so in small text. If neither is available, rungs r1 to r3 still work by tapping, and the reading rungs switch to parent-marked mode for that session with one line saying why. The session never dead-ends.

**P1 — live, after P0 is solid**

6. **Ladder, placement and review.** A 2-minute placement check picks the starting rung. Items come back on a spaced schedule. A rung is passed at its `passMark`. Details in section 3.
7. **Rewards.** Stars for finishing a card (effort, not accuracy). One sticker per finished session for a sticker album. A reading streak counted in days, with one free rest day a week so a missed day does not wipe it.
8. **Family rewards (vouchers).** Parent side only, behind the parent gate. Reading on 5 days in a week unlocks one voucher. Tonight these are **made-up examples, each marked "Contoh"**, with no real business names. The screen explains the idea: local small businesses sponsor rewards for families who practise.
9. **Class code and teacher view.** A teacher creates a class and gets a code plus a private link. A parent enters the code in settings; from then on the child's nickname, rung, minutes and confusions sync to the class. `/guru/demo` is an open demo class with sample data, marked "Data contoh". Judges must be able to open it without signing in.
10. **Learning-Malay switch.** Shows the English meaning under each word after it is read.
11. **Landing page.** What it is, who it is for, a "try it now" button, what is live and what is planned, how it was built, privacy.
12. **Add to home screen** (added 8 Dec at the owner's request). A web app manifest (name "Baca Kuat", `display: standalone`, `start_url`, light and dark theme colours), PNG icons at 192 and 512 px plus a maskable 512, and an `apple-touch-icon` at 180 px with the iOS web-app meta tags, so the app can be added to an Android or iPhone home screen and opens full screen. **No service worker tonight**: it adds nothing the demo needs and a stale cache during judging would be worse than no offline mode. Say plainly that the app needs an internet connection, because the listening runs on ILMU's servers. A one-line hint in the parent area tells parents how to add it to the home screen. "A phone app in the app stores" stays on the planned list.

### Planned pages (P2 — text only, clearly labelled "Dirancang / Planned")

- **Pricing:** free for pupils in Malaysian schools, paid for others. Text only. **No payment form, no card fields, no checkout.**
- **Sign in with a school account:** describe it in words. **No MOE or DELIMa logo, no look-alike sign-in button.** A domain lock would also shut the judges out.
- **For schools and government:** an anonymised picture of a district, described as a proposal. Do not suggest any agreement with the ministry exists.
- **Real SME partners, numeracy, a mobile app.**

If time is short, P2 is the first thing to drop, then items 10, 9, 8 in that order. Do not drop P0 for anything.

---

## 3. The learning loop

`spec/LEARNING_SYSTEM.md` and the full `content/curriculum.json` are being written by the planning session from research and will arrive during the night. **The JSON format in section 3.1 is frozen.** Build against the seed file that is already there. Do not edit either file; if something in them looks wrong, message the planning session.

### 3.1 Content format (frozen)

```json
{
  "version": 1,
  "rungs": [
    {
      "id": "r3",
      "order": 3,
      "name": { "ms": "Perkataan KV+KV", "en": "Two-syllable words" },
      "skill": { "ms": "Membaca perkataan suku kata terbuka", "en": "Reading open-syllable words" },
      "mode": "listen",
      "unit": "word",
      "passMark": 0.8,
      "items": [
        {
          "id": "r3-buku",
          "text": "buku",
          "say": "buku",
          "syllables": ["bu", "ku"],
          "gloss": { "en": "book" },
          "emoji": "📖",
          "focus": ["kv"]
        }
      ]
    }
  ],
  "confusions": [
    { "id": "ng", "label": { "ms": "bunyi \"ng\"", "en": "the \"ng\" sound" }, "tip": { "ms": "…", "en": "…" } }
  ]
}
```

- `mode`: `"echo"` or `"listen"`. `unit`: `"letter"`, `"syllable"`, `"word"`, `"sentence"` or `"passage"`.
- `text` is what is shown and read. `say` is what the voice speaks (differs for letter sounds).
- `syllables` drives the bu·ku highlight. For sentences it is a list of lists, one per word.
- `focus` tags link an item to entries in `confusions`.
- `emoji` is shown only **after** the word is read, never before, so the child reads the word instead of guessing from the picture.
- Sentence and passage items may carry `"question": { "prompt": {"ms": "…"}, "options": ["…","…","…"], "answer": 0 }`.
- New rungs, items and confusions may be added. No field will be renamed or removed.

### 3.2 Lining up what was heard with the card

**Updated 8 Dec after testing the listener. `spec/LEARNING_SYSTEM.md` section 8 has the test results and is the authority; this is the summary.**

ILMU speech-to-text returns plain text only. No word timings, no confidence. Do this in one pure, unit-tested function:

1. Lower-case both sides, strip punctuation, split on spaces.
2. Align target words to heard words with dynamic programming (edit distance over words).
3. Two words match only if they are **equal, or the heard word is a calibrated alias of the target** from `content/heard-as.json`. **No letter edit-distance matching at all.** (Tested: "buka" said for "buku" comes back as "buka", so fuzzy matching would turn real misreadings green. And a correct "buku" sometimes comes back as "book", which is what the aliases are for.)
4. Sounded-out reading: if the child says "bu ku buku" or "bu ku", join neighbouring heard pieces and compare the joined form with the target. A word built from its own syllables counts as read.
5. Repeats and fillers ("aaa", "emm") are ignored. Extra heard words never turn a target word amber.
6. A target word with no match is amber, which means "not heard clearly", not "wrong". After the second try the app moves on by itself. It does not ask the parent.

Word rungs record **one word per clip**. Sentences record one sentence per clip; passages are split at full stops. On word rungs send the rung's **whole word list** as the `prompt` (it helped sounded-out reading in tests). Never send only the card's own words: that would bias the model toward hearing the right answer.

After the speech cache is warmed, run the **calibration pass** described in `spec/LEARNING_SYSTEM.md` section 8 rule 3 to produce `content/heard-as.json`.

Send `language=ms`. Record with `MediaRecorder` (webm/opus on Chrome and Android, mp4 on Safari) and upload as it is. Cap a clip at 20 seconds.

### 3.3 Session, mastery and review (default rules, may be tuned by `spec/LEARNING_SYSTEM.md`)

- A session is about 5 minutes: one review card (items that are due), one or two new cards, then a short re-read for fluency. Stop offering new cards after 8 minutes and say "cukup untuk hari ini".
- Each item sits in a box: 0 new, 1, 2, 3 mastered. Read right on the first try moves it up a box; amber after two tries leaves it where it is (it never moves down, so a listener mistake cannot undo progress). An item comes back after 1 day in box 1, 3 days in box 2, 7 days in box 3.
- A rung is passed when the share of its items in box 2 or higher reaches `passMark`. The next rung then opens. The parent can move the child up or down a rung by hand.
- Placement: start at the middle rung with 4 items. All right, jump up two rungs; half or fewer right, drop one. Stop after three steps.
- A confusion is counted when an amber item carries that `focus` tag. The parent line names the top one.

### 3.4 Rewards (default rules)

- Stars are for effort: one per finished card, whatever the accuracy.
- One sticker per finished session. Use a Malaysian set (animals, fruit, kuih). Emoji or simple drawn shapes are fine.
- Streak: a day counts when one session is finished. One rest day a week is forgiven.
- Vouchers go to the parent for days practised, never to the child and never for scores.
- No leaderboards. No comparing children. No timers that punish.

---

## 4. Architecture

One Cloudflare Worker serves the built single-page app and the API. One deploy, one URL.

- **Front end:** Vite + React + TypeScript. Plain CSS with custom properties for the design tokens. No UI kit. Mobile first; it must be good at 360 px wide and still look right on a laptop.
- **Worker:** TypeScript, static assets binding with single-page-app fallback, one KV namespace `BK`.
- **Deploy:** `npx wrangler deploy`. Use `CLOUDFLARE_WORKERS_TOKEN` (as `CLOUDFLARE_API_TOKEN`) and `CLOUDFLARE_ACCOUNT_ID` from the `.env` above. A placeholder Worker named `baca-kuat` is already deployed and already has the `ILMU_API_KEY` secret set. Keep the Worker name.
- **Local dev:** put the key in `.dev.vars` (git-ignored). Never commit it, never print it, never ship it to the browser.

### 4.1 API routes

| Route | Does | Guard |
| - | - | - |
| `POST /api/listen` | Forwards an audio clip to ILMU `POST /v1/audio/transcriptions` (`ilmu-asr-v4.2`, `language=ms`) and returns `{ text, engine }` | Clip ≤ 500 KB. Per-IP and global daily caps. |
| `GET /api/say?item=<id>&speed=0.8` | Returns MP3 for a curriculum item from ILMU `POST /v1/audio/speech` (`ilmu-tts-v2.1`, `language=ms`, `voice_1`) | Only ids that exist in the curriculum. Cached in KV for good. |
| `POST /api/say-line` | Speaks the parent line | ≤ 300 characters. Per-IP daily cap. |
| `POST /api/line` | Takes the session result as structured data and returns the parent line in the chosen language | Server builds the prompt. No free text from the client goes into it. Per-IP daily cap. |
| `POST /api/class`, `GET /api/class/:code`, `POST /api/class/:code/progress` | Create a class, read it (teacher token needed for the full view), upsert one child's progress | Nickname ≤ 12 characters, progress only. |
| `GET /api/health` | Says which engines are available and how much of today's cap is left | — |

ILMU base URL is `https://api.ilmu.ai/v1` and the API is OpenAI-shaped. Docs: https://docs.ilmu.ai/llms.txt. Verified tonight with this key: `ilmu-tts-v2.1` spoke "Ali suka makan nasi goreng dengan ayam." at speed 0.8 and `ilmu-asr-v4.2` returned exactly that text.

### 4.2 Protecting the RM20

Costs: listening RM0.0002 a second, speech RM0.08 per 1,000 characters, `ilmu-mini-v3.3` RM0.20 in and RM1.20 out per million tokens.

- Global daily caps in KV: 4,000 seconds of listening, 20,000 characters of new speech, 300 parent lines. When a cap is hit, `/api/health` says so and the client falls back (feature 5).
- Per-IP daily caps: 150 clips, 40 parent lines.
- KV free tier allows 1,000 writes a day. Keep counters in memory per isolate and flush them at most once a minute. Write class progress once per finished session, not per word.
- Pre-warm the speech cache for the whole curriculum once after deploy, so judges never wait for a first synthesis.

### 4.3 The parent line

Build a template sentence from data: items read, share right on first try, top confusion, 3–5 practice items. Then ask `ilmu-mini-v3.3` (or `ilmu-v3.1` if the BM reads better) to rewrite it warmly in the target language, 2 sentences at most, JSON out. System prompt rules: never label the child, no "lemah", no diagnosis, no comparison, praise effort, name the practice items exactly as given. Validate the output contains the practice items; if not, show the template.

### 4.4 Privacy

- **No audio is stored**, on the device or the server. Clips go to ILMU for transcription and are dropped.
- The server only ever holds: class code, child nickname, avatar id, rung, minutes, item boxes, confusion counts.
- A "delete everything" button in the parent area wipes the device and the child's class record.
- No analytics, no third-party scripts, no cookies beyond what the app needs.
- Footer on every page: "Prototaip pelajar untuk ILMUcode: Jom Bina. Bukan alat rasmi KPM dan bukan diagnosis."

---

## 5. Design

Before writing any CSS, open apple.com (home page and one product page) and the Human Interface Guidelines pages on typography, layout, colour and dark mode in the browser. Write what you measured to `spec/DESIGN.md`: the type scale and weights, line lengths, section spacing, corner radii, the light and dark neutrals, how one accent colour is used, how much of each screen is empty. Then design from that file.

What that should produce:

- One idea per screen. One primary action per screen. Large type, short lines, a lot of empty space.
- System font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif`). Do not ship Apple's fonts.
- The reading card is the hero: the word or sentence is the biggest thing on the screen.
- Green and amber are never the only signal. Pair them with a tick and a "cuba lagi" loop icon.
- Light and dark are both first-class. Check contrast in both.
- Touch targets at least 48 px. Respect `prefers-reduced-motion`.
- Child screens: almost no words. Parent and teacher screens: calm, plain, no dashboards full of charts.
- Do not copy Apple's logo, product images or page content. Take the discipline, not the assets.

---

## 6. Words

- Interface in Bahasa Melayu by default with an English switch. Parent line in BM, English, Chinese or Tamil.
- Sentence case. Short. No exclamation marks on system text. "Cuba lagi", never "Salah".
- Say "amalan kemahiran membaca awal" (practice of early reading skills). Do **not** call it preparation for an official ministry test until `spec/LEARNING_SYSTEM.md` says the official skill list has been confirmed.

---

## 7. Testing and "done"

- Unit tests for the alignment function (section 3.2) and the box scheduler (3.3). Include: exact read, one wrong word, sounded-out word, repeated word, extra words, empty transcript, 3-letter word near-miss.
- A scripted round trip against the live API: synthesise a card with ILMU speech, transcribe it, expect all green. Then synthesise the card with one word swapped and expect exactly that word amber. Keep this test cheap (a handful of clips).
- Drive the live site in the browser at a phone size and at a laptop size, light and dark: finish a full session in echo mode and one in listen mode (use the fallback path too), read the parent line in two languages, create a class, join it, see the child in the teacher view, unlock a voucher by setting the date forward in a test profile.
- When you believe it is done, have a fresh subagent (a cheaper model is fine) use the live site cold as a parent and list what confused it or broke. Fix what it finds.

---

## 8. Repo, commits, README

- Repo: `baca-kuat` on the owner's GitHub (already created, public, `main`). Commit small and often with plain messages that say what changed. Push after every milestone. **Never rewrite, squash or backdate history.** The organisers may read it.
- Deploy after every milestone and check the live URL, not just localhost.
- README sections: what it is and who it is for; live link; how to run; what is live and what is planned; **how it was built** (Claude Opus wrote the code; planning and research by Claude; the product runs on the ILMU API: `ilmu-asr-v4.2`, `ilmu-tts-v2.1`, `ilmu-mini-v3.3`; leave a clearly marked line for any work the owner does in ILMUcode in the morning, and leave it empty rather than guess); credits for every library; privacy; "student prototype, not a ministry tool".
- `ILMUCODE_TASKS.md`: two or three small, self-contained jobs with ready-to-paste prompts that the owner can run in the ILMUcode desktop app in the morning if they choose (for example the planned pages, or fixes from the user test). Only real, useful work. Whatever ILMUcode ends up doing gets recorded in the README as it happened.

---

## 9. Milestones

| By | Milestone |
| - | - |
| 1:15am | Scaffold, design study written, app shell deployed over the placeholder |
| 2:45am | P0 reading session working end to end on the live URL, listen and echo modes |
| 4:15am | Parent line, profiles, themes, fallbacks, ladder, placement, review, rewards |
| 5:30am | Class code, teacher view, vouchers, learning-Malay switch, landing page, planned pages |
| 6:30am | Tests, cold-user check, fixes, speech cache warmed |
| 7:00am | README, `ILMUCODE_TASKS.md`, `MORNING.md` |

If a milestone slips by more than 30 minutes, cut from the bottom of the feature list, not from quality of the reading session.

---

## 10. `MORNING.md` (what the owner reads at 7am)

- The live link and the repo link.
- What works, what was cut, what is known to be shaky. Plain and honest.
- A 5-minute test script for the owner to run on their own phone.
- A shot list for the 2-minute video (the owner records it).
- Draft text for the submission form: project description, the "who it is for" line with a blank for the real user, tags. Do not open or fill the submission form.
- The honest "how it was built" paragraph for the description.
