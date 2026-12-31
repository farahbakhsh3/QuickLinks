# QuickLinks

**A lightweight, Persian-first New Tab dashboard for Google Chrome.**

QuickLinks replaces Chrome's default New Tab page with a customizable, right-to-left workspace for website shortcuts, groups, search, date and time utilities, and optional weather. It is built with the Chrome Extensions Manifest V3 platform and plain HTML, CSS, and classic JavaScript.

[![CI](https://github.com/farahbakhsh3/QuickLinks/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/farahbakhsh3/QuickLinks/actions/workflows/tests.yml)
[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-blue.svg)](LICENSE)

> **Latest stable release:** [QuickLinks v5.1.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v5.1.0)  
> **Release status:** Officially published stable release: v5.1.0; current v5.4.0 candidate publication is pending.  
> **Current source candidate:** [v5.4.0 release-candidate notes](docs/RELEASE_NOTES_5.4.0.md). Intended tag: `v5.4.0`; tag and GitHub Release publication are pending.

| Project property | Value |
| --- | --- |
| Source baseline | QuickLinks 5.4.0 (release candidate; publication pending) |
| Extension platform | Chrome Extensions, Manifest V3 |
| Interface | Persian-first, RTL, responsive |
| Runtime | HTML, CSS, classic JavaScript |
| Build step | Not required |
| Runtime npm dependencies | None |
| Development/test tooling | Node.js 22+, npm, Playwright, Chromium |
| License | GNU GPL v3.0 only |

---

## Contents

- [Product overview](#product-overview)
- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Data, synchronization, and privacy](#data-synchronization-and-privacy)
- [Development](#development)
- [Repository structure](#repository-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Product overview

QuickLinks is designed to make the browser's New Tab page a practical personal launchpad rather than a static collection of bookmarks. The interface combines shortcut management with lightweight utilities while keeping the application self-contained in the browser.

The project deliberately avoids a frontend framework, bundler, application server, and runtime package installation. Its modular application code is loaded as ordered classic scripts, with explicit ownership of state, rendering, feature workflows, and lifecycle cleanup.

## Features

### Shortcuts and groups

- Create, edit, search, reorder, and delete website shortcuts.
- Organize shortcuts in the built-in **General** group and up to seven custom groups.
- Retrieve website titles and favicons asynchronously, with manual-title and default-icon fallbacks.
- Open shortcuts in the current tab or a new tab.
- Use the shortcut context menu for editing, copying an address, and deletion.
- Navigate the context menu with the keyboard and retain appropriate focus behavior.
- Undo supported shortcut and group deletions through temporary feedback notifications.

### Search and dashboard utilities

- Use a dedicated Google Search widget, independent of the local shortcut filter.
- View a local clock and a Jalali calendar.
- Enable the optional weather widget and configure its city and display units.
- Use a responsive dashboard layout that adapts to narrower viewports.

### Appearance and personalization

- Use a shared visual system for consistent spacing, component radii, elevation, focus states, and motion.
- Use compact shortcut cards with consistent icon frames, readable titles, and clear group labels.
- Select Light, Dark, or System appearance.
- Choose an accent preset.

### Background personalization

- Configure the dashboard background from its dedicated **پس‌زمینه** settings category, separate from theme and accent controls.
- Use the default background, a solid color, a local image, or a built-in preset.
- Browse all 74 bundled backgrounds (62 JPG photographs and 12 SVG illustrations) across Nature, Abstract, Architecture, and Minimal categories.
- Select from theme-aware solid-color presets.
- Configure image fitting: Cover, Contain, Stretch, Original size, Fit width, Fit height, or Tile.
- Independently control whether the selected dashboard background is visible behind the Links panel.

### Status and recovery

- See the visible shortcut count, Chrome Sync information, and installed extension version in the Links-panel status footer.
- Export and restore JSON backups.
- Export using backup format v3, including optional custom dashboard background image data.
- Import legacy v1 and v2 backups.

For exact interaction rules and limitations, see the [Feature guide](docs/FEATURES.md).

## Architecture

QuickLinks is a client-side extension with no application backend.

The runtime is organized around three cooperating areas:

1. **Domain and infrastructure services** — storage, transactions, links, groups, settings, icons, backgrounds, backup, calendar, weather, and search.
2. **Application composition** — encapsulated application state, lifecycle management, feature controllers, and shortcut rendering.
3. **Browser presentation** — the New Tab document, styles, dialogs, and Chrome extension APIs.

The application bootstrap is intentionally small. `DashboardController` acts as the composition root and coordinates feature controllers, shared state, rendering, initialization, and teardown. Feature-specific responsibilities are isolated in dedicated controllers and views.

The project uses classic scripts rather than ES modules. Script order in `newtab.html` is therefore a runtime contract and is covered by architecture tests. See [Architecture](docs/ARCHITECTURE.md) for module ownership, startup order, and design constraints.

## Installation

QuickLinks is currently installed from source as an unpacked Chrome extension.

1. Download or clone this repository.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the project directory containing `manifest.json`.
6. Open a new tab to load the dashboard.

After changing source files, return to `chrome://extensions` and reload the extension.

### Extension identity

The public key in `manifest.json` stabilizes the extension ID for unpacked development installations. The corresponding private signing key is not part of this repository and must never be committed, uploaded, or shared. See [Extension identity](docs/EXTENSION_ID.md) before changing the manifest key or migrating an existing installation.

## Data, synchronization, and privacy

QuickLinks stores data in browser-managed storage. The distinction between synchronized metadata and profile-local binary assets is important:

| Data | Storage | Cross-profile behavior |
| --- | --- | --- |
| Shortcuts, groups, and supported settings | `chrome.storage.sync` | Synchronizes subject to Chrome quotas and asynchronous propagation |
| Icon image blobs | IndexedDB | Remain local to the browser profile |
| Custom dashboard background image bytes | IndexedDB | Remain local to the browser profile |
| Local caches and retry state | `chrome.storage.local` | Remain local to the browser profile |
| Bundled calendar dataset | Extension package | Ships with the installed extension |

**Synchronization is not conflict-free replication.** Chrome Sync is asynchronous and does not provide application-level distributed transactions or compare-and-swap across independent devices. Concurrent edits from multiple profiles may conflict; a successful local write does not prove that every other profile has received the change.

Other important boundaries:

- QuickLinks does not request browser geolocation.
- Weather, geocoding, website-title retrieval, favicon discovery, and calendar refresh may contact external services.
- Broad HTTP/HTTPS host permissions are used for automatic website metadata retrieval. This is a deliberate capability trade-off, not a least-privilege permission model.
- Custom icon and background image bytes are not synchronized as binary data through Chrome Sync.
- Importing a JSON backup **replaces** the current dashboard dataset; it does not merge records.

Read [Security and privacy](docs/SECURITY_AND_PRIVACY.md) and [Data, storage, and recovery](docs/DATA_STORAGE_AND_RECOVERY.md) before evaluating the extension's permissions or relying on cross-device behavior.

## Development

### Requirements

- Node.js 22 or later
- npm
- A supported desktop environment for Playwright/Chromium browser tests

The extension itself does not require npm packages to run. npm is used to install development-only test dependencies.

### Setup

```bash
npm ci
```

### Test commands

| Command | Scope |
| --- | --- |
| `npm test` | Unit, architecture, domain, settings, and reliability tests |
| `npm run test:browser` | Playwright/Chromium browser and extension integration tests |
| `npm run test:release` | Release metadata and repository-integrity checks |
| `npm run test:all` | Runs unit, browser, and release-integrity suites in sequence |
| `npm run test:accessibility` | Focused automated accessibility audit |
| `npm run test:performance` | Focused browser performance measurements |

Run the standard automated suite with:

```bash
npm run test:all
```

A green automated suite is evidence only for the assertions and environment actually exercised. It does not, by itself, establish cross-profile Sync correctness, full assistive-technology usability, real-device performance, penetration-test completion, or security certification. See [Testing and verification](docs/TESTING.md).

## Repository structure

| Path | Responsibility |
| --- | --- |
| `manifest.json` | Manifest V3 metadata, permissions, New Tab override, stable public key |
| `newtab.html`, `newtab.css` | Dashboard document, styles, dialogs, and ordered script loading |
| `newtab.js` | Minimal application bootstrap |
| `js/app/application.js` | DOM-ready startup, error boundary, and application shutdown |
| `js/app/application-state.js` | Encapsulated dashboard state |
| `js/app/controllers/dashboard-controller.js` | Runtime composition root and dashboard coordination |
| `js/app/controllers/` | Link, group, context-menu, settings, backup, and widget controllers |
| `js/app/views/links-view.js` | Shortcut rendering and icon hydration |
| `js/storage.js`, `js/data-transaction.js` | Persistence and mutation coordination |
| `js/backup-manager.js` | Backup schema validation, export, and restore |
| `js/background-manager.js` | Background image validation and local persistence |
| `js/calendar/`, `js/weather/` | Calendar and weather domains |
| `tests/` | Unit, browser, architecture, reliability, accessibility, performance, and release tests |
| `docs/` | Current technical guides and historical engineering records |

## Documentation

The [documentation index](docs/README.md) is the authoritative entry point for project documentation.

| Document | Purpose |
| --- | --- |
| [Feature guide](docs/FEATURES.md) | User-visible behavior, workflows, and limitations |
| [Architecture](docs/ARCHITECTURE.md) | Runtime composition, module ownership, script order, and lifecycle |
| [Data, storage, and recovery](docs/DATA_STORAGE_AND_RECOVERY.md) | Persistence, Sync semantics, backup formats, and recovery |
| [Security and privacy](docs/SECURITY_AND_PRIVACY.md) | Permissions, network flows, trust boundaries, and known limitations |
| [Testing and verification](docs/TESTING.md) | Test inventory, commands, CI contract, and verification boundaries |
| [Release process](docs/RELEASING.md) | Versioning, release gates, tagging, and publication |
| [v5.3.10 candidate notes](docs/RELEASE_NOTES_5.3.10.md) | Current candidate scope, version alignment, CI evidence, and intended tag `v5.3.10` |
| [v5.3.8 candidate notes](docs/RELEASE_NOTES_5.3.8.md) | Superseded candidate history; not a published release |
| [v5.3.0 candidate notes](docs/RELEASE_NOTES_5.3.0.md) | Superseded candidate history; not a published release |
| [Changelog](CHANGELOG.md) | Versioned user-facing and engineering changes |
| [Documentation alignment audit](docs/DOCUMENTATION_ALIGNMENT_AUDIT_2026-12-31.md) | Source baseline, CI evidence, documentation corrections, and remaining release checks |
| [v5.1.0 release notes](docs/RELEASE_NOTES_5.1.0.md) | Scope and operational notes for the published 5.1.0 release |
| [Contributing](CONTRIBUTING.md) | Development and contribution workflow |

Current implementation guides describe the current source tree. Versioned release notes, dated audits, and execution logs are historical records and should not be silently rewritten to describe later code.

## Contributing

Contributions should preserve the project's core constraints unless a change explicitly revises them:

- Keep runtime dependencies and build tooling out of the extension unless justified by an approved design change.
- Preserve the Manifest V3 security model and review permission changes as security-sensitive.
- Treat classic-script order as an architectural dependency.
- Preserve storage and backup compatibility; include migration and regression tests when schemas change.
- Update the canonical documentation in the same change as behavior, architecture, storage, permission, or test-contract changes.
- Run the relevant test suites and report manual checks accurately; do not describe unrun checks as passed.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [Release process](docs/RELEASING.md).

## License

QuickLinks is distributed under the **GNU General Public License v3.0 only**. See [LICENSE](LICENSE). Calendar data attribution and its separate data license are documented in `data/calendar/ATTRIBUTION.md` and `data/calendar/LICENSE-MIT.txt`.
