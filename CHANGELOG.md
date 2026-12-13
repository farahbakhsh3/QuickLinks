# Changelog

All notable changes to QuickLinks are documented in this file.

This project follows a simple versioning convention. Dates use ISO 8601 format.

## [Unreleased]

_No changes yet._

## [1.7.1] - 2026-12-13

### Added
- Disable **Save link** while the website title and favicon are being retrieved.
- Show a hover explanation while saving is temporarily unavailable.

### Fixed
- Re-enable saving after both metadata requests finish, whether they succeed or fail.
- Prevent stale metadata requests from changing the save-button state after the URL or dialog changes.
- Keep the title empty and use the bundled default icon when metadata retrieval fails; do not repeat the failed icon request during save.

### Changed
- Show a loading indicator while the new-link form retrieves website title and favicon metadata.
- Upgrade extension and package versions to 1.7.1.

## [1.7.0] - 2026-12-12

### Added
- Add an inline three-dot menu to each custom group for rename and delete actions.
- Add a plus button after the group filters to create a group, with a maximum of seven custom groups.
- Enforce the group limit and validate empty or duplicate names in GroupManager.

### Changed
- Remove the separate Manage Groups button and its management dialog; group operations are now available beside each group filter.
- Upgrade extension and package versions to 1.7.0.

## [1.6.0] - 2026-12-12

### Added
- Pin a stable Chrome Extension ID using a generated RSA public key in `manifest.json`, so unpacked installations on different devices share the same extension identity.
- Document secure private-key handling and cross-device installation/migration steps.

### Changed
- Upgrade extension and package versions to 1.6.0.
- Ignore local PEM private-key files so signing credentials are not accidentally committed.

### Security
- Keep the matching private key outside the public repository. The public manifest key is safe to publish; the private key must be retained securely for future CRX signing.

## [1.5.1] - 2026-12-12

### Changed
- Move the clock and Jalali calendar into separate compact widget cards in a left-hand rail.
- Group search, group filters, and shortcut cards inside one central links panel.
- Add reusable shared styling for dashboard widget cards.
- Upgrade extension and package versions to 1.5.1.

## [1.5.0] - 2026-12-12

### Added
- Add a combined local clock and Jalali monthly calendar with Persian numerals, Saturday-first layout, month navigation, day selection, official holidays, and event details.
- Bundle the 1405 calendar dataset for offline use and refresh annual holiday/event data from FarsiUI when available.
- Cache validated annual calendar data locally and preserve valid bundled data when remote refresh is unavailable.

### Changed
- Show only Jalali dates and Persian calendar numerals; remove Gregorian and Hijri date labels from the widget.
- Place the compact clock and calendar in a right-hand column beside the shortcut cards.
- Stop requesting Hijri calendar data that is no longer displayed.
- Upgrade extension and package versions to 1.5.0.

### Data attribution
- Calendar data for 1405 is adapted from FarsiUI; see data/calendar/ATTRIBUTION.md and LICENSE-MIT.txt.


## [1.4.0] - 2026-12-12

### Added
- Synchronize automatic-icon type and discovered favicon source URLs as part of each shortcut record in Chrome Sync.
- Acquire missing automatic icons lazily on each device, store downloaded images in that device's IndexedDB, and update synchronized source metadata when a source is discovered.
- Persist per-link failed-fetch timestamps locally and retry after six hours instead of repeating network requests on every New Tab opening.
- Keep shortcut rendering local-first: cached icons are displayed immediately and network acquisition runs only for missing automatic icons.

### Changed
- Stop fetching missing icons when opening the edit dialog; the dialog now uses the local cache and the bundled default icon.
- Keep custom icon image files local to each device and preserve them through JSON backup/restore.
- Upgrade the extension and package versions to 1.4.0.

### Compatibility
- Existing 1.3.x shortcut records without icon metadata remain valid and are treated as automatic icons when no local image exists.
- Backup format versions 1 and 2 remain unchanged.

## [1.3.1] - 2026-12-11

### Fixed
- Show the bundled default icon immediately when opening the add-link form, without requiring network access.
- Add an HTTPS prefix to entered website addresses that do not already begin with HTTP or HTTPS, without duplicating an existing prefix.
- Fetch and preview a valid website favicon asynchronously; keep the local default icon on failure and ignore stale results when the URL changes.
- Add regression tests for URL normalization and asynchronous icon-preview safeguards.

### Changed
- Upgrade the extension and package versions to 1.3.1.

