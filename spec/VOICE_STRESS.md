# Voice stress run, 8 Dec 2026: synthetic adult voices, not children

Measurement only. Nothing in the app, the alias files or the live site was changed, and nothing was deployed. None of these figures goes on the site. The long tables are in `content/stress/tables.md` and every raw transcript is in `content/stress/transcripts.jsonl`. `npx tsx scripts/stress-score.ts` rescores them offline at no cost, and `scripts/stress-voices.ts` is the resumable run (`--full` is the bigger plan for a round with more credit).

**What ran.** 500 clips, 05:25 to 05:57 MYT. ILMU's listener (`ilmu-asr-v4.2`) heard every clip with the Worker's own request (`language=ms`, plus the level's word list as `prompt` on word levels only). The clips:
- **All 248 cards in the app's own voice**, fetched from `/api/say` (ILMU voice_1 at 0.8): the 42 key-word clips of levels 1 to 3 and the 206 reading cards of levels 4 to 14 (a passage is one clip).
- **One more ILMU voice:** voice_2 (male) at 1.0 on the 37 key words and the 177 word cards (levels 4 to 11), 214 clips.
- **Pilot clips:** 8 in voices 2 to 5.
- **Gemini:** 30 clips (`gemini-3.8-flash-tts` Kore and Puck; `gemini-3.8-flash-lite-tts` Charon on 10 hard cards).

There was no `calibration-log.json` to start from (it is gitignored and absent).

**What it cost.** The balance header read RM 18.3120 at 05:25 and RM 16.2327 at 05:58 (a minute after the last call), a fall of RM 2.08. RM 1.89 of that was a one-off step that was not this run (below), so **the run itself cost about RM 0.19.** At ILMU's published prices its calls come to at most RM 0.24: 798 seconds heard, and 1,057 characters spoken in 202 speech calls (five of them one-letter balance reads). Running time was about 30 minutes.

**Incident, not caused by this run.** Between 05:34:35 and 05:35:35 the header fell from RM 18.2878 to RM 16.3988 in one step.
- **The run's own spend to that point was about RM 0.05:** 197 seconds heard over 118 clips, and 79 characters spoken. No clip that minute was longer than 2 seconds.
- **The balance was steady around it:** RM 16.3954 at 05:36:24, 16.3891 at 05:39:02, 16.3826 at 05:41:18.
- **The live site did not spend it:** its `/api/health` counters did not move from 05:15 to 05:41, and the builder session was idle.
- **The cause is unconfirmed.** Only ILMU's console usage history can say; the owner is asked whether he used the account at 5:34.
- **`x-tts: new` on `/api/say` does not mean the Worker synthesised the clip.** These fetches were edge-cache hits (`CF-Cache-Status: HIT`, `Age: 17141` on `r4-roti`) that keep the header of the first answer.

After a pause from 05:39 to 05:42, the plan shrank to fit the RM 0.39 left above the RM 16.00 floor. A guard was added: stop if the balance falls more than RM 0.20 in a minute beyond the run's own calls. Gemini's free tier allowed 3 requests a minute and 10 a day per model, and Gemini has no language setting.

## (a) Safe to apply before the 11:00 deploy cut-off

- **No new alias candidates.** No heard form met the rule (two voices, not rejected by `riskyAlias`, never heard for another card's word). Two forms came close and `riskyAlias` rejected both, rightly: "lapor" for *lapar* and "tinkap" for *tingkap*. `content/stress/alias-candidates.json` is empty apart from those.
- **Two existing aliases in `content/heard-as.json` fail that rule.** On any level, a correct reading of another card's word matches them:
  - `r6-pokok` lists `book`, which the listener writes for "buku" (6 clips: ILMU voices 1 to 4 and Gemini Puck). A child who reads "buku" on the *pokok* card is marked green.
  - `r6-kasut` lists `can`, from "i can" for "ikan" (the app's r6-ikan clip).
  - Neither alias was needed tonight. Both *pokok* clips were heard as exactly "pokok". The *kasut* clips came back as "kasut" (voice_2) and "casual" (the app's clip, matched by its other alias, `casual`, which stays).
  - Deleting `book` and `can` is a one-line change each. It fails safe: a correct *pokok* or *kasut* written the English way would turn amber ("not heard clearly"), not green for the wrong word. This is the owner's call; nothing was changed.

## (b) Needs the owner's ear

233 of the app's 248 clips were heard as the card. Every sentence and passage passed, and all 42 key-word clips pass the say step (35 heard as the exact word). The 15 below were not. In the first six rows another voice was heard as the exact word, so the app's clip is the likelier problem:

| Card | App clip heard | Other voices | Listen |
|---|---|---|---|
| kotak (r6) | kota | voice_2 "gotak"; Gemini **kotak** | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-kotak&speed=0.8) |
| goreng (r8) | gorek | voice_2 "goree"; Gemini **Goreng** | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-goreng&speed=0.8) |
| berenang (r11) | bernang | voice_2 "bieren"; Gemini **berenang** | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r11-berenang&speed=0.8) |
| mainan (r11) | My name is | voice_2 "main"; Gemini **mainan** | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r11-mainan&speed=0.8) |
| bangku (r8) | banku | voice_2 **bangku**; Gemini **bangku** | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-bangku&speed=0.8) |
| minum, bantal, tandas | minute, bantar, pandas | voice_2 heard each as the exact word | [minum](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-minum&speed=0.8) · [bantal](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r7-bantal&speed=0.8) · [tandas](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r7-tandas&speed=0.8) |
| pasar, stesen | fazal, stay still | voice_2 green only through an alias (巴萨, "station"): the listener wrote the Malay word in neither voice | [pasar](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-pasar&speed=0.8) · [stesen](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r10-stesen&speed=0.8) |
| kerusi, lapar, tingkap, laut, nyanyi | kruusi, lapor, tinkap, laud, yani | missed by voice_2 and Gemini too | [kerusi](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r5-kerusi&speed=0.8) · [lapar](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-lapar&speed=0.8) · [tingkap](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-tingkap&speed=0.8) · [laut](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r9-laut&speed=0.8) · [nyanyi](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r10-nyanyi&speed=0.8) |

