# PoopZen development handoff

The development branch contains the PoopZen 1.2.0 Phase 1 source and static build configuration. The production deployment is pending approval.

## Completed features

- Timed and manual bowel movement logging, editable before-and-after moods, relief, notes, illustrated Bristol classification, mood-only entries, and recovery of active timers and unfinished debriefs.
- English and Spanish UI, persistent light and dark themes, mobile bottom navigation, and reduced-motion support for Zen Corner.
- Daily overview, time-range Insights, journal search and filters, local wellbeing suggestions, and guided breathing, relaxation, and mindfulness.
- JSON and CSV exports, version 1–3 JSON import with merge and confirmed replacement, duplicate ID detection, and confirmed deletion.
- Local browser storage, privacy information, and a static Vercel build with no production dependencies.

## 1.2.0 Phase 1

Zen Corner now offers five original synthesized soundscapes and optional cues. See [the audio credits](audio/LICENSE.txt). Phase 2 will address interactive meditation design. Physical-device audio interruptions, mobile Safari playback, VoiceOver, and TalkBack remain manual checks.

## Fixed bugs

| Issue | Root cause | Fix |
| --- | --- | --- |
| 50 seconds edited as 0.8333… minutes | The form divided stored seconds by 60 | Separate whole-minute and second inputs preserve the exact duration |
| Before mood could not be changed after stopping the timer | The debrief disabled that control and saved the original start mood | Both mood controls are editable and the debrief saves the selected values |
| The mascot overlapped dashboard copy near 400 px | The absolutely positioned artwork did not have reserved space beside the copy | The mobile hero places the mascot in its own space |
| Spanish mode left static labels in English | The translation pass skipped the static page shell | Static labels, navigation, and accessibility text now follow the selected language |

## Verification completed

The 1.1.0 regression suite has five data tests and seven Chromium tests. It checks duration and mood handling, timer and draft recovery, concurrent tabs, import and export, journal workflows, timezone boundaries, and all five views at nine widths in both languages and themes. The suite creates synthetic records at runtime and uses isolated browser profiles. See the [README](README.md#test) for commands and manual verification steps.

## Pending improvements and remaining tests

- Test on physical iOS and Android devices, including Safari and native date and file pickers. Verify small-screen keyboard behavior and bottom navigation with device safe areas.
- Run a manual VoiceOver and TalkBack pass in both languages. Check focus order, dialog announcements, Bristol selection, and timer behavior.
- Verify recovery after browser suspension, storage denial or quota exhaustion, and concurrent edits in environments without Web Locks. Decide whether the fallback needs stronger guarantees based on those results.
- Smoke-test a protected Vercel deployment after approval. Verify production response headers, all routes, and an export/import round trip when moving between origins.

## Repository data policy

Keep real journal records, browser profiles, exported backups, generated builds, and credentials outside Git. Test inputs can be synthetic literals generated in test code. Keep any generated journal records or exported test files in the test runner’s temporary storage. The production build copies only the app’s static assets into `dist/`.
