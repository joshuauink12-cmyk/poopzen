# PoopZen

**Let that shit go.** A bilingual bowel movement and mood tracker with a meditating poop mascot.

**Version 1.2.0 — The Enlightened Drop (Phase 1)**

## Features

- Start a timed session and choose how you feel before and after. The timer and unfinished debrief survive a reload.
- Classify a bowel movement with the illustrated Bristol stool scale or choose **Unable to identify**. Relief, duration for manual logs, and notes are optional.
- Review a daily overview, filter the journal, or explore frequency, Bristol types, mood, and relief for 7, 30, or 90 days or all time.
- Get a local, rule-based wellbeing suggestion and try guided breathing, relaxation, or mindfulness in Zen Corner after leaving the toilet.
- Play five optional ambient soundscapes in Zen Corner with or without a meditation. Ambient volume, effect volume, mute, and the optional fart cue are independently configurable.
- Switch between English and Spanish and light and dark themes. Mobile navigation sits at the bottom of the screen.
- Export JSON or CSV, merge or replace the journal from a JSON backup, or clear the journal.

## Run locally

The app uses HTML, CSS, vanilla JavaScript modules, and SVG. It has no production dependencies or backend. Serve it over localhost or HTTPS.

With Node.js 20+ and Python 3:

```sh
npm run build
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open [localhost:3000](http://localhost:3000). Run the build again after changing source files.

## Test

```sh
npm ci
npx playwright install chromium
npm test
```

Use `POOPZEN_CHROMIUM=/path/to/chromium npm test` to select an installed Chromium. The browser suite uses system Chromium when available and otherwise Playwright's installed Chromium. `npm run test:unit` runs the dependency-free calculation and validation tests. Test records are synthetic. The test HTTP server applies the production security headers and the suite checks browser errors and unexpected external requests.

Manual verification:

1. On a phone, start a poop, choose a mood, and refresh. Finish, change either mood, add a Bristol type and relief score, then refresh again before saving. Reopen the debrief and verify the draft and duration.
2. In Journal, edit a 50-second entry. Verify the form shows 0 minutes and 50 seconds and that editing notes leaves the duration intact. Try a mood-only manual log and filter for it by mood.
3. Switch the language and theme, refresh, and visit all navigation tabs. In Zen Corner, start a practice, pause it, resume it, and stop it.
4. In a separate browser profile with synthetic entries, export JSON and CSV. Import the JSON twice with merge, confirm the second import adds zero entries, and try a corrupted file. Verify that dismissing replace or delete confirmation preserves the journal.

## Audio

Open **Zen Corner → Zen audio**, choose a soundscape, and press **Play audio**. Pause preserves position, Stop returns to the beginning, and Mute silences both audio channels. Leaving Zen Corner stops the ambient loop. Ambient audio never starts on page load. Meditation and journal cues and the new-entry fart cue are off by default. Preferences are stored on this browser. Cue sounds are heard only after opting in and interacting with the page.

All tracks are synthesized and bundled with the app. Each track downloads only when selected for playback. See [audio/LICENSE.txt](audio/LICENSE.txt) for the asset list and CC0 terms. To regenerate the tracks, use `python3 scripts/generate-audio.py` with NumPy and FFmpeg with libmp3lame installed. Runtime and build use the bundled files and require neither tool.

## Privacy and limitations

Journal entries, session drafts, and preferences are stored in the browser's local storage for the current origin and profile. There are no accounts, trackers, external services, or server-side journal storage. A hosting provider can receive ordinary requests for static files. Recommendation rules and Zen exercises run locally.

Clearing site data or changing browser profiles or origins can make entries inaccessible. Backups may contain sensitive notes. JSON exports contain saved entries rather than active drafts or preferences. Import accepts backup formats 1–3. Duplicate IDs are skipped, with existing IDs taking precedence in merge mode. Replacement requires confirmation. CSV prefixes formula-like cells to reduce the risk of spreadsheet evaluation. Open exports only in a location appropriate for their contents.

Charts use the browser's local calendar and assign each session to its start date. Changing time zones can regroup past entries. Durations exclude missing values and mood changes use pairs with both moods. Native browser date and file controls may use the browser or operating system language. The app has no cross-device sync and depends on browser storage availability. Cross-tab writes use Web Locks where supported.

PoopZen is a personal tracking and wellbeing tool. For persistent or concerning symptoms, contact a healthcare professional. Seek urgent medical care for severe or sudden symptoms.

## Deploy on Vercel

After the repository changes are approved and pushed, import the repository in Vercel. Use the repository root and the **Other** framework preset. The checked-in configuration builds with `npm run build`, publishes only `dist/`, and sets security headers. Use Vercel deployment protection if access should be private. No environment variables or API keys are needed. A new hostname has its own browser storage, so export and reimport a backup if you want to move entries there.

## Version history

- **1.2.0 — The Enlightened Drop (Phase 1)** adds optional ambient audio and sound effects.
- **1.1.0 — The Second Drop** adds bilingual UI, a visual Bristol scale, draft recovery, expanded insights, Zen Corner, and backup import.
- **1.0.0 — The First Drop** introduces the journal, timers, moods, relief, and duration tracking.

See [CHANGELOG.md](CHANGELOG.md) for details. The [development handoff](DEVELOPMENT.md) records the fixes, verification coverage, and work still pending.
