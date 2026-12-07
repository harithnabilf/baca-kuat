# Baca Kuat

A child reads Malay aloud for five minutes. The AI listens. The parent is told what to practise tomorrow.

Student prototype for ILMUcode: Jom Bina (YTL AI Labs), December 2026. Not a Ministry of Education tool and not a diagnosis.

**Status:** being built. This README will be completed as the app is.

## How it is being built

- Planning, research and the build spec (`BUILD_SPEC.md`): Claude.
- Code: Claude Opus, working from that spec.
- The product itself runs on the ILMU API: `ilmu-asr-v4.2` (listening), `ilmu-tts-v2.1` (voice) and an ILMU text model (the parent's summary).
