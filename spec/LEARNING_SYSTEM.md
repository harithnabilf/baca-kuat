# Learning system

Written 8 Dec 2026 from research and from tests against the ILMU API. Where this file and `BUILD_SPEC.md` section 3 differ, this file wins.

---

## 1. What it is built on

| What the evidence says | What the app does about it |
| - | - |
| Malay spelling is highly regular. The syllable is the working unit (V, VK, KV, KVK). The hard spots are known: the letter *e* has two sounds, there are five digraphs (gh, kh, ng, ny, sy) and three diphthongs (ai, au, oi). [1] | The ladder climbs by syllable type. Each hard spot is a named "confusion" with its own practice tip. |
| The ministry's Year One intervention screening lists eight literacy skills in order: letters; open syllables; closed syllables; "ng"; diphthongs and vowel pairs; digraphs and consonant blends; simple sentences; reading and understanding a sentence. [2] | Rungs 1–10, 12 and 13 follow that order. Rung 11 (affixed words) and rung 14 (short passages) are extra. |
| Malaysian classrooms mostly teach by spelling out letter names, with no explicit letter-to-sound teaching [1]. A June 2026 study found that this gives unstable pronunciation in closed syllables, blends and vowel sequences, and that a phonics method did better [3]. A Malay phonics programme improved decoding in older pupils with dyslexia [4]. | Sound first, then syllable, then the whole word straight away. The voice says each letter or syllable with a key word ("b, bola"), so the key word carries the sound even if the voice reads the letter by its name. Nobody has listened to these clips yet (see section 11). The app never has the child chant letter names. |
| Parents help most when they are given specific exercises to do with the child. That beats parents only listening to the child read, which in turn beats being told to read more. [5] | The parent line always ends with one concrete exercise for the top confusion, from `confusions[].tip`. It never says only "practise more". |
| A computer tutor that listens to children read aloud beat the same time spent in silent reading in a controlled trial. The gain was largest in Grade 1 and in word-level skills. [6] | Reading aloud with help on the spot is the core. Everything else is secondary. |
| Short, spaced practice beat one longer block when teaching 5-year-olds phonics. Evidence for younger children is thin. [7] | Five minutes a day. Items come back on later days. An item can move up only one box per day. |
| Expected, tangible rewards can reduce children's own interest in a task, and more so for children than adults. This is disputed, and praise that tells a child they are getting better does not have that effect. [8] | Stars are for effort. Stickers arrive as a surprise. The main feedback is "words I can read now". Vouchers go to the parent, are not announced to the child, and reward days practised. |
| Reports conflict on whether six-year-olds entering Year One in 2027 sit a diagnostic screening: announced in January 2026, then reported as dropped, then mentioned again. [9] | No "exam preparation" claim anywhere. |

---

## 2. The ladder

| Rung | Name | Ministry construct | Mode | Items |
| - | - | - | - | - |
| r1 | Huruf vokal | 1 | echo | 6 |
| r2 | Huruf konsonan | 1 | echo | 16 |
| r3 | Suku kata terbuka | 2 | echo | 20 |
| r4 | Perkataan dua suku kata | 2 | listen | 28 |
| r5 | Perkataan tiga suku kata | 2 | listen | 18 |
| r6 | Suku kata tertutup | 3 | listen | 29 |
| r7 | Dua suku kata tertutup | 3 | listen | 20 |
| r8 | Bunyi ng | 4 | listen | 20 |
| r9 | Diftong dan vokal berganding | 5 | listen | 22 |
| r10 | Digraf dan konsonan bergabung | 6 | listen | 24 |
| r11 | Perkataan berimbuhan | (extra) | listen | 16 |
| r12 | Ayat mudah | 7 | listen | 14 |
| r13 | Ayat dan kefahaman | 8 | listen | 10 |
| r14 | Petikan pendek | (extra) | listen | 5 |

248 items in all. The teacher view may show the construct number next to each rung, taken from the rung's `skill` text.

---

## 2a. Who does what (changed 8 Dec, about 1.15am, at the owner's request)

**The child runs the session. The parent supervises.** A young child's attention is short, so the parent's job is to sit nearby and keep the child on task. The parent is not a checker. The app must never stop and wait for a parent to confirm, mark or decide anything.

