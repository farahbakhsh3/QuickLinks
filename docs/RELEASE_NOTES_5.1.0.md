# QuickLinks v5.1.0 — Release Notes

**Status:** Published  
**Release date:** 2026-12-26  
**GitHub Release:** [QuickLinks v5.1.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v5.1.0)  
**Release tag:** `v5.1.0`  
**Tag target:** `85ed8796b24a16600b5507218d986e266c4060d3`

QuickLinks 5.1.0 consolidates the staged dashboard architecture refactor, configurable dashboard backgrounds, and a compact status footer. The release preserves the Manifest V3, plain HTML/CSS/classic-JavaScript runtime model and does not add runtime npm dependencies or a build step.

## Highlights

### Dashboard application architecture
- Introduce an encapsulated application state and an explicit application lifecycle.
- Establish `DashboardController` as the runtime composition root for dashboard startup, rendering, feature coordination, and teardown.
- Move shortcut rendering, link-form workflows, group management, shortcut context-menu behavior, settings, backup operations, and widget lifecycle coordination into dedicated modules/controllers.
- Reduce `newtab.js` to a minimal bootstrap while retaining the existing classic-script loading model and explicit script dependency order.
- Add lifecycle cleanup for owned event handlers and feedback timers, and strengthen browser/architecture tests around public UI behavior and composition boundaries.

### Dashboard background controls
- Add default, solid-color, and local-image dashboard background modes, independently configurable from Light/Dark/System theme selection.
- Provide curated solid-color presets and seven image-fit modes: Cover, Contain, Stretch, Original size, Fit width, Fit height, and Tile.
- Add an option to show or hide the selected dashboard background behind the Links panel.
- Validate supported PNG, JPEG, and WebP images, enforce a 5 MiB input limit, and store image bytes locally in IndexedDB.
- Extend JSON backup format v3 to include optional background image data while retaining import compatibility for backup formats v1 and v2.

### Links-panel status footer
- Place the compact status footer inside the Links panel, immediately after the shortcut grid.
- Show the currently visible shortcut count, an informational Chrome Sync message, and the installed extension version read from the Manifest at runtime.
- Keep the footer in normal document flow (not fixed or sticky), with an opaque theme-aware surface and responsive wrapping.
- Keep the footer visually independent from custom solid-color and image backgrounds.

## Compatibility and operational notes
- Runtime: Google Chrome with Manifest V3 support.
- Source: HTML, CSS, and classic JavaScript; no build step or runtime npm dependencies.
- Storage: shortcut and supported settings metadata continue to use Chrome Sync; icon and custom background image blobs remain profile-local IndexedDB data.
- Backup: v3 is the current export format; v1 and v2 imports remain supported. Restore replaces the current dashboard dataset; it is not a merge.
- Permissions: the existing broad HTTP/HTTPS host permissions remain necessary for automatic website metadata retrieval. Review the Security and Privacy guide before installation.
- Chrome Sync remains asynchronous and does not provide application-level distributed transactions or conflict-free concurrent editing across profiles.

## Verification and release gate
- The release-integrity suite checks Manifest, package, and lockfile version alignment.
- Unit, Chromium browser, and release-integrity CI results are associated with the exact source commit referenced by tag `v5.1.0`.
- The status-footer PR did not claim manual browser verification. Cross-profile Sync, real-device behavior, manual accessibility review, and security testing remain separate verification activities.
- Publication verified: tag `v5.1.0` points to commit `85ed8796b24a16600b5507218d986e266c4060d3`, and the corresponding stable GitHub Release was published on 2026-12-26.

## Related documentation
- [Feature guide](FEATURES.md)
- [Architecture](ARCHITECTURE.md)
- [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md)
- [Security and privacy](SECURITY_AND_PRIVACY.md)
- [Testing and verification](TESTING.md)
- [Release process](RELEASING.md)
- [Status footer implementation note](STATUS_FOOTER_5.1.0.md)
