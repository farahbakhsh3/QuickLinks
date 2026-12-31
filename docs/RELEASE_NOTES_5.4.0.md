# QuickLinks v5.4.0

**Status:** Release candidate; publication pending.  
**Release date:** Pending publication.  
**Git tag:** Pending (intended tag: `v5.4.0`).  
**GitHub Release:** Pending.

QuickLinks v5.4.0 expands the packaged background preset gallery from twelve original SVG illustrations to all 74 artwork files currently present in the four background category folders.

## What's included

### Expanded background gallery
- Include all 62 JPG photographs and all 12 existing SVG illustrations.
- Preserve the four existing categories: Nature (22), Abstract (20), Architecture (13), and Minimal (19).
- Register every packaged image in `assets/backgrounds/presets.json` with a stable unique ID and local source/thumbnail paths.
- Preserve category filters, keyboard-operable gallery, image-fit controls, preview, Save/Cancel, and selected-preset persistence.
- Keep image loading local to the extension package. No CDN, remote image URL, new permission, or runtime dependency is introduced.

### Validation and provenance
- Extend `BackgroundManager` to validate safe JPG and SVG paths, including existing JPG filenames with spaces and punctuation.
- Validate the expected license marker by asset type: original SVGs remain `GPL-3.0-only`; JPG entries carry the repository-owner-confirmed free-license provenance marker.
- Expand catalog tests to assert that every packaged artwork is selectable, JPEG signatures are valid, IDs/paths are safe, and the total artwork budget stays below 35 MiB.
- Record the free-license confirmation for JPGs without inventing exact license names, creators, or source URLs that were not supplied.

### Compatibility
- Preserve the existing four category IDs, twelve SVG preset IDs, background settings model, and backup format.
- Keep preset files packaged locally and selected presets persisted by stable ID only.
- Add no extension permissions, remote artwork dependencies, or runtime packages.

## Version metadata

The following values are aligned at `5.4.0`: `manifest.json`, `package.json`, `package-lock.json` top-level `version`, and `package-lock.json` `packages[""].version`.

## Verification

The candidate must pass Unit, Chromium Browser, and Release Integrity CI on the exact commit intended for tagging. Manual Chrome review must verify all four category filters, thumbnail rendering, selection/preview, crop behavior, keyboard operation, narrow viewports, and contrast over representative images.

## Publication checklist

- [ ] Confirm all four version metadata values are exactly `5.4.0`.
- [ ] Pass Unit, Chromium Browser, and Release Integrity CI on the exact release commit.
- [ ] Manually inspect the gallery in Chrome at desktop and narrow viewport sizes.
- [ ] Review JPG source/license details and update attribution if exact terms become available.
- [ ] Review the full diff and ensure no unrelated files or private/user data are included.
- [ ] Merge the approved candidate PR.
- [ ] Create tag `v5.4.0` at the final validated commit and verify its target SHA.
- [ ] Publish the stable GitHub Release and update README/documentation index.

Until the tag and GitHub Release are verified, v5.4.0 must be described as a release candidate, not a published stable release.