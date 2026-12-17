# Changelog

## 1.4.0 — Words of Shitdom

- Added 200 locally bundled images and 500 English and Spanish quotes, drawn from independent shuffle decks.
- Show a reward immediately after a new manual or timed bowel movement, with an always-available Continue action.
- Added share cards, local image and quote credits, and a native Android image share sheet.

## 1.3.0 — Beyond the Throne

- Added optional bowel movement locations, editable custom labels, backup coverage, and Poop Geography statistics.
- Added a configurable local Gut Health Check for three bowel movements within 18 hours, limited to once per 24 hours.
- Added an opt-in Android inactivity reminder with local scheduling and English and Spanish notifications.

## 1.2.0 — The Enlightened Drop

- Gives each quick practice a recommended default soundtrack and lets a meditation retry failed audio on Resume. Restart keeps the original background playback state.

- Adds standalone English and Spanish privacy information, instructions for exporting and deleting data, and an accessible About page with complete audio attributions.

- Keeps export links available and adds copy-and-paste backup recovery for download-restricted views. CSV now includes meditation history, alongside journal and mood records.

- Fixes guided soundtracks starting silent by default. The Begin gesture now starts the recommended track at a default 25% volume, with in-session track, silence, and volume controls.

- Adds one app-wide audio transport, 12 recorded soundscapes, a category-based player, and individual cue controls.
- Adds five bilingual guided meditations, mood-based suggestions, optional reflection, and separate meditation history in JSON backups.

### Phase 1

- Adds five original local ambient soundscapes, playback controls, independent volumes, and a persistent mute preference.
- Adds opt-in meditation and journal cues, plus a separate opt-in comic sound for newly logged bowel movements.
- Documents the audio assets under CC0 and adds audio regression tests. Existing meditation flows and journal storage are preserved.

## 1.1.0 — The Second Drop

### Added

- English and Spanish interface, localized dates, persistent language preference, and mobile bottom navigation.
- Illustrated Bristol stool scale with seven types and an explicit unable-to-identify choice.
- Time-range insights, mood comparisons, relief distributions, journal filters, and note search.
- Zen Corner with three guided practices, pause and resume, and reduced-motion support.
- JSON backup import with merge and confirmed replacement, CSV export, and privacy information.
- Automated calculation and Chromium regression tests, plus static Vercel build configuration.

### Fixed

- Duration editing uses integer minute and second fields and preserves exact stored seconds.
- Both moods can be changed during the debrief. Timer timestamps and draft fields survive a reload.
- The mobile mascot sits outside the text and button layout.
- Missing measurements stay separate from zero, and paired mood percentages use the recorded pairs.
- Loading legacy journals preserves old entries that have no Bristol classification.

## 1.0.0 — The First Drop

- Initial journal, timed and manual sessions, mood and relief logging, dashboard, JSON export, and dark mode.
