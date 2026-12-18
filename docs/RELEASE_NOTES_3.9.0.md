# QuickLinks 3.9.0

**Release date:** 2026-12-17  
**Status:** Published  
**Tag:** [v3.9.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v3.9.0)  
**Tagged source commit:** `3fbc7b5384edf83314990264677a9ee6279d1ed1`

This document describes the immutable `v3.9.0` release only. Changes committed to `main` after the tag are not included in this release.

## Changes included in v3.9.0

- **Cleaner dashboard:** Removed the introductory welcome section so dashboard content is the first focus when a new tab opens.
- **Better Settings entry:** Global Settings opens on **Appearance** by default. Widget-specific settings opened from dashboard controls continue to go directly to the selected widget.
- **Correct Settings click handling:** The Settings button no longer treats the browser click event as a widget identifier.
- **Safer routine deletion:** Shortcut and custom-group deletion use independent five-second Undo notifications. Full-dashboard replacement during backup restore still requires explicit confirmation.
- **Consistent release metadata:** The extension manifest, npm package metadata, and lockfile are set to `3.9.0`.

## Installation

1. Download the source archive from the [v3.9.0 GitHub Release](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v3.9.0), or clone the repository at tag `v3.9.0`.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Select **Load unpacked** and choose the directory containing `manifest.json`.
4. Reload QuickLinks and open a new tab.

Keep a JSON backup before replacing an existing installation. Chrome Sync data is associated with the extension ID; follow the [stable extension identity guide](EXTENSION_ID.md) when migrating an installation.

## Compatibility and limitations

- The release uses Manifest V3 and does not require a build step.
- Chrome Sync remains subject to Chrome quotas and asynchronous propagation.
- Icon image blobs stored in IndexedDB are local to each profile.
- Backup restore replaces the current dashboard dataset; it does not merge backups.
- Manual cross-profile Sync, external-network, accessibility, and real-device performance checks must be reported separately from automated CI results.

## Verification record

The published GitHub Release is attached to tag `v3.9.0`. Consult the tag and its workflow history for evidence tied to the exact release snapshot. Do not use a later `main` workflow result as evidence that the tagged commit was tested.
