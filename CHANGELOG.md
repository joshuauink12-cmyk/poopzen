# Changelog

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
