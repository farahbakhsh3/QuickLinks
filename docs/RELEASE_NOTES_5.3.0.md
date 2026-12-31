# QuickLinks v5.3.0 — Release candidate

**Status:** Release candidate; publication pending.  
**Candidate preparation date:** 2026-12-31  
**Git tag:** Pending.  
**GitHub Release:** Pending.

QuickLinks v5.3.0 introduces a dedicated background-settings experience and a bundled, offline preset library. This document describes the candidate source state; it is not evidence that v5.3.0 has been published.

## Highlights

### Dedicated background settings

- Move all dashboard-background options into a dedicated **پس‌زمینه** settings category, directly after **ظاهر برنامه**.
- Keep theme and accent selection in Appearance.
- Support the default background, solid colors, bundled presets, and personal local images.
- Share image-fit controls between personal images and presets.
- Independently control whether the chosen background is painted behind the Links panel.

### Built-in preset library

- Add twelve original 1920×1080 SVG illustrations, with three presets in each category:
  - Nature
  - Abstract
  - Architecture
  - Minimal
- Use stable preset IDs and a validated JSON catalog.
- Bundle all artwork locally; preset selection does not make remote requests or copy packaged artwork into IndexedDB or Chrome Storage.
- Record artwork provenance and licensing in `assets/backgrounds/ATTRIBUTION.md`.
- Use lazy-loaded thumbnails, category filters, responsive cards, keyboard selection, and accessible selected-state feedback.

### Data integrity and backup

- Keep personal image bytes in IndexedDB, separate from the active background mode.
- Switching to a preset, solid color, or default background does not delete the user's saved personal image.
- Continue using backup format v3. When available locally, a dormant personal image is included in a backup even when a preset is active.
- Validate preset IDs during restore. Unknown or unavailable IDs fall back safely to the default background.
- Restoring a personal image does not replace an active preset.
- If a dormant image ID has no local bytes on the exporting profile, export continues without that image and restore clears the dangling ID.
- Preserve import compatibility for backup formats v1 and v2.

## Engineering and security

- Extend the existing `BackgroundManager`; no parallel background manager is introduced.
- Resolve catalog and artwork paths through `chrome.runtime.getURL()`.
- Validate preset IDs, categories, asset paths, fit modes, positions, and license metadata before use.
- Add no extension permissions, no runtime npm dependencies, no build step, and no new storage database.
- Keep the extension on Manifest V3.
- Guard asynchronous background application against stale results.

## Verification

The staged implementation was delivered through sequential pull requests:

| Stage | Pull request | Scope |
| --- | ---: | --- |
| Settings category | #62 | Dedicated background settings navigation |
| Catalog and artwork | #63 | Twelve original SVG presets and catalog integrity tests |
| Background manager | #64 | Preset resolution, local image retention, backup integration |
| Gallery UI | #65 | Responsive accessible preset gallery |
| Backup round-trip | #66 | Preset and personal-image export/restore |
| Quality gates | #67 | Security, size, permission, responsive, theme, and Links-panel regression tests |
| Candidate metadata | #68 | Version alignment and release-candidate documentation |
| Release-integrity transition | #69 | Candidate-to-published metadata-state checks |
| Final evidence | #70 | Record verified candidate CI and publication checklist status |

All six feature-stage PRs passed their unit, browser, and release-integrity CI jobs on their respective PR head commits before merge. The final version-bump candidate in PR #68 passed unit, browser, and release-integrity CI on its exact PR head SHA. The publication-state transition checks in PR #69 also passed all three jobs. The final documentation-evidence PR #70 passed all three jobs as well. After merge, the v5.3.0 candidate snapshot on `main` at commit `43e16d868f41e7634222968eb1196c1c2f5a9356` passed the push-triggered [workflow run #52951309034](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52951309034), including unit, browser, and release jobs.

Automated tests cover catalog integrity, duplicate IDs, asset safety, license metadata, asset-size budgets, preset fallback, custom-image retention, backup round trips, keyboard selection, mobile layout, theme persistence, Links-panel rendering, and automated WCAG 2.1 A/AA checks.

**Verification boundary:** Automated accessibility checks do not replace manual screen-reader, keyboard-only, and real-device visual review. Those manual checks have not been independently completed for this release candidate.

## Publication checklist

- [x] Merge the final release-preparation PR #68 after CI passes.
- [x] Merge the publication-state integrity update PR #69 after CI passes.
- [ ] Create and verify the `v5.3.0` Git tag at the final release commit.
- [ ] Publish the stable GitHub Release with these notes.
- [ ] Update the README and documentation index from “publication pending” to “published”.
- [ ] Verify the tag, release page, source version, and release-integrity checks agree.

Until these steps are complete, v5.3.0 must be described as a release candidate, not a published stable release.
