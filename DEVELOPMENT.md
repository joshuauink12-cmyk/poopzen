# PoopZen development handoff

The development branch contains the PoopZen 1.4.0 source and static build configuration.

## Completed features

- Timed and manual bowel movement logging, editable before-and-after moods, relief, notes, illustrated Bristol classification, mood-only entries, and recovery of active timers and unfinished debriefs.
- English and Spanish UI, persistent light and dark themes, mobile bottom navigation, and reduced-motion support for Zen Corner.
- Daily overview, time-range Insights, journal search and filters, local wellbeing suggestions, and guided breathing, relaxation, and mindfulness.
- JSON and CSV exports, version 1–3 JSON import with merge and confirmed replacement, duplicate ID detection, and confirmed deletion.
- Local browser storage, privacy information, and a static Vercel build with no production dependencies.

## 1.4.0 — Words of Shitdom

A successful new bowel entry opens the reward dialog after the existing journal transaction. Continue immediately closes it and any due Gut Health Check follows. The previous session recap remains available inside the dialog. Edits, deletions, imports, and mood-only check-ins use their existing paths.

The image and quote decks store only catalog IDs and shuffle progress under a separate local storage key. They exhaust independently and avoid the last selection when a new cycle starts. The image deck prefers a different category when one remains. Rendering references only the current WebP file. Sharing renders only catalog content in a canvas and uses browser sharing, PNG download, or Android's system share sheet. A missing image leaves the quote and Continue available.

The source manifests in `wisdom/` list the image rights, hashes, sizes and bilingual descriptions, and the historical quote sources. The build generates the accessible credits page and packages the catalog and WebP files for both web and Android. The optimization uses metadata-free WebP, with a 960-pixel bounding box and a lower resolution on images that need it for a readable file at the chosen size.

## 1.3.0 — Beyond the Throne

The web branch adds optional location fields to legacy-compatible journal records and versioned JSON backups. Poop Geography counts only dated bowel movements and uses records with a location as its percentage denominator. The optional Gut Health Check evaluates new manual and timed logs with a rolling 18-hour window and locally stores its cooldown state. The Android branch adds the opt-in native reminder. See ANDROID.md on that branch for device testing and scheduling limits.

## 1.2.0 — The Enlightened Drop

- A single Web Audio transport owns the ambient source. Track changes schedule the old source to fade out before the next fades in. A meditation handoff snapshots ownership, playback state, track, and offset. Stale asynchronous loads cannot start a second source.
- The app starts silent, and guided soundtracks start on the explicit Begin gesture by default. Quick practices also start their recommended soundtracks on the explicit Start gesture. A dedicated quick-practice preference defaults on; the former default-off value was also written by unrelated settings changes and could not reliably indicate a deliberate opt-out. Guided opt-outs are preserved. Audio preferences persist by browser profile. Returning users press Play to resume their preference. No autoplay, account, analytics, or external streaming is used.
- Five guided practices share the existing Zen timer. Phase 1 quick practices remain in Zen Corner. Completed guided practice records use a separate local storage key and are included in version 3 JSON backups. Older backups can be imported without replacing meditation history.
- The [audio credits](audio/LICENSE.txt) list downloadable sources and modifications. Raw source recordings stay out of Git. The app builds from compressed local masters.

Before public release, listen on headphones and speakers on physical iOS and Android devices. Verify autoplay, Safari interruptions and lock-screen behavior, VoiceOver and TalkBack, and the soundscape volume balance. After deployment approval, test the protected production preview and verify its audio MIME types and CSP.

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

### Release hold — image rights

The repository includes final Commons tags, not the original classifier. Five public-domain labels conflicted with CC BY tags. The current conservative credits reflect the recorded tags only. Check the original file page, photographer, crop and reuse conditions for each before release. Replace Cleopatra with a verified CC0 or public-domain depiction. Resolve or replace the other ShareAlike items too. The catalog checks validate metadata consistency, not legal clearance. Run this separate release check after source review and removal of pending flags.

```sh
node --input-type=module -e "import images from './wisdom/images.json' with {type:'json'}; const held = images.filter(i=>i.restrictions.includes('Pending') || i.license.includes('BY-SA')); console.log(held.map(i=>i.source)); if(held.length)process.exitCode=1"
```
