# QuickLinks

QuickLinks is a Manifest V3 Chrome extension that replaces the New Tab page with a Persian (RTL) dashboard for website shortcuts, groups, appearance settings, a clock, a Jalali calendar, and an optional weather widget.

**Current source version:** `v5.0.7`  
**Latest published release:** [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2)  
**Release date:** 2026-12-24  
**License:** GPL-3.0-only  
**Runtime:** plain HTML, CSS, and JavaScript; no build step or runtime npm dependencies.

> QuickLinks v4.2.2 is published. The release includes the independent Google Search widget, the dashboard layout redesign, and the Persian Google Search heading. The release record is in [v4.2.2 release notes](docs/RELEASE_NOTES_4.2.2.md). The previous v4.0.0 release record remains immutable. Publication and green CI do not close the open engineering risks in the [production hardening audit](docs/PRODUCTION_HARDENING_AUDIT.md).

## What QuickLinks does

- Search Google from a dedicated, independently enabled widget; results open in the current tab. The Google mark appears beside the Persian «جستجوی گوگل» heading, and the widget shares the main column width with the Links panel.
- Display the clock, Jalali calendar, and weather widgets in a separate side rail beside the Google Search and Links panels.
- Manage website shortcuts: create, edit, delete, search, and reorder them.
- Right-click a shortcut to open it in the current or a new tab, edit it, copy its address, or delete it.
- Organize shortcuts into groups. The built-in **General** group is protected; up to seven custom groups are supported.
- Retrieve website titles and favicons when a URL is entered. Manual title entry and a bundled icon fallback remain available.
- Use light, dark, or system theme modes, choose an accent color, and set a solid-color or local image dashboard background, with ready-made solid colors matched to the active light or dark theme. Optionally paint the selected dashboard background on the Links panel.
- Display a local clock, Jalali calendar, and optional weather forecast.
- Export and restore dashboard data through JSON backups.
- Synchronize supported dashboard metadata through Chrome Sync.

See [Feature guide](docs/FEATURES.md) for user-facing behavior and limitations.

## Install

1. Download the source archive or clone this repository.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the directory containing `manifest.json`.
5. Open a new tab.

After editing source files, reload the extension from `chrome://extensions` and open a new tab.

### Stable extension identity

The public key in `manifest.json` pins the unpacked extension ID. The expected ID and migration procedure are documented in [Extension identity](docs/EXTENSION_ID.md). The matching private signing key is not stored in this repository. Never commit or share it.

## Data and privacy at a glance

- Shortcut records, groups, and supported settings use `chrome.storage.sync`, subject to Chrome's storage quotas and synchronization behavior.
- Icon and custom background image blobs are stored in IndexedDB on each profile. They are not synchronized as image data; JSON backups include them.
- Weather preferences are synchronized; forecast cache is local.
- QuickLinks does not request browser geolocation.
- Automatic website metadata retrieval requires broad HTTP and HTTPS host permissions declared in `manifest.json`. This is a material permission: read [Security and privacy](docs/SECURITY_AND_PRIVACY.md) before installation if you do not accept that access.
- JSON restore replaces the current dashboard dataset; it is not a merge operation.

The complete storage map and known synchronization boundaries are in [Data, storage, and recovery](docs/DATA_STORAGE_AND_RECOVERY.md).

## Project requirements

- Google Chrome with Manifest V3 support.
- Node.js 22 or newer for automated tests.
- `npm ci` installs development-only test dependencies. It is not required to run the extension.

## Development

```bash
npm ci
npm test
npm run test:browser
npm run test:release
```

Run `npm run test:all` to execute all three suites in sequence. Browser tests use Playwright and Chromium. A proposed release must pass this complete command on the exact commit proposed for tagging.

See:
- [Architecture](docs/ARCHITECTURE.md) — runtime components, script loading, and code map.
- [Testing and verification](docs/TESTING.md) — test inventory, commands, and verification boundaries.
- [Release process](docs/RELEASING.md) — version, tag, documentation, and release checks.
- [Contributing](CONTRIBUTING.md) — scope, review, and change requirements.

## Repository map

| Path | Responsibility |
| --- | --- |
| `manifest.json` | Manifest V3 metadata, permissions, New Tab override, extension key |
| `newtab.html`, `newtab.css`, `newtab.js` | Dashboard markup, presentation, and minimal application bootstrap |
| `js/app/controllers/dashboard-controller.js` | Runtime composition, dashboard rendering, startup, and teardown |
| `js/google-search-widget.js` | Google query construction and same-tab search submission |
| `js/storage.js` | Chrome Storage and IndexedDB persistence |
| `js/data-transaction.js` | Shared transactional update boundary |
| `js/backup-manager.js` | JSON export, validation, and restore orchestration |
| `js/site-title.js`, `js/icon-manager.js` | Website metadata and icon handling |
| `js/*-manager.js` | Link, group, settings, and drag/drop helpers |
| `js/calendar/` | Jalali date, clock, calendar data, and calendar widget |
| `js/weather/` | Weather API, local cache, and widget |
| `tests/` | Unit, browser, architecture, reliability, and release-integrity tests |
| `docs/` | Current technical documentation and explicitly historical records |

## Documentation policy

The [documentation index](docs/README.md) is the authoritative map. Current behavior belongs in the relevant topic guide; version history belongs in `CHANGELOG.md` and release notes; dated audits remain historical evidence. When implementation changes, update the affected guide and its code-to-documentation mapping in the same pull request.

## License

QuickLinks is distributed under [GNU General Public License v3.0](LICENSE). Calendar data attribution and its separate data license are recorded in `data/calendar/ATTRIBUTION.md` and `data/calendar/LICENSE-MIT.txt`.