## [1.3.0] - 2026-12-11

### Added
- Replace the top-bar Add link button with a dedicated dashed **＋ Add new link** tile at the end of the visible shortcut grid.
- Preselect the currently active group when adding a link from a specific group filter.
- Leave the group field unselected under **All groups** and require an explicit group choice before saving.

### Changed
- Keep the add-link tile available when the current group or search filter has no matching shortcuts.
- Update the add/edit form and usage documentation for explicit group selection.

## [1.2.1] - 2026-12-10

### Fixed
- Make source-level regression tests resilient to Prettier whitespace and line-wrapping changes without weakening the behavior checks.

## [1.2.0] - 2026-12-10

### Added
- Store automatic website favicon images as Blob records in IndexedDB when a shortcut is created, its URL changes, or an uncached shortcut is opened for editing.
- Reuse cached icon images in shortcut cards and edit previews without repeated remote requests.
- Preserve the distinction between automatic, custom, and default icons; automatic retrieval does not overwrite custom icons.
- Include cached automatic and custom icon images in version 2 JSON backups; continue to import version 1 backups.

### Changed
- Move icon retrieval out of New Tab rendering. Existing shortcuts without a cached image acquire and cache one when opened for editing.
- Upgrade the extension and package versions to 1.2.0.

## [1.0.3] - Unreleased

### Fixed
- Discover website-declared favicon URLs from HTML `link rel=icon` and Apple touch icon tags, including relative paths and base URLs.
- Prefer the site's declared icon over guessed `/favicon.ico` and external favicon services.
- Use Google's `alt=404` option to avoid silently accepting its generic missing-icon globe where supported.

## [1.0.2] - Unreleased

### Fixed
- Add a favicon fallback chain: saved custom icon, the website's `/favicon.ico`, Google favicon service, then the bundled QuickLinks default icon.
- Recover gracefully when a favicon provider or website blocks or fails to return an image.

## [1.0.1] - Unreleased

### Changed
- Replace the group-selection dropdown with group filter buttons.
- Add an **All groups** filter button before individual groups.
- Move **Manage groups** beside **Add link** in the top action bar.
- Update the README usage instructions and permission description to match automatic title retrieval.
- Improve automatic title fetching with separate 12-second connection and 8-second response-body timeouts.
- Extract a title as soon as it appears in the streamed HTML instead of waiting for the end of the document head.

## [1.0.0] - 2026-12-09

First release.

### Added
- Initial Chrome Manifest V3 extension with a Persian right-to-left New Tab dashboard.
- Add, edit, and delete website shortcuts.
- Automatic website favicon retrieval and custom icon uploads.
- Automatic website-title retrieval using Open Graph, Twitter, or HTML document title metadata; retrieved titles remain editable.
- Automatic title retrieval on URL-field blur, with editable/manual title entry as a fallback; broad HTTP/HTTPS host access is declared at installation to avoid per-site prompts.
- Groups, filtering, shortcut search, and drag-and-drop ordering.
- Dark and light themes.
- JSON backup and restore.
- Chrome Sync for shortcut metadata, groups, and settings; local storage for uploaded custom icons.
- GitHub Actions workflow and automated unit tests.

### Reliability and security
- Prevent stale asynchronous link renders from overwriting newer search or filter results.
- Make Chrome Sync updates generation-based: write new chunks before switching the active metadata pointer, then clean up obsolete records.
- Validate imported backups, including format version, size, group references, duplicate IDs, URL schemes, field lengths, ordering values, and theme.
- Route link, group, theme, import, and drag-and-drop changes through serialized transactional commits.
- Preserve the last committed in-memory state when Chrome Sync writes fail.
- Roll back local custom-icon changes when the corresponding Sync save fails.
- Fetch website HTML without cookies or credentials and extract titles locally in the extension; request host access once through the extension's installation permissions rather than prompting per site.
- Add regression tests for interrupted storage writes, invalid backup data, stale render results, failed saves, icon rollback, concurrent updates, and title extraction.

### Known limitations
- Custom icon images are stored locally; they are not synchronized and are not included in JSON backup files.
- Automatic favicon retrieval depends on the external Google favicon service and network availability.
- Automatic title retrieval may fail for blocked sites, inaccessible redirects, or pages whose title is generated only by JavaScript. Users can enter or edit titles manually.
- Chrome storage quotas and write-rate limits apply.
- Manual browser and cross-device Chrome Sync testing is still required.