- The AI's verdict stands on its own and the session moves on by itself.
- The parent **may** tap any word's mark to flip it, at any time, without being asked. Nothing depends on them doing so.
- The app speaks its prompts aloud in Malay, so a child who cannot yet read the buttons can still use it: "Tekan dan baca", "Bagus", "Cuba lagi", "Dengar dulu", "Tekan yang kamu dengar", "Cukup untuk hari ini. Jumpa esok." These are fixed phrases spoken by the ILMU voice and cached. A mute switch sits in settings.
- One large button per screen. Recording stops by itself after a short silence, or on a tap. Cards show progress as dots. Any celebration lasts under two seconds. No screen is a dead end.
- Because the listener is sometimes wrong (section 8), an amber mark must cost the child nothing: it only means the word comes back.

---

## 3. A session

1. **Review card.** Up to 5 items that are due. Skipped on the first day.
2. **New card.** 4 new items from the current rung. A second new card only if the first went well (3 of 4 green on the first try) and fewer than 5 minutes have passed.
3. **Read again.** The 2–3 items that were amber today, once more.
4. Finish screen: stars, a surprise sticker, "perkataan yang saya boleh baca: N". Then the parent line.

- Never more than 8 new items in a day.
- After 8 minutes, offer no new card. Say "Cukup untuk hari ini. Jumpa esok."
- A second short session later the same day is allowed and counts toward nothing extra. It is review only.
- **Ulang kaji (review only), added 8 Dec.** The child's home shows how many items are due today ("Ulang kaji: N", `dueCount`). Tapping it starts a session of review cards only: every due item from any level, card after card (each card from one level, up to 5 items), up to 15 items (`reviewSessionCard`, `RULES.reviewSessionMax`), then the usual "read again" card. No new items. The parent area shows the same count with today's new items and the words the child can read. The gaps are Anki's SM-2 (section 5).

- **The home path (added 8 Dec, slice 6).** The child's home shows the levels as a path: one unit per level, one node per lesson (a lesson is one new card, `RULES.newCardSize`). Done lessons are ticked, the next one is marked "Mula", levels above the child's are locked. Derived from saved progress (items read per level; `pathFor` in `shared/path.ts`); no new stored state.
- **Cerita saya (added 8 Dec, slice 5).** After a session, or from the child's home once at least six different words have been read: ILMU (`ilmu-mini-v3.3`) writes two or three short sentences from words this child has already read. Only item ids go to the Worker; it looks the words up, asks for four sentences from the child's words plus 40 everyday words from the sentence cards, and keeps the two or three that pass a mechanical check (every word in the app's own word list, 2 to 6 words, one full stop, no digits or symbols, at least three of the child's words). One retry naming the refused words; otherwise a level-12 sentence with one of the child's words, not called AI-written. The child reads it aloud (passage screen, marked sentence by sentence). One star; review gaps are not touched. The check is word by word, not meaning.

---

## 4. Help when a word is not read

Do this in order, and never interrupt while the child is still speaking:

1. **Wait.** Let the child finish. Show nothing for a moment.
2. **Show.** The word splits into its syllables (bu·ku).
3. **Say.** The slow voice reads it once (speed 0.8).
4. **Again.** The child reads it once more. Two tries at most.
5. **Move on.** Whatever happens, go to the next item by itself. The word comes back in "read again" and tomorrow. The app does not ask the parent anything.

Words on screen for the child, also spoken aloud: "Bagus", "Cuba lagi", "Dengar dulu". Never "salah", never a cross, never red.

### Letter and syllable rungs (r1 to r3, `mode: "echo"`)

Changed 8 Dec, about 3.40am, at the owner's request (`spec/NEXT_BUILD.md` D1 to D6): **one action per screen**, like Duolingo's short lessons. The old screen asked the child to say the item and then tap what they heard; that is gone. A card is a short run of exercises planned by `exercisesFor` in `shared/lesson.ts`:

