# The Divine Revelation · original audio

These six PoopZen cues were composed and synthesized for this project. The score and synthesis source are in scripts/ceremony.py. No third-party recordings, music, instrument banks, performances or samples are incorporated. The owner may bundle the rendered cues with PoopZen for offline distribution without sample royalties or external audio attribution. This statement concerns these six cues only. It does not change the licenses of the existing ambient audio, speech, images or quotations.

| File | Title | Arrangement |
| --- | --- | --- |
| divine | Divine Revelation | Spread D major ninth with a pair of high glass tones |
| decree | Royal Decree | A short horn call answered by a warm low B flat chord |
| bell | The Sacred Bell | Inharmonic partials, close beating modes and a quiet octave |
| discovery | Legendary Discovery | Rising plucked figure above a sustained chord |
| cosmic | Cosmic Wisdom | Slowly swelling open fifths with a suspended upper voice |
| drop | The Enlightened Drop | Descending pizzicato, bass landing and a glass accent |

To reproduce, run python3 scripts/ceremony.py at the root with NumPy, SciPy and FFmpeg with libmp3lame. No synthesis software ships in the application. The generator layers detuned partials with shaped attacks, frequency-dependent decays, stereo positioning, seeded noise convolution and a 320 ms tail fade. It targets −21 LUFS and at most −4 dBTP before 44.1 kHz stereo MP3 encoding at 128 kb/s. The manifest lists the measured post-encode levels and SHA-256 hashes. Codec versions can change the bytes.

Listening review should cover the initial onset and tail, tonal balance at low volume and consistency with existing ambient audio through speakers and headphones. Measurements do not establish subjective quality.
