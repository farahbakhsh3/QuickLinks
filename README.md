# QuickLinks

QuickLinks is a Manifest V3 Chrome extension that replaces the New Tab page with a Persian (RTL) dashboard for website shortcuts, groups, appearance controls, Google Search, a local clock, a Jalali calendar, and optional weather.

> **Current source version:** `v5.1.0`  
> **Latest published release:** [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2)  
> **Release status:** v5.1.0 release candidate; final publication is pending the tagged `main` commit and release verification.

- **License:** GPL-3.0-only
- **Runtime:** HTML, CSS, classic JavaScript; no build step or runtime npm dependencies
- **Browser:** Google Chrome with Manifest V3 support
- **Test toolchain:** Node.js 22+, npm, Playwright/Chromium

## Capabilities

- Create, edit, search, reorder, and delete website shortcuts.
- Organize shortcuts into General and up to seven custom groups.
- Retrieve website titles and favicons asynchronously, with manual-title and default-icon fallbacks.
- Use the shortcut context menu for current-tab/new-tab navigation, edit, copy URL, and delete.
- Search Google from a separate widget; keep the Links-panel filter local and independent.
- Choose Light, Dark, or System theme, accent presets, and dashboard background modes.
- Use default, solid-color, or local-image backgrounds, seven image-fit modes, and optional background painting behind the Links panel.
- View a local clock, Jalali calendar, and optional weather widget.
- Export and restore JSON backups (legacy v1/v2 and current v3 formats).
- Synchronize supported dashboard metadata through Chrome Sync.

See [Feature guide](docs/FEATURES.md) for user-facing behavior and limitations.

## Install from source

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the directory containing `manifest.json`.
4. Open a new tab.

After editing source files, reload the extension in `chrome://extensions`.

### Stable extension identity

The public key in `manifest.json` pins the unpacked extension ID. See [Extension identity](docs/EXTENSION_ID.md). The matching private signing key is not stored here and must never be committed or shared.

## Data and privacy at a glance

- Shortcut data, groups, and supported settings use `chrome.storage.sync`, subject to Chrome quotas and asynchronous propagation.
- Icon blobs and custom background image bytes are profile-local IndexedDB data; they are not synchronized as image bytes.
- Weather preferences are synchronized; cache data is local.
- QuickLinks does not request browser geolocation.
- Broad HTTP/HTTPS host permissions support automatic metadata retrieval. Review [Security and privacy](docs/SECURITY_AND_PRIVACY.md).
- JSON restore replaces the current dashboard dataset; it is not a merge.
- Chrome Sync is not a distributed transaction system; concurrent edits across profiles can conflict.

See [Data, storage, and recovery](docs/DATA_STORAGE_AND_RECOVERY.md) for the full persistence model.

## Development and verification

The extension itself does not need npm packages. npm installs development-only test tooling.

```bash
npm ci
npm test
npm run test:browser
npm run test:release
npm run test:all
```

Optional focused suites: `npm run test:accessibility` and `npm run test:performance`. `npm run test:all` runs unit, browser, and release-integrity suites in sequence. Automated tests do not replace manual accessibility, cross-profile Sync, security, or real-device verification; see [Testing](docs/TESTING.md).

## Repository map

| Path | Responsibility |
| --- | --- |
| `manifest.json` | Manifest V3 metadata, permissions, New Tab override, stable public key |
| `newtab.html`, `newtab.css` | Dashboard markup, dialogs, styles, classic-script order |
| `newtab.js` | Minimal application bootstrap |
| `js/app/application-state.js` | Encapsulated dashboard state |
| `js/app/application.js` | DOM-ready startup, error boundary, shutdown |
| `js/app/controllers/dashboard-controller.js` | Runtime composition root and dashboard coordination |
| `js/app/controllers/` | Link, group, context-menu, settings, backup, widget controllers |
| `js/app/views/links-view.js` | Shortcut rendering and icon hydration |
| `js/storage.js`, `js/data-transaction.js` | Persistence and shared update coordination |
| `js/backup-manager.js` | JSON backup validation, export, and restore |
| `js/calendar/`, `js/weather/` | Calendar and weather domains |
| `tests/` | Unit, browser, architecture, reliability, accessibility, performance, release checks |
| `docs/` | Current technical guides and historical records |

## Documentation policy

Start at the [documentation index](docs/README.md). Current implementation guidance is separate from immutable historical release notes and dated audits. Every code change affecting behavior, architecture, data, permissions, tests, or release metadata must update its canonical guide in the same change.

## License

GNU GPL v3.0. Calendar data attribution and its separate data license are recorded in `data/calendar/ATTRIBUTION.md` and `data/calendar/LICENSE-MIT.txt`.
