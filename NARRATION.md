# Offline spoken guidance

Choose a synthetic voice in Zen Corner, in guided setup or in the player. The default is **No narration**. Change the app language to change the language of the voice. The voice and its volume are local preferences in `poopzen.audio.v1`. Existing profiles retain their other settings. No audio starts on launch, on visiting Zen Corner or on selecting a voice before a session.

For voice alone, turn off meditation soundtracks in Advanced audio settings or select Silence in the soundtrack menu. Turn off effects to silence the completion bell. For tones alone, choose No narration and enable the preferred cues. For visual guidance alone, mute audio. Narration takes priority over start and breathing cues. The separate completion chime remains optional.

## Timing and transport

The existing monotonic session clock drives text, animation and spoken prompts. `narration.js` derives a schedule from `meditation.js`. Guided and non-paced quick sessions speak the written steps. Two paced meditations also mark selected whole breathing cycles during longer gaps. Relaxing and box breathing speak the phase names instead of reading visual coaching over the breath count. Only the optional hold pattern uses the comfort-qualified pause prompt. Incomplete cycles finish with natural breathing. A short completion line fits at the end of sessions except when a return-to-natural-breathing prompt already occupies the final four seconds.

The Web Audio transport shares the app's AudioContext. It loads the current prompt and can prepare the next within 1.5 seconds of its start. The cache holds at most five decoded speech buffers and is cleared when leaving or changing voices. A generation counter rejects late loads. Pausing remembers the source's playback offset. Resuming reuses the buffer. A new source cannot extend into the next instruction. A failed or excessively delayed prompt leaves the visual practice running and shows a localized message. The next prompt can play normally. A voice change during a longer instruction can repeat that instruction if there is room. Ambient gain falls by 8 dB over 120 ms and returns over 750 ms after the voice ends. The user's ambient and speech levels stay independent.

On Android the existing native pause and visibility hooks freeze playback on backgrounding or lock. Resume is explicit. During active practice the app requests a lit screen where supported. It adds no microphone, background service or permission. Manually locking the device can interrupt guidance. On the web, browser suspension and timer throttling can interrupt guidance. Web sessions are intended for foreground use.

## Source and redistribution record

- Original [Kokoro-82M v1.0 model card](https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/README.md) and [full-precision ONNX export](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/blob/1939ad2a8e416c0acfeecc08a694d14ef25f2231/README.md) both declare [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Section 2 grants royalty-free reproduction, adaptation and distribution rights subject to the license conditions. The model publisher expressly welcomes production use.
- The four voice packs come directly from the original repository. Their hashes match the prefixes in the [publisher's voice table](https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/VOICES.md). The repository license is the available grant for these assets. No separate per-voice exception, output-only terms, attribution condition on rendered speech or restriction against free offline app distribution was found in the reviewed materials.
- PoopZen distributes only MP3 renderings of its own prompts. It includes a voluntary credit in About. No generator code runs in the app. No model weights, voice embeddings or reference recordings ship with it. If distributing model assets separately, follow Apache section 4, including preservation of applicable notices. The model card credits Koniwa and SIWIS as training inputs.
- This is a review of the published terms. The model license does not guarantee independent speaker clearances or exclusive output rights. No speaker-by-speaker releases were available. No custom voice cloning was performed. The generated speech is not labeled CC0. The independent soundscape licenses remain unchanged.

## Production record

See [manifest](narration/manifest.json) for model and voice identities, immutable source links, exact file hashes, durations, byte sizes, scripts and session mappings. The 24 timeline variants cover all eight guided sessions and every quick exercise length and hold option.

| Language | Female | Male |
| --- | --- | --- |
| US English | af_heart · 0.78× | am_michael · 0.81× |
| Spanish | ef_dora · 0.82× | em_alex · 0.82× |

Local CPU inference used ONNX Runtime 1.32.0, the full-precision graph, the original vocabulary and per-length voice style vectors. eSpeak NG phonemes (en-us and es-419) were mapped to the Kokoro vocabulary. Accent neutrality is not guaranteed. Processing used a second-order 65 Hz high-pass, silence trimming with up to 90 ms lead and 140 ms tail padding, short edge fades, a −19 LUFS mono target before smoothed peak limiting, and FFmpeg libmp3lame at 24 kHz mono, 48 kb/s. No ambience is baked into the app's clips.

## Replacing recordings

1. Run `node scripts/narration-catalog.mjs --scripts` for the text keyed by clip. Each pair is English then Spanish. Guided and quick keys use the stable practice ID and zero-based step index. The short shared cues are defined in `narration.js`.
2. Read the timeline event pairs as absolute session seconds and clip key. Replace the corresponding MP3 under `narration/<voice ID>/`. Preserve the file layout or update the voice mapping, production metadata, tests and credits together. Record at a comfortable pace and leave at least 450 ms before the next event. Keep silence in the timeline.
3. For personal recordings replace synthetic source and license information for those files in the catalog generator and credits before rebuilding. Retain the applicable rights and consent records. The manifest generator describes the current synthetic collection by default.
4. Run `node scripts/narration-catalog.mjs` with FFmpeg on PATH, then `npm test`. The catalog generator decodes every file, rejects invalid levels and recalculates hashes. Ordinary web and Android builds copy the existing recordings without requiring FFmpeg or a speech model.
5. Check every prompt by ear, particularly optional pauses, sibilants, the last words before silence and volume recovery. Test interruption, lock, resume and output routing on physical phones.
