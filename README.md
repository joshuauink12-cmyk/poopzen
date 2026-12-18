# PoopZen

**Let that shit go.** A bilingual bowel movement and mood tracker with a meditating poop mascot.

**Version 1.4.0 — Words of Shitdom**

## Features

- Start a timed session and choose how you feel before and after. The timer and unfinished debrief survive a reload.
- Classify a bowel movement with the illustrated Bristol stool scale or choose **Unable to identify**. Relief, duration for manual logs, and notes are optional.
- Review a daily overview, filter the journal, or explore frequency, Bristol types, mood, and relief for 7, 30, or 90 days or all time.
- Get a local, rule-based wellbeing suggestion and try guided breathing, relaxation, or mindfulness in Zen Corner after leaving the toilet.
- Choose from 16 on-demand soundscapes, eight bilingual guided meditations, six quick exercises, and optional cues. Background audio continues across pages and meditation history stays separate from the bowel movement journal.
- Switch between English and Spanish and light and dark themes. Mobile navigation sits at the bottom of the screen.
- Export JSON or CSV, merge or replace the journal from a JSON backup, or clear the journal.

## Android

See [Android setup and testing](ANDROID.md) for the Capacitor project, Windows instructions, and offline verification.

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

Use `POOPZEN_CHROMIUM=/path/to/chromium npm test` to select an installed Chromium. To include the desktop and mobile WebKit backup check, install WebKit with `npx playwright install webkit` and run `POOPZEN_TEST_WEBKIT=1 npm test`. The browser suite uses system Chromium when available and otherwise Playwright's installed Chromium. `npm run test:unit` runs the dependency-free calculation and validation tests. Test records are synthetic. The test HTTP server applies the production security headers and the suite checks browser errors and unexpected external requests.

Manual verification:

1. On a phone, start a poop, choose a mood, and refresh. Finish, change either mood, add a Bristol type and relief score, then refresh again before saving. Reopen the debrief and verify the draft and duration.
2. In Journal, edit a 50-second entry. Verify the form shows 0 minutes and 50 seconds and that editing notes leaves the duration intact. Try a mood-only manual log and filter for it by mood.
3. Switch the language and theme, refresh, and visit all navigation tabs. In Zen Corner, start a practice, pause it, resume it, and stop it.
4. In a separate browser profile with synthetic entries, export JSON and CSV. Import the JSON twice with merge, confirm the second import adds zero entries, and try a corrupted file. Verify that dismissing replace or delete confirmation preserves the journal.

## Audio

**Spoken guidance** is optional for all eight meditations and six quick exercises. Select a female or male synthetic voice in Zen Corner. It follows the app language. Choose No narration for the original visual and optional cue experience. The player remembers the voice and its volume locally. Android includes all recordings offline. Keep the app in the foreground with the screen awake. See [narration sources and replacement guide](NARRATION.md).

Use **Background music** in the header to choose a soundtrack and play it across PoopZen. New profiles start silent, with Inner Peace selected and background volume set to 15%. After a fresh page load, press Play to resume your preferred soundtrack.

In **Zen Corner**, choose a category to preview a soundscape. The player can also play independently of a meditation. Zen volume starts at 25% on new profiles. **Advanced audio settings** includes automatic meditation playback, individual cue controls, and the separate fart opt-in. The master effects switch silences every cue while ambient playback continues. Guided meditations play their recommended track when you press Begin. Select a different track, choose Silence, or turn off guided soundtrack playback in Advanced audio settings. Track and volume controls are also available while the meditation is running. The player restores the previous background state and position after a meditation.

The eight guided sessions include bilingual timed scripts, optional before-and-after moods, a countdown, progress, and reduced-motion support. Completed sessions appear in **Meditation history**, which shows the 30 most recent sessions and totals for the full history. The history can be deleted separately. JSON backups include all meditation records. CSV includes bowel movement, mood-only, and meditation records. Use JSON for restoring data.

The 16 bundled soundscapes include 12 licensed recordings and mixes plus four original loops. See the [audio manifest](audio/manifest.json) for file sizes, source revisions, licenses and measurements. The six cues use original synthesis. See [audio/LICENSE.txt](audio/LICENSE.txt) for exact sources, licenses, and mastering changes. Audio files load from the same origin only when played or previewed. Runtime and build use the bundled assets. Regenerating the masters from legally obtained source recordings requires NumPy and FFmpeg with libmp3lame. Run `python3 scripts/prepare-recordings.py /path/to/recordings` with the source names listed in the credits.

## Back up and restore your data

In **Settings → Your data**, choose **Export JSON** for a restorable backup or **Export CSV** for a spreadsheet. Each export leaves a download link and a copyable text version on the page. If an embedded preview blocks downloads, open the same preview URL in a browser tab, or copy the backup text and save it as a file.

