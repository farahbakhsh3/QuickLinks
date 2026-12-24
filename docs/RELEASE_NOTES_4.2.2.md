# QuickLinks 4.2.2

**Status:** Published  
**Release date:** 2026-12-24  
**GitHub Release:** [QuickLinks v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2)  
**Release tag:** `v4.2.2`  
**Previous documented release:** [v4.0.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.0.0)

This document records the v4.2.2 publication reported by the repository owner. The merged source version in `manifest.json`, `package.json`, and `package-lock.json` is 4.2.2. The exact tag target SHA must be taken from the GitHub tag reference, not inferred from the current branch head.

## Changes included

- **Independent Google Search widget:** Add a dedicated search form with an independent enable/disable setting. Enter and button submission open Google results in the current tab; queries are trimmed and encoded, and empty queries are ignored.
- **Dashboard layout:** Place clock, Jalali calendar, and weather in a utility rail on the left. Place Google Search above Links in a right-side main column. The two main panels have equal widths, with 16px spacing and responsive stacking.
- **Persian Google heading:** Localize the widget title to «جستجوی گوگل» and its explanatory hint. Move the Google mark beside the heading in RTL rather than inside the search field.
- **Shortcut context menu:** Add current-tab and new-tab navigation, edit, copy URL, delete/Undo, and keyboard navigation for shortcut cards.
- **Independent local search:** Preserve the Links-panel search as a local shortcut filter, separate from Google Search.

## Merge and CI evidence

The following PRs were merged into `main` using merge commits:
- [PR #50 — Google Search widget](https://github.com/farahbakhsh3/QuickLinks/pull/50)
- [PR #51 — dashboard layout](https://github.com/farahbakhsh3/QuickLinks/pull/51)
- [PR #52 — Persian Google Search heading](https://github.com/farahbakhsh3/QuickLinks/pull/52)

The resulting merge commit is `09277ca44d1b0f2dd3351d34a8dbe8e5c02594a1`. Post-merge GitHub Actions [run #51603597182](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51603597182) completed successfully:
- Unit tests — passed.
- Chromium browser tests — passed.
- Release-integrity tests — passed.

This CI evidence is for the merged `main` commit. It must not be described as tag-specific validation unless the release tag is independently confirmed to point to the same SHA.

## Version metadata

The merged source declares `4.2.2` in:
- `manifest.json`
- `package.json`
- `package-lock.json`
- `package-lock.json` root package metadata

## Known limitations

- Cross-profile Chrome Sync conflict behavior still requires live testing with independent Chrome profiles/devices.
- Network-fetch redirect and private/local destination policy require additional security regression testing; broad HTTP/HTTPS host permissions remain a documented trade-off.
- Backup restore spans Chrome Storage and IndexedDB; failure-injection and recovery testing remain necessary.
- Effective branch protection/ruleset enforcement has not been conclusively verified.
- Manual screen-reader, keyboard-only, and representative low-powered-device checks remain incomplete.

See [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md) for findings, confidence levels, and acceptance criteria. Publication and passing CI do not close these risks.
