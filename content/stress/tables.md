# Voice stress run: tables (8 Dec 2026)

Synthetic adult voices, not children. No real microphone, no room noise. Made by `scripts/stress-score.ts` from `transcripts.jsonl`; none of these figures belongs on the site.

500 clips; voices: gemini:gemini-3.8-flash-lite-tts/Charon, gemini:gemini-3.8-flash-tts/Kore, gemini:gemini-3.8-flash-tts/Puck, ilmu:voice_1, ilmu:voice_2, ilmu:voice_3, ilmu:voice_4, ilmu:voice_5.

## Reading clips by voice and speed

Card sentence heard in full (with today's aliases) / exactly as written (no aliases) / words heard.

| Voice @ speed | Clips | Whole card green | Exact, no aliases | Words green |
|---|---|---|---|---|
| gemini:gemini-3.8-flash-lite-tts/Charon@1 | 10 | 50% | 50% | 50% |
| gemini:gemini-3.8-flash-tts/Kore@0.8 | 1 | 100% | 100% | 100% |
| gemini:gemini-3.8-flash-tts/Kore@1 | 8 | 88% | 88% | 90% |
| gemini:gemini-3.8-flash-tts/Puck@0.8 | 1 | 0% | 0% | 0% |
| gemini:gemini-3.8-flash-tts/Puck@1 | 2 | 100% | 50% | 100% |
| ilmu:voice_1@0.8 (app clip) | 201 | 93% | 79% | 95% |
| ilmu:voice_2@1 | 178 | 78% | 68% | 78% |
| ilmu:voice_3@0.8 | 2 | 100% | 50% | 100% |
| ilmu:voice_4@1 | 2 | 50% | 0% | 50% |
| ilmu:voice_5@0.8 | 2 | 0% | 0% | 50% |

## Key words (say step) by voice and speed

| Voice @ speed | Clips | Accepted by saidWord | Exact word |
|---|---|---|---|
| gemini:gemini-3.8-flash-tts/Kore@1 | 7 | 100% | 86% |
| gemini:gemini-3.8-flash-tts/Puck@1 | 1 | 100% | 0% |
| ilmu:voice_1@0.8 (app clip) | 42 | 100% | 83% |
| ilmu:voice_2@1 | 37 | 89% | 65% |
| ilmu:voice_4@0.8 | 1 | 100% | 0% |

Key-word clips the say step would not accept:

- pipi (ilmu:voice_2 @ 1): heard "bb"
- yoyo (ilmu:voice_2 @ 1): heard "有有"
- wau (ilmu:voice_2 @ 1): heard "哇"
- tali (ilmu:voice_2 @ 1): heard "大林"

## Step 2: the app's own clips the listener did not hear as the card

The app's voice (ILMU voice_1, speed 0.8, from `/api/say`), sent with the Worker's request. 'Other voices' is how many other ILMU clips of the same card were heard right: when other voices are heard right and this one is not, the app's clip is the likelier problem.

| Card | Level | Heard | Missing | Other voices heard right | Listen |
|---|---|---|---|---|---|
| minum | r6 | minute | minum | 1/1 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-minum&speed=0.8) |
| pasar | r6 | fazal | pasar | 1/1 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-pasar&speed=0.8) |
| bantal | r7 | bantar | bantal | 1/1 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r7-bantal&speed=0.8) |
| tandas | r7 | pandas | tandas | 1/1 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r7-tandas&speed=0.8) |
| bangku | r8 | banku | bangku | 2/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-bangku&speed=0.8) |
| stesen | r10 | stay still | stesen | 1/1 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r10-stesen&speed=0.8) |
| kotak | r6 | kota | kotak | 1/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-kotak&speed=0.8) |
| goreng | r8 | gorek | goreng | 1/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-goreng&speed=0.8) |
| berenang | r11 | bernang | berenang | 1/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r11-berenang&speed=0.8) |
| mainan | r11 | My name is | mainan | 1/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r11-mainan&speed=0.8) |
| kerusi | r5 | kruusi | kerusi | 0/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r5-kerusi&speed=0.8) |
| lapar | r6 | lapor | lapar | 0/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r6-lapar&speed=0.8) |
| tingkap | r8 | tinkap | tingkap | 0/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r8-tingkap&speed=0.8) |
| laut | r9 | laud | laut | 0/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r9-laut&speed=0.8) |
| nyanyi | r10 | yani | nyanyi | 0/2 | [say](https://baca-kuat.harithnabilf.workers.dev/api/say?item=r10-nyanyi&speed=0.8) |

## Cards the ILMU voices rarely get heard right (with aliases), under half

'Gemini' is the same card read by a Gemini voice (another speech engine): heard right there means the listener can hear the word, so the ILMU readings are the likelier problem.

| Card | Level | ILMU clips | Green | Exact | ILMU transcripts | Gemini |
|---|---|---|---|---|---|---|
| kerusi | r5 | 2 | 0 | 0 | kruusi ×1; crush ×1 | kurusi (amber) |
| kotak | r6 | 2 | 0 | 0 | kota ×1; gotak ×1 | kotak (green) |
| lapar | r6 | 2 | 0 | 0 | lapor ×1; lapa ×1 | lapor (amber) |
| goreng | r8 | 2 | 0 | 0 | gorek ×1; goree ×1 | Goreng (green) |
| tingkap | r8 | 2 | 0 | 0 | tinkap ×2 | Think up (amber) |
| laut | r9 | 2 | 0 | 0 | laud ×1; 老 ×1 | Loud (amber) |
| nyanyi | r10 | 2 | 0 | 0 | yani ×1; 尼尼 ×1 | 你安尼 (amber) |
| berenang | r11 | 2 | 0 | 0 | bernang ×1; bieren ×1 | berenang (green) |
| mainan | r11 | 2 | 0 | 0 | My name is ×1; main ×1 | mainan (green) |

## Near neighbours marked green for the wrong word

A correct reading of 'said' (all voices), scored against the card 'shown'. Word levels, pairs one or two letters apart.

| Level | Shown | Said | Green / clips | How |
|---|---|---|---|---|

258 neighbour pairs checked (ordered), 0 with at least one false green.

## Existing aliases that another card's correct reading matches (any level)

| Card shown | Alias (heard-as.json) | Matched when this was read | Clips |
|---|---|---|---|
| r6-pokok | book | buku; Ini buku saya. | 6 |
| r6-kasut | can | ikan | 1 |

## Alias candidates (reading)

| Card | Word | Heard form | Voices (ILMU + Gemini) | Clips |
|---|---|---|---|---|

Rejected forms (two or more voices, but unsafe):

- r6-lapar lapar: lapor (2 voices): riskyAlias
- r8-tingkap tingkap: tinkap (2 voices): riskyAlias

## Key words: forms saidWord does not accept, heard in two or more voices

