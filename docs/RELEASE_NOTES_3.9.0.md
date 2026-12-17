# QuickLinks 3.9.0

**Release date:** 2026-12-17  
**Status:** Release candidate — pending final validation and publication

QuickLinks 3.9.0 streamlines the New Tab experience and improves the first interaction with Global Settings. This release also carries forward the recent deletion-recovery improvements.

## What's changed

- **Cleaner dashboard:** Removed the introductory welcome section so dashboard content is the first focus when a new tab opens.
- **Better Settings entry:** Global Settings now opens on **Appearance** by default. Widget-specific settings opened from dashboard controls continue to go directly to the selected widget.
- **Correct Settings click handling:** The Settings button no longer treats the browser click event as a widget identifier.
- **Safer routine deletion:** Shortcut and custom-group deletion use independent five-second Undo notifications. Full-dashboard replacement during backup restore still requires explicit confirmation.
- **Consistent release metadata:** The Chrome extension manifest, npm package metadata, and lockfile are all set to `3.9.0`.

## Validation

The release branch adds architecture, settings, and Chromium browser regression coverage for the removed welcome section and the default Appearance view. The complete CI suite must pass on the final release commit before publication.

## Installation

1. Download the QuickLinks 3.9.0 source archive or clone the repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Select **Load unpacked** and choose the directory containing `manifest.json`.
4. Reload QuickLinks and open a new tab.

Keep a JSON backup before replacing an existing installation. Chrome Sync data is associated with the extension ID; follow the repository's [stable extension identity guide](EXTENSION_ID.md) when migrating an installation.

## Release status and known limitations

This release note is prepared for the 3.9.0 candidate. Do not publish the GitHub Release or tag until the remaining manual production checks are complete: cross-profile Sync conflict/recovery, network-interruption and Sync-quota recovery, manual accessibility verification, real-device performance profiling, and documented acceptance of the private-network metadata-fetch risk. The final CI run must also be green on the exact release commit.