The last row failed in three engines, so the listener is the likelier problem there. *kotak* may be fine: a final k is a glottal stop in Malay. These links cost nothing new, because the clips are in the Worker's cache.

## (c) What waits

- **Cards the listener rarely hears right, even with aliases:** kerusi, kotak, lapar, goreng, tingkap, laut, nyanyi, berenang and mainan were heard right in 0 of 2 ILMU voices. A child who reads them correctly will often see amber. An alias cannot fix most of them, because `riskyAlias` blocks lost ng, swapped first consonants and near-miss real words on purpose.
- **Say step in voice_2:** 33 of 37 key words were accepted. pipi ("bb"), yoyo (有有), wau (哇) and tali (大林) were not.
- **False greens:** 258 same-level word pairs one or two letters apart (buku/buka and the like) were scored against each other's clips: **none** would be marked green for the wrong word. The two cross-card alias collisions are in (a).
- **Not measured:** voices 3 to 5 on every card, 0.8 versus 1.0 in the same voice, sentences and passages in a second voice, and key words in a third.
- **Next round should measure:**
  1. The step at 05:35, from ILMU's console.
  2. More ILMU voices at 0.8 on every card. One more voice is enough for the two-voice alias rule, at about RM 0.25 a voice at published prices. `--full` is the whole of steps 3 and 4 (voices 2 to 5 at 0.8, then voices 2, 4 and 5 at 1.0), about RM 2 at published prices. It runs a voice at a time, so `--floor` stops it after as many whole voices as the credit allows.
  3. Real children.

## What these numbers do not show

No child's voice, no real microphone, no room noise, no hesitation, sounding-out or misreading. These are clean adult synthetic voices; a child reading aloud is harder. A miss here says the clip or the listener has a problem; a pass here does not say a child will pass.

## On "machine learning"

Tonight produces a table of heard forms (`transcripts.jsonl`) that the app's matcher can use as aliases. That is lookup, not learning. Training or fine-tuning a model would need recordings of children reading these cards, both correct readings and real misreadings, labelled by an adult, with the parents' consent. Synthetic adult voices cannot stand in for that.
