# QuickLinks v5.3.10

**Status:** Release candidate; publication pending.  
**Release date:** Pending publication.  
**Git tag:** Pending (intended tag: `v5.3.10`).  
**GitHub Release:** Pending.

QuickLinks v5.3.10 consolidates the current implementation on `main` since the latest published stable release, v5.1.0. It supersedes the unpublished v5.3.8 candidate. The version increment aligns release metadata; it does not claim additional runtime functionality beyond the merged implementation.

## What's included

### Dashboard visual system
- Apply a shared visual system for spacing, component radii, elevation, focus states, and motion.
- Refine shortcut cards with compact sizing, aligned icon frames, readable titles, clear group labels, and improved action affordances.
- Improve drag feedback and narrow-screen layout.
- Respect reduced-motion preferences and preserve keyboard and touch access to card actions.

### Background personalization
- Provide a dedicated **پس‌زمینه** settings category, separate from theme and accent settings.
- Support default, solid-color, local-image, and bundled-preset background modes.
- Include twelve bundled SVG illustrations across Nature, Abstract, Architecture, and Minimal categories.
- Provide category filtering, lazy-loaded local artwork, keyboard-operable selection, and accessible selected-state feedback.
- Preserve image-fit options: Cover, Contain, Stretch, Original size, Fit width, Fit height, and Tile.
- Allow the selected background to be shown or hidden independently behind the Links panel.
- Preserve dormant custom-image data when switching background modes and include locally available custom background image bytes in backup format v3.
- Validate preset identifiers during restore and safely fall back when a preset is unavailable.

### Compatibility and security
- Preserve Chrome Extensions Manifest V3 and the existing extension identity.
- Keep the no-build, classic-script runtime and zero runtime npm dependencies.
- Add no new extension permissions, remote artwork dependencies, or storage databases.
- Preserve import compatibility for backup formats v1 and v2.
- Keep custom icon and background image bytes profile-local in IndexedDB; Chrome Sync does not synchronize those binary blobs.

## Version metadata

The following values are aligned at `5.3.10`:
- `manifest.json` → `version`
- `package.json` → `version`
- `package-lock.json` → top-level `version`
- `package-lock.json` → `packages[""].version`

## Verification

The merged v5.3.8 source commit `c2c7e2d6069117679f25e2ad010a0c92dd29b773` passed Unit, Browser, and Release Integrity jobs in [workflow run #52954446788](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52954446788). This is evidence for that earlier commit only.

The v5.3.10 candidate must pass Unit, Chromium Browser, and Release Integrity CI on the exact commit intended for tagging. Manual keyboard-only, screen-reader, representative real-device visual, and cross-profile Sync checks must be reported separately; automated CI does not prove those properties.

## Installation

1. Download the source archive from the published GitHub Release.
2. Extract the archive.
3. Open `chrome://extensions` in Google Chrome.
4. Enable **Developer mode**.
5. Select **Load unpacked**.
6. Choose the extracted QuickLinks directory containing `manifest.json`.

## Publication checklist

- [ ] Confirm all four version metadata values are exactly `5.3.10`.
- [ ] Pass Unit, Browser, and Release Integrity CI on the exact release commit.
- [ ] Review the full diff and ensure no unrelated files or private/user data are included.
- [ ] Complete or explicitly defer manual accessibility, visual, and cross-profile checks.
- [ ] Merge the approved candidate PR.
- [ ] Create tag `v5.3.10` at the final validated commit and verify its target SHA.
- [ ] Publish the stable GitHub Release using these notes.
- [ ] Update README and documentation index so v5.3.10 becomes the latest published stable release.
- [ ] Verify that the tag, release URL, source metadata, and CI evidence all refer to the same commit.

Until the tag and GitHub Release are verified, v5.3.10 must be described as a release candidate, not a published stable release.