| Exercise | The child | Marks |
| - | - | - |
| `meet` (new items only) | Sees the letter, the picture and the key word with the letter picked out. Hears the key word. Taps the arrow. | Nothing |
| `hear` | Hears the key word ("ayam"). Taps what it starts with, out of three (a, e, u). | Yes |
| `pick` | Sees the letter ("a"). Taps the picture word that starts with it, out of three pictured words. | Yes |
| `say` | Sees the picture and "Sebut: ayam". Says it. Two tries, a "Langkau" button, then it moves on. | Practice only |

1. **The voice says only the key word** ("emak", never "e, emak"; D2). One letter clip was heard wrong by the owner ("e, emak" sounded like "a, emak") and the others were never checked by ear; a whole word is something the voice says reliably. The `say` field in `content/curriculum.json` is unchanged; the key word is read from it (`keyWordOf`) and spoken through `/api/say?item=<id>&part=key`.
2. **The taps decide** (`outcomeFor`). Right every time: right first time. Wrong, then right when it came back: right after help. Still wrong when it came back: not yet. A wrong tap shows the right answer, says its word, and the exercise comes back once at the end of the card with the choices in new places.
3. **Saying the word is practice** and never moves a review gap, so its check is forgiving (`saidWord` in `shared/align.ts`): the exact word, a heard form from `content/heard-key.json`, or a word that sounds the same ("I am" counts for "ayam"; D5). When the word was heard the screen does not print what the listener wrote. With no listener (no microphone, or ILMU and the browser both unavailable) the plan has no `say` step; if the microphone is refused mid-card the remaining `say` steps are skipped.
4. **Pairs.** Items come two at a time: each is met (if new) and tapped once, then both come back another way (the other tap, or say). Placement and "read again" cards on these rungs are `hear` only.
5. Every instruction is spoken the first time its kind appears in a card ("Huruf apa permulaannya?", "Gambar mana yang bermula dengan huruf ini?", "Sebut perkataan itu."), and every exercise has a speaker button to hear it again.

### Word levels: new-word cards (added 8 Dec, slice 4)

A new-word card reads each word aloud first, so "right first time" still means unprompted, then meets each word once more another way (`exercisesFor`):

