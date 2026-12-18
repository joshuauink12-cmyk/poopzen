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

### Image rights review for 1.4.0

Links below pin the Commons revisions inspected. The live file links, source SHA-1, packaged WebP SHA-256, license links and bilingual descriptions are in `wisdom/images.json`. All five substitutions keep their category. The deck maps both queued and last-seen IDs. The build distributes only resized WebP copies. For the three retained files, the downloaded originals matched the existing source hashes.

| Reviewed file | Evidence and decision |
| --- | --- |
| [91281949 Caesar](https://commons.wikimedia.org/w/index.php?oldid=1238431061) | Ángel M. Felicísimo’s [original photograph](https://commons.wikimedia.org/w/index.php?oldid=1306005492) and the Commons crop carry [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The bust’s age does not remove the photographer’s rights. Keep the cropped title, photographer, source, license and conversion notice. |
| [62549853 Cleopatra](https://commons.wikimedia.org/w/index.php?oldid=1102116003) | José Luiz’s photograph carries CC BY-SA 4.0. Replace with [67144751](https://commons.wikimedia.org/w/index.php?oldid=1293641164), John Sartain’s steel engraving of Cleopatra VII. Commons identifies a faithful reproduction of a public-domain 2D original, PD-Art and PD-old-100-expired. This is an artistic depiction. |
| [117978368 Lamentation](https://commons.wikimedia.org/w/index.php?oldid=1131182825) | Giotto’s artwork is public domain. Gennadii Saus i Segura lists CC BY-SA 4.0 for the reproduction. Replace with [29521734](https://commons.wikimedia.org/w/index.php?oldid=1273552078), the Web Gallery of Art reproduction of the same fresco, marked PD-Art and expired copyright. |
| [127245304 Ramos-Horta](https://commons.wikimedia.org/w/index.php?oldid=1264391586) | The timor-leste.gov.tl portrait lists a national government exception and CC BY-SA 4.0. Replace with [42812335](https://commons.wikimedia.org/w/index.php?oldid=1251657169), Alexander Gardner’s 1863 Lincoln portrait, public-domain scan of an expired work. |
| [19005805 Ferret](https://commons.wikimedia.org/w/index.php?oldid=1304481540) | USFWS Mountain Prairie lists CC BY 2.0 alongside a US federal public-domain notice. Keep under CC BY 2.0 and include the requested J. Michael Lockhart / USFWS credit. |
| [506856 Vendors](https://commons.wikimedia.org/w/index.php?oldid=1304813474) | Dschwen offers a choice. Select [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) independently of GFDL and migrated BY-SA 3.0. |
| [231792 Clinton](https://commons.wikimedia.org/w/index.php?oldid=1318707302) | Bob McNeely’s official White House photo is US public domain with a personality-rights warning. Replace with [33527](https://commons.wikimedia.org/w/index.php?oldid=1301247422), Ulysses S. Grant, Library of Congress Brady-Handy collection, PD-Brady-Handy. |
| [148344970 von der Leyen](https://commons.wikimedia.org/w/index.php?oldid=1160224355) | European People’s Party, CC BY 2.0 with a personality-rights warning. Replace with [6640482](https://commons.wikimedia.org/w/index.php?oldid=1139606406), Alexander Bassano’s 1882 Queen Victoria portrait, public-domain scan of an expired work. |

The earlier public-domain labels conflicted with five recorded CC attribution tags. The original classifier is absent. Check the photograph and the subject separately when adding files. The check below catches pending reviews and selected ShareAlike licenses. It cannot certify worldwide rights. Commons notes that rules on faithful reproductions vary by jurisdiction. Public-figure cards explicitly disassociate the randomly selected quotation from the depicted person.

```sh
node --input-type=module -e "import images from './wisdom/images.json' with {type:'json'}; const held = images.filter(i=>i.restrictions.includes('Pending') || i.license.includes('BY-SA')); console.log(held.map(i=>i.source)); if(held.length)process.exitCode=1"
```

## Zen Corner · 1.4.0

- Keep script steps in ascending absolute seconds, beginning at zero. Each bilingual prompt remains available until the next timestamp, leaving quiet practice time. Optional offline speech follows the same timeline. See [the recording guide](NARRATION.md). Keep practice IDs stable and retain accepted legacy durations when changing a session. Quick exercises use proportional offsets and do not write history.
- The player derives elapsed time from a monotonic start and accumulated active milliseconds. Rendering follows the existing app timer, with second-level updates and a phase-local Web Animation seeking to the same position. Changes in motion preference are checked independently. Box breathing starts without holds and returns to natural breathing for any incomplete cycle. The grounding skip control advances the exercise clock to the next sense. Pause for extra time.
- A session temporarily owns the existing Web Audio transport. Stopping or finishing restores the saved background position. Leaving the Zen route pauses the practice. Return to resume or stop it. A new page remains silent. Keep the start, breath and completion cues optional and separate from the music gain.
- Use Python 3, NumPy and FFmpeg with libmp3lame to rebuild only the four original soundscapes with `python3 scripts/ambient.py`. Do not run the legacy cue generator against the current library as it also writes old soundscapes. The manifest uses decoded seconds, exact bytes, SHA-256, integrated EBU R128 LUFS and true peak dBTP. Seam delta is the largest absolute channel step across the join divided by the standard deviation of adjacent sample differences over both channels at 32 kHz. These are engineering checks. Listen through multiple joins on devices before public release.
- The Wikimedia revision fields identify the file pages checked for the recording credits. The music credits apply to those particular files. Neither a composer's name nor a composition's age establishes reuse rights.

### Hall maintenance
- Keep the first field of each row in hall-catalog.js stable. Uppercase tier codes mark secrets. The final field draws a 24-unit engraving. When changing category boundaries, update the section ends and fixtures together.
- hall-engine.js contains pure evaluation and snapshot rules. hall-store.js handles storage and post-save events. hall.js renders from trusted catalog strings only. Keep the image ID allowlist aligned with the published library. Do not copy journal text into progress. Store at most one local date and visit type for the same-day combination.
- Run npm test for the production build and all local fixtures. tests/hall.test.js walks the complete collection using the real IDs, including both individual and combined triggers. Verify hidden rules are absent from collapsed and expanded HTML. Check the visibility lifecycle on real devices in addition to the simulated wake-lock tests.

### The Divine Revelation · 1.4.0 freeze
- Persist the new record before opening the dialog. Hall events are queued until the reward and any due Gut Health Check close. Do not infer discoveries from an old shuffle deck. Quotes count on presentation and images only after a successful load. Hall remains the sole source of discovery totals.
- The five frames and twenty paired proclamations in ceremony.js do not change the decks. Animation runs for up to 1.11 seconds. The modal controls are always available. The card preserves the complete image and keeps the creator and license separate from the quotation. Export uses only catalog values and the selected frame palette. Keep the 1080 × 2400 maximum and the Android 6 MB limit in tests.
- See revelation/README.md for the six synthesized cues. Settings offers a separate opt-in. The master effects switch, sound effects volume and mute still apply. The selected cue replaces the ordinary save and comic effects for that reward. Cues use the existing effects bus without modifying ambient volume. Backgrounding, dismissal and navigation invalidate pending work. The native haptic preference is independent.
- For device review use a test profile or clean device. Verify actual haptic response with device feedback both enabled and disabled, hot and cold playback, headphones and Bluetooth, rapid Continue, Android Back, screen lock, TalkBack, large text and native PNG handoff. Do not add a production debug trigger.
