# QuickLinks v5.3.8 — Release candidate

**Status:** Release candidate; publication pending.  
**Candidate preparation date:** 2026-12-31  
**Git tag:** Pending.  
**GitHub Release:** Pending.

QuickLinks v5.3.8 is the current release candidate. It supersedes the earlier unpublished v5.3.0 candidate and carries forward the implementation already merged into `main`. The version bump aligns the release metadata; it does not claim a new feature set beyond the merged source.

## Included product scope

### Dashboard visual system and shortcut cards
- Apply shared spacing, radius, elevation, motion, focus, and shortcut-card design tokens across dashboard surfaces.
- Refine shortcut-card density, icon frames, title/group hierarchy, action controls, drag feedback, and narrow-screen sizing.
- Respect reduced-motion preferences and preserve keyboard/touch access to card actions.

### Background settings and preset library
- Provide a dedicated **پس‌زمینه** settings category, separate from theme and accent controls.
- Support default, solid-color, personal-image, and bundled-preset background modes.
- Include twelve original 1920×1080 SVG illustrations across Nature, Abstract, Architecture, and Minimal categories.
- Provide responsive category filtering, lazy-loaded artwork, keyboard selection, and accessible selected-state feedback.
- Keep packaged preset artwork local to the extension; do not copy it into IndexedDB or Chrome Storage.
- Preserve dormant personal-image data when switching background modes and include locally available custom image bytes in backup format v3.
- Validate preset IDs during restore and fall back safely when a preset is unknown or unavailable.

## Compatibility and security boundaries

- Preserve Manifest V3 and the existing stable extension identity.
- Keep the no-build, classic-script runtime and zero runtime npm dependencies.
- Add no extension permissions, remote artwork dependencies, or new storage database.
- Preserve backup import compatibility for formats v1 and v2.
- Keep custom icon and background image bytes profile-local in IndexedDB; Chrome Sync does not synchronize those binary blobs.
- Automated checks do not constitute penetration testing, security certification, or proof of conflict-free cross-profile Sync.

## Version alignment

The following metadata must all report `5.3.8`:
- `manifest.json` → `version`
- `package.json` → `version`
- `package-lock.json` → top-level `version`
- `package-lock.json` → `packages[""].version`

## Verification

The preceding v5.3.0 source snapshot at commit [`f936f310a58712105d40fb312c48c5918d602a90`](https://github.com/farahbakhsh3/QuickLinks/commit/f936f310a58712105d40fb312c48c5918d602a90) passed the push-triggered [workflow run #52953257444](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52953257444), including unit, browser, and release jobs. This is historical evidence for that commit only.

**The v5.3.8 candidate must pass unit, Chromium browser, and release-integrity CI on its exact candidate commit before merge and publication.** The new run's results will be recorded after it completes.

Manual keyboard-only, screen-reader, and representative real-device visual reviews have not been independently evidenced here. Do not infer their completion from automated checks.

## Publication checklist

- [ ] Confirm all four version metadata values are exactly `5.3.8`.
- [ ] Pass unit, browser, and release-integrity CI on the exact candidate commit.
- [ ] Review the complete PR diff and confirm no unrelated source or user data is included.
- [ ] Complete or explicitly carry forward manual visual, keyboard-only, and screen-reader review.
- [ ] Merge the approved candidate PR.
- [ ] Create and verify tag `v5.3.8` at the final validated release commit.
- [ ] Publish the stable GitHub Release with these notes.
- [ ] Update README and documentation index to identify v5.3.8 as the latest published stable release.
- [ ] Verify the tag target, release URL, source version, and release-integrity checks agree.

Until the tag and GitHub Release are verified, v5.3.8 must be described as a release candidate, not a published stable release.