To restore a backup, choose **Import JSON backup** and select the file or paste its text. Merge adds records with new IDs and keeps the existing version of matching records. Replace overwrites the included collections after confirmation. A legacy backup without meditation history leaves that history intact.

## Privacy and limitations

The release build includes a [bilingual privacy policy](privacy.html) and an [About and audio credits page](about.html#audio-credits). Both have direct static URLs and are readable without JavaScript or an app account. The host can still require separate authentication for a private preview.


Journal entries, meditation history, session drafts, and preferences are stored in the browser's local storage for the current origin and profile. There are no accounts, trackers, external services, or server-side journal storage. A hosting provider can receive ordinary requests for static files. Recommendation rules and Zen exercises run locally.

Clearing site data or changing browser profiles or origins can make entries inaccessible. Backups may contain sensitive notes. JSON exports contain saved journal entries and completed meditations. Active drafts and preferences stay in the browser. Import accepts backup formats 1–3. Duplicate IDs are skipped, with existing IDs taking precedence in merge mode. Replacement requires confirmation. CSV prefixes formula-like cells to reduce the risk of spreadsheet evaluation. Open exports only in a location appropriate for their contents.

Charts use the browser's local calendar and assign each session to its start date. Changing time zones can regroup past entries. Durations exclude missing values and mood changes use pairs with both moods. Native browser date and file controls may use the browser or operating system language. The app has no cross-device sync and depends on browser storage availability. Cross-tab writes use Web Locks where supported.

PoopZen is a personal tracking and wellbeing tool. For persistent or concerning symptoms, contact a healthcare professional. Seek urgent medical care for severe or sudden symptoms.

## Deploy on Vercel

After the repository changes are approved and pushed, import the repository in Vercel. Use the repository root and the **Other** framework preset. The checked-in configuration builds with `npm run build`, publishes only `dist/`, and sets security headers. Use Vercel deployment protection if access should be private. No environment variables or API keys are needed. A new hostname has its own browser storage, so export and reimport a backup if you want to move entries there.

## Version history

- **1.4.0 — Words of Shitdom** adds an immediately dismissible reward after every new bowel movement, with an independent image and bilingual quote, and optional sharing.
- **1.3.0 — Beyond the Throne** adds optional manual and timed locations, Poop Geography, Gut Health Check alerts, and an Android-only inactivity reminder.
- **1.2.0 — The Enlightened Drop** adds continuous optional background audio, 12 soundscapes, sound effects, guided meditations, and separate meditation history.
- **1.1.0 — The Second Drop** adds bilingual UI, a visual Bristol scale, draft recovery, expanded insights, Zen Corner, and backup import.
- **1.0.0 — The First Drop** introduces the journal, timers, moods, relief, and duration tracking.

See [CHANGELOG.md](CHANGELOG.md) for details. The [development handoff](DEVELOPMENT.md) records the fixes, verification coverage, and work still pending.

## Hall of Shit

Open **Hall of Shit** from the sidebar or the link beside the mobile logo. Select any medal for its details. The collection follows ordinary activity. Never change when you go to the bathroom, sleep or breathe to collect a medal. The 30 secret entries hide their artwork and rules in the interface. The offline source is readable.

Notices are in-app only. Settings lets you hide them or opt into a quiet version of the save cue with effects enabled. **Retrospective** means the journal or saved practice history supplies evidence but no unlock timestamp. The Hall does not infer previous gallery visits from shuffled queues. Currently loaded cards and successfully started soundscapes count going forward. A share records a handoff or download request, not confirmation of delivery.

JSON backups include the Hall. CSV stays unchanged. Merge combines IDs and keeps the earliest known dates and local notice choices. For anonymous counters it takes the greater snapshot or the total proven by merged records, whichever is higher. Separate unlogged activities on different devices cannot be distinguished from duplicate backups. Replace restores the supplied collection and preferences. Older backups without the Hall preserve it and add any retrospective evidence. Unknown trophy IDs are ignored. Deleting entries or meditation history keeps unlocked trophies. Clearing all site or app data removes the Hall too.

Active practices request screen wakefulness where supported. Pausing, stopping, leaving or finishing releases it. You can still lock the screen. Browser support and power policies vary.

### Words of Shitdom · The Divine Revelation
A new bowel entry opens one independently shuffled image and quotation. You can continue immediately. Expand **Artwork credits** for the source or **Session debrief** for your check-in. Sharing is optional. The artwork and quotation are paired randomly and do not imply endorsement. Discovery counts come from the Hall.

For an optional musical flourish, turn on **Meditation and journal sounds** under **Zen Corner → Advanced audio settings**, then **Ceremonial sound** under **Settings → Reward experience**. The flourish replaces the normal save and comic sounds on these cards. Android also offers a separate light haptic tick where the device allows it. Both choices start off.