| Exercise | The child |
| - | - |
| `read` | Reads the word aloud; the listener marks it, with the help steps above. This is what moves the review gap. |
| `build` | Hears the word, taps its syllables into order (the word's syllables and one extra tile). |
| `picture` | Sees the picture, taps the word that names it, out of three. |
| `hearWord` | Hears the word, taps it among near neighbours (buku, buka, bulu). |

Reading aloud decides the outcome. A wrong tap on the same word makes it "right after help" instead of "right first time" (`outcomeFor`), so its gap grows more slowly; it never makes a word read right count as missed. A wrong tap shows the right answer, says the word, and comes back once at the end of the card. Review cards, placement, "read again", sentences and passages stay read only.

Pick the wrong choices so that at least one differs by a single letter from the target when the rung allows it (b and d, a and u). That is where the learning is.

For sentence items with a `question`: after the sentence is read, show the question with its three options as large buttons. The parent may read the question aloud. A wrong choice shows the sentence again with the answer words highlighted; it is not marked as a reading error. It counts toward the `faham` confusion.

`emoji` appears only after the item has been read. The English `gloss` is no longer shown (the learning-Malay mode was cut, section 5).

---

## 5. Boxes, passing a rung, placement

- Boxes 0 to 3: right on the first try moves up one; back after 1, 3 and 7 days.
- **Amber after two tries does not move the item down.** It stays in its box and comes back tomorrow. With no parent checking, a listener mistake must never undo a child's progress. (This replaces "moves down one" in `BUILD_SPEC.md` 3.3.)
- **At most one box up per item per day.** A rung cannot be passed in a single sitting.
- A rung is passed when at least 80% of its items are in box 2 or 3. For rungs with more than 20 items, 16 items in box 2 or 3 is enough.
- When a rung is passed, the next opens and the child gets a larger sticker. The parent can move the child up or down by hand at any time.
- **Placement** (about 2 minutes): start at r4 with 4 items. All 4 right: jump to r8. All right again: r12. Then r13. Two or fewer right at r4: go to r3, then r1. Start the child on the last rung where they got at least 3 of 4.
- **Learning-Malay mode: cut** (owner, 8 Dec, about 3.45am: "Yes, cut both"). Baca Kuat is for a Year One child learning to read, not for learners of Malay. A phone that had it switched on now behaves as if it were off (stickers come back, no English meanings). The `gloss` field stays in `content/curriculum.json`, unused.

---

## 6. The parent line

Inputs, all computed, none free text: items attempted, items right on the first try, the top confusion today, 3–5 practice items (today's amber items first, then due items), streak in days.

Template, in this order:
1. What was done, with one true positive ("Aina baca 12 perkataan hari ini dan 9 betul pada cubaan pertama.").
2. The top confusion, if any, by its `label`.
3. The practice items by name.
4. The tip for that confusion, from `confusions[].tip`.

The ILMU text model may only rephrase and translate this. It must keep the numbers, the practice items and the meaning of the tip. No labels for the child, no comparison with other children, no diagnosis, no "lemah". If the output is missing any practice item, show the template instead.

---

## 7. Rewards

- **Stars:** one per finished card, regardless of accuracy.
- **Stickers:** one per finished session, drawn as a surprise from a Malaysian set. A larger one for passing a rung.
- **"Perkataan yang saya boleh baca":** the count of items in box 2 or 3. This is the number the child should care about.
- **Streak:** days with a finished session. One rest day a week is forgiven. Losing a streak is never shown as a loss; the count just starts again.
- **Family rewards (vouchers): cut** (owner, 8 Dec, about 3.45am: "Yes, cut both"). They were made-up examples; the site now shows only what exists.
- No leaderboards, no ranking, no countdown timers, no lives.

---

## 8. What the listener can and cannot do

Tested on 8 Dec 2026 with `ilmu-asr-v4.2`, `language=ms`, on audio made by `ilmu-tts-v2.1` (two voices). These are synthetic adult voices. **A child's voice has not been tested.**

| Said | Heard | Meaning |
| - | - | - |
| "Ali suka makan nasi goreng dengan ayam." | exactly that | Sentences read correctly come back clean. |
| "...makan roti goreng..." (wrong word) | "roti goreng" | A substituted word is caught. |
| "Ali suka nasi goreng..." (word skipped) | the sentence without "makan" | A skipped word is caught. |
| "...nasi goren dengan..." (slight slip) | "nasi goreng" | Small slips are smoothed over. Expect false greens on near-misses. |
| "buka", "bolu", "babu" alone | "buka", "bolu", "babu" | A misread single word is transcribed as said, not snapped to the card. |
| "buku" alone | "book" | Some correct single words come back with an English or odd spelling. |
| "blok", "kuih", "nyanyi" alone | "block", "kuai", "yanya" | Same problem. |
| "nyamuk" alone | "nyamuk kare" | Stray extra words appear. |
| "buku, bola, mata, susu" in one clip | "buku bola mata susah" | Several single words in one clip is worse than one at a time. |

Sending the rung's word list as the `prompt` did not fix "buku" → "book". It did help the sounded-out case ("bu. ku. buku." came back as "bu ku buku" instead of "book book").

### Rules that follow (these replace `BUILD_SPEC.md` 3.2 steps 3 and 4 where they differ)

1. **Word rungs: one word per clip.** Never several words in one recording.
2. **Match exactly, or by a calibrated alias. No edit-distance matching.** Malay beginner words are full of one-letter neighbours (buku, buka, bulu, batu, baju), and the listener really does return the neighbour when it is said, so fuzzy matching would turn real misreadings green.
3. **Calibration pass.** After the speech cache is warmed, run every `listen` item's audio back through the listener (both `voice_1` and `voice_3`) and record what comes back for each target word. Write the result to `content/heard-as.json` as `{ "<item id>": { "<target word>": ["alias", ...] } }` and commit it. A heard word that equals the target or one of its aliases is green. Drop any alias that is itself another word in the curriculum. This is how "book" comes to count for "buku".
4. **Sounded-out reading counts.** Join neighbouring heard pieces and compare with the target ("bu ku" or "bu ku buku" is a read of "buku"). Send the rung's whole word list as `prompt` on word rungs, since it helped this case. Still never send only the card's own words.
5. **Stray extra words are ignored.**
6. **Amber means "not heard clearly", not "wrong".** Say "Cuba lagi". After the second try the app moves on by itself (section 4). **There is no "Ibu bapa, betul ke?" prompt.** The parent may tap a word's mark to flip it whenever they like; if they do, their mark is what the box rules use.
7. **Sentences and passages: one sentence per clip.** Split a passage at full stops and record each sentence separately. Calibrate sentences the same way.
8. **Parent-marked mode is a setting, off by default** ("Biar ibu bapa yang tanda"). If the parent flipped more than a third of the marks in a session, mention the setting once, quietly, in the parent area afterwards. Never during the session.
9. Echo rungs (r1–r3) use the listener only in the `say` exercise, which is practice and uses the forgiving `saidWord` check; no prompt is sent to the listener on these rungs (it changed nothing: 68 of 74 key-word clips accepted with or without it). Their boxes move on the taps (section 4).
10. If no listener is available at all (ILMU down and no browser speech recognition): r1–r3 still work through the tap step, and the word and sentence rungs switch to parent-marked mode for that session, with one line saying why. This is the only time the parent is needed to mark.

### What the "Heard:" line may print (added 8 Dec)

The owner read "tigey" for "tiga" on purpose; the word went orange, which was right, but the line under it said "Didengar: 低gate". ILMU's documentation describes the listener as built for mixed English, Malay and Mandarin speech and calls `language` only a hint. The planning session measured this at 4.55am on 8 Dec: 13 words that had already come back in Chinese once, said by two ILMU voices (26 clips), sent with `language=ms` alone, `temperature=0`, a Malay sentence as `prompt`, the word list as `prompt`, both, and no `language` at all. The same 6 clips came back in Chinese script under every setting, and "sekolah" came back as "学校" (a translation). Latin-script answers were odd too ("the gay", "i don't know", "fashion", "scholar"). The 26 clips were chosen because they had come back in Chinese before, so 6 of 26 is not a rate. Separately, a synthetic "tigei" came back as "Tiga" with one voice: that is the false-green caveat in the table above, not a new measurement of anyone's voice.

So the request is unchanged and the screen decides what to print (`heardLine` in `shared/align.ts`). Marks and tries are unchanged.
- Every word on the card matched: print nothing (a green "buku" needs no "Heard: book").
- Nothing came back: "Tiada suara didengar…" as before.
- The transcript is printed only if it is Latin letters and at least half its words are card words or near misses (one letter apart when either word has three letters or fewer, otherwise two). "buka" for "buku" is printed; "ali suka makan roti goreng" for "Ali suka makan nasi goreng." is printed.
- Anything else ("低gate", "the gay", "学校", "scholar", "i don't know"): one neutral line, "Tidak didengar dengan jelas." On the say step the caption already says so on the first miss, so no second line is added there.

### What may be said about the AI

Say: "AI dengar bacaan dan tandakan perkataan yang ia tidak dengar dengan jelas. Ibu bapa boleh betulkan bila-bila masa." Say that the parent's part is to sit with the child and keep them going ("teman anak dan pastikan dia fokus"), not to check every word. Do not say the AI assesses, grades, tests or diagnoses reading, and do not give an accuracy figure.

---

## 9. Claims

Allowed:
- "Amalan kemahiran membaca awal, disusun mengikut urutan kemahiran literasi dalam manual saringan Program Intervensi Tahun 1 KPM (edisi pendidikan khas, sesi 2024/2025)."
- "Dibina atas ILMU: suara dan pendengaran untuk pertuturan Malaysia."

Not allowed:
- That it prepares for, predicts or replaces any official screening or exam.
- That it is endorsed by, or built with, the Ministry of Education.
- That it detects dyslexia or any learning difficulty.
- Any accuracy figure for the listener.

---

## 10. How it differs from what exists

| | Listens | Malay | Ladder from the ministry's skills | Tells the parent what to do next | Reviews on later days |
| - | - | - | - | - | - |
| Baca Kuat | Yes | Yes | Yes | Yes, in 4 languages | Yes |
| ALIM (UTHM student project, 2026) [10] | Yes | Yes | Not stated | Teacher report | Not stated |
| Google Read Along [11] | Yes | No | No | No | No |
| Microsoft Reading Coach [12] | Yes | Text can be pasted in | No | No | Word practice |
| Duolingo ABC | No | No (English) | No | No | Yes |
| Cikgu ILMU (YTL) [13] | No | Yes | Syllabus-aligned homework help | Explains homework | Quiz and flashcards |
| App Store "learn Malay" courses, e.g. Learn Malay (Beginners), BNR Languages (4.7 from 106 ratings in Malaysia, 8 Dec 2026) | Not in its listing | As a new language, for people who can already read | No | No (not for children) | Not stated |

The Duolingo ABC row is from memory and was not re-checked today. The App Store row was read on 8 Dec 2026 (https://apps.apple.com/my/app/id6473058602): a self-study vocabulary and phrase course "for travel, study, work"; its listing does not mention children or listening to the learner. Say only that none of the apps we checked is for a child learning to read, and none listens; never "the only app".

---

## 11. For the owner to check in the morning

- Read through the word list in `content/curriculum.json` once. I wrote and syllabified it myself; a second pair of Malaysian eyes should catch anything odd.
- Listen to a few letters and syllables in rungs r1 to r3. Nobody has heard this audio. When I transcribed "a, ayam" it came back as "A, I am", so the voice may be reading some letters by their English names. If it does, those items need a different `say`.
- Read five words and two sentences in your own voice on the live site and see how often the listener is right. Then deliberately misread two. This is the first test with a real voice.
- The ministry manual I used is the special-education edition of the Year One intervention programme (2024/2025), read as a copy shared on Google Docs. I could not open the mainstream edition or an official download. If a Year One teacher can confirm the eight constructs, keep the claim in section 9. If not, soften it to "urutan kemahiran membaca awal".

---

## Sources

1. Lee, Low, Lee et al., "An Early Reading Assessment Battery for Multilingual Learners in Malaysia", *Frontiers in Psychology*, 2020. https://pmc.ncbi.nlm.nih.gov/articles/PMC7365852
2. "Manual Pentadbiran Instrumen Saringan dan Pelepasan Program Intervensi Tahun 1 untuk Murid Berkeperluan Pendidikan Khas: Literasi dan Numerasi (Bertulis)", Bahagian Pendidikan Khas, session 2024/2025. Copy read at https://docs.google.com/document/d/15ZwyWNwecQmfINo0_IxUEInheexATtOK
3. "Perbandingan Kaedah Huruf dan Kaedah Fonik Bacaan Pintar…", *International Journal of Modern Education*, vol. 8 issue 30, June 2026. https://gaexcellence.com/ijmoe/article/download/7851/6931/25086
4. "Effect of a Malay Language Phonics Intervention on the Decoding Skills… of Older Primary School Students with Dyslexia", *Kajian Malaysia* 39(1), 2021. https://ejournal.usm.my/km/article/view/km_vol39-no-1-2021_4
5. Sénéchal, meta-analysis of parent involvement in reading (kindergarten to Grade 3), summary by Carleton University. https://carleton.ca/cllr/parents-and-educators/parent-involvement-and-learning-to-read-meta-analysis/
6. Mostow et al., Project LISTEN Reading Tutor compared with sustained silent reading; What Works Clearinghouse review. https://ies.ed.gov/ncee/WWC/Study/95240 (seen in search results, page not opened)
7. Seabrook, Brown and Solity, 2005, on distributed practice in teaching reading, as summarised at https://parentingscience.com/spaced-learning/ (summary seen in search results, paper not opened)
8. Deci, Koestner and Ryan, 1999, meta-analysis of rewards and intrinsic motivation. https://pubmed.ncbi.nlm.nih.gov/10589297/ (abstract seen in search results)
9. Bernama, Berita Harian, RTM and SAYS reports, January to June 2026, found by search. They disagree with each other.
10. ALIM, *Multidisciplinary Applied Research and Innovation* 7(2), 2026. https://publisher.uthm.edu.my/periodicals/index.php/mari/article/download/21606/7275/138653
11. Read Along languages. https://support.google.com/readalong/answer/12281788?hl=en
12. Reading Coach languages. https://support.microsoft.com/en-us/education/learning-accelerators/reading-coach-language-settings
13. Cikgu ILMU. https://www.ilmu.ai/cikguilmu
