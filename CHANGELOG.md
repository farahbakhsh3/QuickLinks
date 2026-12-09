# Changelog

All notable changes to QuickLinks are documented in this file.

## [Unreleased]

### Fixed
- Prevent stale asynchronous link renders from overwriting newer search or filter results.
- Make Chrome Sync updates generation-based: new chunks are written before switching the active metadata pointer, and obsolete records are cleaned up afterward.
- Validate imported backups, including format version, size, group references, duplicate IDs, URL schemes, field lengths, ordering values, and theme.
- Add regression tests for interrupted storage writes, missing chunks, invalid backup data, and stale render results.


This project follows a simple versioning convention. Dates use ISO 8601 format.

## [1.0.0] - 2026-12-09

### Added
- Initial Chrome Manifest V3 extension.
- Custom New Tab dashboard with Persian RTL interface.
- Add, edit, and delete website shortcuts.
- Automatic website favicon and custom image selection.
- Group creation, filtering, and deletion.
- Shortcut search.
- Drag-and-drop shortcut ordering.
- Dark and light themes.
- JSON backup and restore.
- Chrome Sync storage for shortcut metadata, groups, and settings.
- Local storage for uploaded custom icons.
- Initial automated unit tests and GitHub Actions workflow.
- Project documentation and GNU GPL v3 license.

### Known limitations
- Custom icon images are not synchronized and are not included in JSON backup files.
- Manual browser and cross-device synchronization tests are still required.


### Reliability improvements

- Route link, group, theme, import, and drag-and-drop changes through serialized transactional commits.
- Keep the last committed in-memory state when Chrome Sync writes fail.
- Roll back local custom-icon changes when the corresponding Sync save fails.
- Add regression tests for failed saves, icon rollback, and concurrent state updates.


### Added

- Place the website URL field before the shortcut title field.
- Fetch a website's page title with optional, per-origin permission; the retrieved title remains editable.
- Automatically refresh the title on URL-field blur when permission for that site was already granted.
- Add extraction fallbacks for Open Graph, Twitter, and HTML document titles.
