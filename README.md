# QuickLinks

**QuickLinks** is a lightweight Chrome extension that replaces the default New Tab page with a customizable, Persian (RTL) dashboard for website shortcuts, groups, search, themes, a live clock, a Jalali calendar, and a compact weather widget.

The extension uses **Manifest V3**, plain JavaScript, CSS, HTML, Chrome Storage, and IndexedDB. It has no framework, bundler, build step, or runtime dependency installation requirement. Automatic favicon acquisition is queued with a maximum of three concurrent jobs; cached icon lookups are resolved concurrently.

> **Release candidate: 3.9.0 — not yet published**
>
> The extension manifest, package metadata, and lockfile are aligned to 3.9.0. This release removes the introductory welcome hero and opens Global Settings directly on **Appearance**. It also includes independent five-second Undo toasts for shortcut and custom-group deletion. The latest published release remains 2.2.0. Publication remains gated on the manual cross-profile Sync, network-recovery, accessibility, performance, and repository-governance checks in the [release audit](docs/GITHUB_REPOSITORY_AUDIT_2026-12-17.md).

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation-unpacked-extension)
- [Stable extension identity](#stable-extension-identity)
- [Usage](#usage)
- [Website title and favicon retrieval](#website-title-and-favicon-retrieval)
- [Groups and shortcut organization](#groups-and-shortcut-organization)
- [Dashboard clock and Jalali calendar](#dashboard-clock-and-jalali-calendar)
- [Weather widget](#weather-widget)
- [Storage, synchronization, and backups](#storage-synchronization-and-backups)
- [Permissions and privacy](#permissions-and-privacy)
- [Project structure](#project-structure)
- [Architecture review](#architecture-review)
- [Development and tests](#development-and-tests)
- [Known limitations](#known-limitations)
- [Version history](#version-history)
- [Release notes 3.9.0](docs/RELEASE_NOTES_3.9.0.md)
- [License](#license)

## Features

### Shortcut management

- Add, edit, and delete website shortcuts.
- Display shortcuts as cards in the New Tab dashboard.
- Open a shortcut in the **current tab**.
- Reorder shortcuts with drag and drop.
- Search shortcut information from the dashboard.
- Add a shortcut from the dedicated dashed **＋ Add new link** tile at the end of the shortcut grid.
- Keep the add-link tile visible even when the current group or search filter has no matching shortcuts.

### Website titles

- Retrieve website title metadata automatically when the URL field loses focus.
- Check Open Graph, Twitter, and HTML document title metadata.
- Extract a title while the HTML response is streaming; stop reading once a usable title is found.
- Keep the retrieved title editable.
- Allow manual title entry when automatic retrieval fails.
- Use separate timeout windows: up to 12 seconds to establish the connection and up to 8 seconds to read the response body.

### Favicons and custom icons

- Discover website-declared favicon and Apple touch icon URLs from page HTML.
- Resolve relative icon paths and HTML `base` URLs against the final page URL.
- Use a layered fallback strategy: declared website icon, guessed `/favicon.ico`, Google favicon service, and finally the bundled QuickLinks default icon.
- Show the bundled default icon immediately in the add-link form, before any network request completes.
- Fetch the favicon asynchronously for the add-link preview.
- Stream favicon responses and stop reading when the 1 MiB image limit is exceeded; reject oversized Content-Length responses before reading.
- Upload a custom image for a shortcut.
- Preserve the distinction between automatic, custom, and default icons.
- Cache icon image blobs in IndexedDB so normal dashboard rendering can use local data instead of repeatedly downloading remote images.
- Synchronize automatic icon source metadata while keeping image blobs local to each Chrome profile.
- Ignore stale city-search responses when a newer query has been entered.

### Groups

- Filter shortcuts using group buttons, including **All groups**.
- Use the inline three-dot menu on a custom group to rename or delete it.
- Create a group using the **＋** control after the group filters.
- Create up to **seven custom groups**. The built-in **General** group is not included in this limit.
- Preserve shortcut assignments when a group is renamed.
- Move shortcuts in a deleted group to **General**.
- Reject empty or duplicate group names.

### Dashboard and appearance

- Start directly with dashboard content; the introductory welcome hero has been removed.
- Use the central links panel for search, group filters, and shortcut cards.
- Display the clock, calendar, and weather in separate compact widget cards in the side rail.
- Switch between light, dark, and system-synchronized themes.
- Choose from eight accent-color presets backed by semantic CSS variables.
- Open a unified Global Settings center to manage appearance and widget visibility.
- Manage clock, calendar, and weather independently with a dedicated enable/disable control and a consistent settings gear for each widget.
- Open each widget's dedicated settings inside the same Global Settings dialog; switching views does not close or replace the parent dialog.
- Open the same settings view from the gear button on the dashboard widget itself.
- Keep widget-specific changes in the shared settings draft and save them together through the Global Settings Save action.
- Preview clock and calendar changes from the active draft immediately; Cancel restores the saved widget state without persisting temporary changes.
- Use a responsive layout that rearranges dashboard widgets on narrower screens.

### Persian clock and Jalali calendar

- Display local time and Jalali dates with Persian numerals.
- Use a Saturday-first monthly calendar grid.
- Navigate between months and select individual days.
- Highlight the current day.
- Show official holidays and available event details.
- Bundle the 1405 calendar dataset for offline use.
- Refresh supported annual holiday and event data from FarsiUI when available, and cache validated data locally.
- Show future-year event markers only when upstream data is available; the extension does not fabricate future observances.
- Do not display Gregorian or Hijri date labels in the widget.

### Weather widget

- Show current temperature, apparent temperature, humidity, precipitation probability, wind speed, and a compact hourly forecast in the dashboard widget rail.
- Expand the widget to inspect a five-day forecast.
- Search for and select a city manually. QuickLinks does not request browser geolocation.
- Choose Celsius or Fahrenheit and a preferred wind-speed unit.
- Cache the latest forecast locally on each device and display cached data while refreshing or when the network is unavailable.
- Automatically start the initial forecast refresh when New Tab opens; unchanged settings application must not cancel that request.
- Synchronize the selected city and weather preferences with dashboard settings; forecast data itself remains local.
- Retrieve forecast and geocoding data from [Open-Meteo](https://open-meteo.com/), with a visible source attribution. No API key is embedded in the extension.
- Send only the city search query and selected city coordinates to Open-Meteo; do not request browser geolocation.

### Backup and restore

- Export dashboard data as JSON.
- Restore dashboard data from a JSON backup.
- Support legacy version 1 backups and version 2 backups.
- Version 2 backups include cached automatic and custom icon images.
- Validate imported data before accepting it, including format version, size, groups, unique IDs, link fields, group references, URL schemes, order values, and theme.
- Treat restore as a replacement of the current dashboard data. Export existing data before importing if it must be retained.

### Synchronization

- Synchronize shortcut metadata, theme, accent, widget preferences, groups, and automatic-icon metadata through Chrome Sync.
- Normalize legacy settings on load so existing installations retain their theme and weather preferences while receiving defaults for new controls.
- Store icon image blobs in IndexedDB locally on each device.
- Load cached icons immediately and retrieve missing automatic icons asynchronously.
- Record failed automatic-icon attempts locally and wait at least six hours before retrying.
- Keep custom icon image files local; transfer them between profiles with a JSON backup.

## Requirements

- Google Chrome with Manifest V3 support.
- Node.js 22 or newer to run the automated tests. Playwright downloads Chromium for the optional browser integration suite.
- No build tools, frameworks, bundlers, or runtime npm dependencies are required. The full browser test suite uses Playwright and axe-core as development-only dependencies.

## Installation (unpacked extension)

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the project directory containing `manifest.json`.
6. Open a new tab to use QuickLinks.

After changing source files, return to `chrome://extensions`, select the extension's **Reload** button, and open a new tab.

### Update an existing installation

If the existing extension uses the same fixed Extension ID, load the updated source and reload the extension. If the previous installation has a different Extension ID, read [Stable extension identity](#stable-extension-identity) and follow the migration instructions before replacing it.

## Stable extension identity

Starting with version 1.6.0, QuickLinks pins its Chrome Extension ID using the public key in `manifest.json`. This allows unpacked installations of the same source to use a consistent Extension ID.

**Expected Extension ID:**

```text
hlemnomoachckgioealmjnlejpinebmb
```

The matching private PEM key is **not stored in this repository**. Keep the separately supplied `quicklinks-extension-private-key.pem` in a secure backup. Never commit or publish it. The public key in `manifest.json` is safe to publish and is sufficient to preserve the ID when using **Load unpacked**. The private key is required for packaging/signing a CRX and must be retained securely for future signed releases.

### Install on another device

1. Download or clone the same QuickLinks source version.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the directory containing `manifest.json`.
4. Confirm that Chrome displays Extension ID `hlemnomoachckgioealmjnlejpinebmb`.
5. Enable Chrome Sync and extension synchronization in the signed-in Chrome profile.

### Migration from an older Extension ID

Chrome treats installations with different Extension IDs as separate extensions with separate storage namespaces. Existing Sync data does not move automatically when changing to the fixed ID.

1. Open the old QuickLinks installation.
2. Export a JSON backup from every old profile/device that contains data you need.
3. Install the fixed-ID version.
4. Import the backup you want to use.
5. If devices contain different shortcut sets, reconcile the backups before importing.

**Import replaces the current dashboard data.** It does not merge two backups automatically. Keep the original JSON files until migration is verified.

## Usage

### Feedback and confirmations

QuickLinks uses non-modal feedback for routine success, validation, and error messages. Group creation and renaming use an inline editor. Deleting a shortcut or custom group happens immediately and displays a five-second **Undo** toast. Each deletion has its own timer and Undo action, so a later deletion does not replace an earlier pending Undo. Restoring a deleted shortcut also restores its locally cached icon when one was present. Restoring a deleted group returns its affected shortcuts to their previous group assignment. Replacing the complete dashboard during backup restore remains an explicitly confirmed operation.

### Global settings

Select the gear icon in the top bar to open **Global Settings**. The dialog opens on **Appearance** by default. The Appearance section supports Light, Dark, or System theme modes and eight accent-color presets. The Widgets section lists the clock, Jalali calendar, and weather widgets. Each row has an independent enable/disable checkbox and a gear button. Select a gear to open that widget's dedicated settings view inside the same dialog; use **Back** to return to the widget list without losing the current draft. The same settings view is available from the gear on each dashboard widget. Clock settings control date visibility, seconds, and 12/24-hour format. Calendar settings control selected-day details. Weather settings control the selected city and measurement units. All changes remain in one draft and are committed together by **Save changes**. Cancel discards the draft and restores the saved settings. Disabling a widget hides it without deleting its preferences. The top-bar theme shortcut remains available for an immediate Light/Dark switch.


### Add a shortcut

1. Select the dashed **＋ Add new link** tile at the end of the shortcut grid.
2. Enter a website address.
3. If the address does not begin with `http://` or `https://`, QuickLinks adds `https://` automatically when the URL field loses focus. Existing HTTP(S) prefixes are preserved.
4. If a specific group filter is active, that group is preselected. With **All groups** active, the group field starts empty and you must choose a group explicitly.
5. After entering a valid URL, leave the URL field. QuickLinks starts title and favicon retrieval in parallel.
6. While either metadata request is pending, **Save link** is disabled. Hover over the disabled button to read the waiting explanation.
7. The save button is re-enabled after both requests finish, including when one or both requests fail.
8. Review and edit the title, choose the group, keep the automatic icon or upload a custom image, and save the shortcut.

If title retrieval fails, enter the title manually. If favicon retrieval fails, QuickLinks uses its bundled default icon. The form does not repeatedly retry a failed favicon request during the same save operation.

### Edit or delete a shortcut

Use the shortcut card's menu to edit or delete it. Deletion is immediate; use the **Undo** action in the five-second toast to restore the shortcut and its cached local icon. Opening the edit dialog uses the local icon cache and does not trigger a network request just to display an uncached icon.

### Manage groups

- Select a group filter to display its shortcuts.
- Select **All groups** to show shortcuts from every group.
- Open a custom group's three-dot menu to rename or delete it.
- Select the **＋** control after the filters to create a group.
- Up to seven custom groups are allowed. **General** is built in and is excluded from the count.
- **General** cannot be renamed or deleted.
- Deleting a custom group moves its shortcuts to **General**. The five-second **Undo** toast restores the group and the previous assignments of shortcuts that were moved.
- Renaming a group preserves its internal ID, so existing shortcuts remain assigned to it.

### Reorder shortcuts

Drag a shortcut card and drop it in the desired position. The new order is persisted with the shortcut data.

### Change the theme

Use the theme control in the top bar to switch between light and dark appearance.

### Back up or restore data

Use the backup control in the top bar to export a JSON file or import a previously exported backup. Restore replaces the current synchronized dashboard data; it is not a merge operation.

## Website title and favicon retrieval

### Title retrieval

When the URL field loses focus, QuickLinks retrieves the page HTML directly using the extension's declared host permissions. It checks common metadata sources in this order:

1. Open Graph title.
2. Twitter title.
3. HTML document title.

The title is extracted locally in the extension. QuickLinks does not send page content to a third-party title service and does not include cookies or credentials in the request. The streaming parser stops reading when it finds a usable title rather than waiting for the entire document.

Some sites cannot be read because of network restrictions, redirects, server behavior, response formats, or client-side rendering. In those cases, manual title entry remains available.

### Favicon discovery and fallback

QuickLinks attempts to find a favicon declared by the website, including standard icon and Apple touch icon links. Relative URLs are resolved against the final page URL and any applicable HTML base URL. If no usable declared icon is available, the resolver falls back in this order:

1. The website's declared icon.
2. The website's `/favicon.ico`.
3. Google's favicon service.
4. The bundled QuickLinks default icon.

An uploaded custom icon takes precedence over automatic retrieval. No fallback chain can guarantee a site-specific icon when the site does not publish an accessible icon or blocks requests.

### Add-link form loading behavior (1.7.1)

Title and favicon retrieval run concurrently. The form shows a loading indicator while the requests are pending and disables **Save link** to prevent saving before metadata retrieval has settled. The disabled button's wrapper displays an explanatory tooltip on hover because a native disabled button does not reliably receive pointer events.

The button becomes available when both requests have settled, regardless of success or failure. Failed title retrieval leaves the automatically requested title empty so it can be entered manually; failed favicon retrieval uses the bundled default icon. Request sequence checks prevent older responses from overwriting the state for a newer URL or dialog session.

## Groups and shortcut organization

QuickLinks stores a built-in **General** group and user-created groups. The group filters control which shortcuts are visible. Group rename preserves the group's ID. Deleting a custom group moves its shortcuts to General instead of deleting the shortcuts.

The maximum of seven applies only to custom groups. The General group is not counted.

## Dashboard clock and Jalali calendar

The clock and calendar are independent dashboard widgets. The calendar uses a Saturday-first grid, Persian numerals, Jalali dates, month navigation, day selection, current-day highlighting, and event/holiday details when data is available.

The 1405 dataset is bundled for offline use. The calendar can refresh supported annual data from FarsiUI. A remote refresh is accepted only after validation; an unavailable or invalid response does not replace valid local data. Future-year event markers depend on publication by the upstream source.

Source and license details for calendar data are recorded in [data/calendar/ATTRIBUTION.md](data/calendar/ATTRIBUTION.md) and [data/calendar/LICENSE-MIT.txt](data/calendar/LICENSE-MIT.txt).

## Storage, synchronization, and backups

QuickLinks uses Chrome Sync for compact dashboard records and IndexedDB for icon image blobs.

| Data | Storage | Synchronized between Chrome profiles? |
|---|---|---|
| Shortcut titles, URLs, group IDs, and order | `chrome.storage.sync` | Yes, subject to Chrome quotas |
| Groups and theme settings | `chrome.storage.sync` | Yes, subject to Chrome quotas |
| Automatic/custom icon type and automatic icon source URL | Shortcut record in `chrome.storage.sync` | Yes |
| Automatic and uploaded icon image blobs | IndexedDB | No; local to each profile/device |
| Failed automatic-icon retry timestamps | `chrome.storage.local` | No; local to each device |
| Refreshed calendar data | `chrome.storage.local` | No; local to each device |

### Chrome Sync reliability

Shortcut records are split into multiple storage items to stay within per-item size limits. QuickLinks checks the estimated total Sync payload and item count before writing. Updates use generation-based writes: new chunks are written first, then the active metadata pointer is switched, and obsolete generations are cleaned up afterward. If a generation write fails before the pointer changes, partially written chunks are removed and the previous generation remains active. UI mutations are serialized and transactional so the interface is updated only after storage succeeds. Associated local icon mutations are rolled back when required.

Chrome still enforces total storage quotas and write-rate limits. QuickLinks cannot bypass these limits.

### Icon cache behavior

Shortcut cards read cached icon blobs from IndexedDB first. If an automatic icon is missing, QuickLinks shows the bundled default immediately and starts an asynchronous retrieval without blocking dashboard rendering. Successful downloads are cached locally. The discovered automatic icon source URL is stored in the synchronized shortcut record so another device can use the same source when it needs to fetch the image.

Failed automatic-icon requests are recorded in local storage and are not retried more often than the six-hour minimum interval. The image bytes themselves are not synchronized. Custom images can be moved to another device through a version 2 JSON backup.

### Backup compatibility

- Version 1 JSON backups remain importable for compatibility with older data.
- Version 2 JSON backups include automatic and custom icon image data.
- Import validates the data before applying it.
- Import replaces the current dashboard contents; it does not merge records from two backups.

## Permissions and privacy

QuickLinks requests the following browser capabilities:

- **`storage`:** Chrome Sync and local extension storage.
- **HTTP/HTTPS host access:** Retrieve website title metadata and discover website favicons.
- **New Tab override:** Replace Chrome's default New Tab page.

Chrome may display a broad site-access warning when the extension is installed or updated. Host access is declared by the extension; QuickLinks does not request a separate permission for each website.

Website HTML is requested directly by the extension without cookies or credentials. Title extraction is performed locally. QuickLinks does not send page content to a third-party title service.

Shortcut URLs are limited to absolute HTTP and HTTPS addresses. URLs containing embedded usernames or passwords, missing a hostname, or exceeding 2,048 characters are rejected. Calendar responses are limited to 1 MiB while streaming and requests time out after 10 seconds. Backup imports reject files larger than 25 MiB before reading their contents.

Private-network and intranet HTTP/HTTPS destinations are intentionally supported for user-managed shortcuts. This compatibility choice means automatic metadata/favicon retrieval is not an SSRF boundary; review imported backups from untrusted sources.

The current broad HTTP/HTTPS host permission is required by the existing automatic title and favicon retrieval workflow for arbitrary user-entered domains. Replacing it with optional per-site permissions requires a separate user-experience and permission-flow change. See [Version 3.0 Security Hardening](docs/SECURITY_HARDENING_V3.md) for the audit findings and the documented decision to retain broad HTTP/HTTPS host permissions (Option A).

Favicon requests occur when an icon needs to be discovered or downloaded, not on every ordinary dashboard render when a local cache is available.

## Project structure

```text
QuickLinks/
├── assets/
│   └── default-icons/
├── data/
│   └── calendar/
│       ├── 1405.json
│       ├── ATTRIBUTION.md
│       └── LICENSE-MIT.txt
├── js/
│   ├── widget-settings-registry.js
│   ├── settings-manager.js
│   ├── calendar/
│   │   ├── calendar-data-manager.js
│   │   ├── calendar-widget.js
│   │   ├── clock-manager.js
│   │   └── jalali-date.js
│   ├── weather/
│   │   ├── weather-api.js
│   │   ├── weather-cache.js
│   │   └── weather-widget.js
│   ├── backup-manager.js
│   ├── drag-manager.js
│   ├── group-manager.js
│   ├── icon-manager.js
│   ├── link-manager.js
│   ├── site-title.js
│   ├── data-transaction.js
│   └── storage.js
├── docs/
│   ├── ACCESSIBILITY_AUDIT_3_4.md
│   ├── ARCHITECTURE_REVIEW_3_0.md
│   ├── BROWSER_INTEGRATION_TESTING_3_2.md
│   ├── EXTENSION_ID.md
│   ├── FINAL_RELEASE_AUDIT_3_5.md
│   ├── PERFORMANCE_OPTIMIZATION_3_3.md
│   ├── PROJECT_REVIEW.md
│   ├── RELEASE_HISTORY.md
│   ├── RELIABILITY_TESTING_3_1.md
│   ├── SECURITY_HARDENING_V3.md
│   └── WIDGET_SETTINGS.md
├── tests/
│   ├── architecture.test.js
│   ├── browser/
│   │   ├── accessibility.audit.test.js
│   │   ├── extension.integration.test.js
│   │   └── performance.benchmark.test.js
│   ├── calendar.test.js
│   ├── core.test.js
│   ├── reliability.test.js
│   ├── release-audit.test.js
│   ├── settings.test.js
│   └── weather.test.js
├── .github/
│   └── workflows/
│       └── tests.yml
├── manifest.json
├── newtab.html
├── newtab.css
├── newtab.js
├── package.json
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
└── LICENSE
```



### Architecture review

The full repository-structure, module-boundary, persistence, performance, CI, and test-coverage review is recorded in [Architecture Review 3.0](docs/ARCHITECTURE_REVIEW_3_0.md). The production-hardening follow-up adds cross-page write serialization, stale-generation checks, lunar API/cache validation, stronger accessibility gates, reproducible development installs, and a performance regression guardrail. Cross-profile Sync and manual accessibility/performance sign-off remain release risks.

### Quality and architecture documents

- [3.0 Security Hardening](docs/SECURITY_HARDENING_V3.md)
- [3.1 Reliability Testing](docs/RELIABILITY_TESTING_3_1.md)
- [3.2 Browser Integration Testing](docs/BROWSER_INTEGRATION_TESTING_3_2.md)
- [3.3 Performance Optimization](docs/PERFORMANCE_OPTIMIZATION_3_3.md)
- [3.4 Accessibility Audit](docs/ACCESSIBILITY_AUDIT_3_4.md)
- [3.5 Final Release Audit](docs/FINAL_RELEASE_AUDIT_3_5.md)
- [3.0 Architecture and Test-Coverage Review](docs/ARCHITECTURE_REVIEW_3_0.md)
- [Release History](docs/RELEASE_HISTORY.md)
- [GitHub Repository Audit — 2026-12-17](docs/GITHUB_REPOSITORY_AUDIT_2026-12-17.md)
- [Widget Settings Architecture](docs/WIDGET_SETTINGS.md)

## Development and tests

The project uses Node.js 22 and its built-in test runner. The extension has no runtime npm dependencies. Playwright and axe-core are development-only dependencies used by the optional Chromium integration and accessibility suites. Their versions and transitive dependencies are pinned in `package-lock.json`; use `npm ci` for reproducible installs.

Install the exact development dependency graph from the committed lockfile and run the complete automated suite:

```bash
npm ci
npm run test:all
```

Run individual layers when needed:

```bash
npm test                 # Node.js unit and behavioral tests
npm run test:browser     # Chromium integration, performance, and accessibility tests
npm run test:release     # Manifest, CSP, permissions, and release-integrity tests
```

The browser suite requires Playwright's Chromium and a display server (CI uses Xvfb).

The automated tests cover:

- URL validation, normalization, and shortcut creation.
- Website-title metadata extraction, streaming early exit, timeout phases, and fallback behavior.
- Favicon discovery, fallback priority, URL resolution, and asynchronous preview safeguards.
- IndexedDB icon persistence, concurrent cached-icon lookup, bounded and deduplicated automatic favicon acquisition, local-only rendering, legacy icon migration, and custom/default/automatic icon behavior.
- Automatic icon source synchronization, lazy retrieval, and retry throttling.
- Backup format validation, normalization, version 1/version 2 compatibility, normalized identifiers, and safe group-reference restoration.
- Chrome Sync chunking, quota preflight, generation-based persistence, failed chunk cleanup, metadata-commit failure recovery, transactional rollback, and normalized-ID collision checks.
- Group creation, rename, deletion, duplicate/empty-name validation, and the seven-custom-group creation limit. Storage and backup retain a separate 100-group compatibility cap for imported/synchronized data.
- Shortcut filtering, ordering, and drag-and-drop state.
- Jalali date calculations, calendar grid behavior, holiday/event data validation, lunar API/cache validation, fresh/stale cache behavior, timeout fallback, and offline/remote data fallback.
- Settings normalization, widget registry lifecycle, control callbacks, draft preservation, and Save/Cancel regression checks.
- Out-of-order Weather city-search response suppression, cache behavior, a 1 MiB streamed API response limit, malformed-JSON rejection, and timeout handling.
- Stable Chrome Extension ID verification.
- Chromium startup, settings persistence, keyboard dialog, and focus-restoration behavior.
- Performance measurements for 500, 1,000, and 2,000 shortcuts, plus a deterministic cold-cache icon-acquisition concurrency benchmark.
- axe-core WCAG 2.1 A/AA scans that fail on serious/critical findings across six UI surfaces, plus semantic calendar keyboard-navigation regressions.
- Release-integrity checks for `package-lock.json` alignment and reproducible `npm ci` installation.
- Manifest, CSP, local script, permission-scope, dependency, and documentation-integrity checks.
- Architecture checks for packaged script existence/order, unique HTML IDs, JavaScript element references, manifest resources, and test-command wiring.
- Chromium user flows for shortcut CRUD, group lifecycle and reassignment, independent Undo actions for consecutive deletions, backup restore confirmation, and widget visibility persistence.

GitHub Actions runs three independent jobs on pushes and pull requests: `unit`, `browser`, and `release`. The browser job runs the integration, performance, and axe-core accessibility suites sequentially. `npm run test:all` runs all three layers locally.

**Verification boundary:** Node.js tests use VM contexts and lightweight DOM/storage fakes. They do not replace end-to-end testing in Chrome. PR #37 adds Web Locks for New Tab pages in the same Chrome profile, Sync-generation conflict detection, lunar API/cache validation, serious/critical axe-core gates across six UI surfaces, a committed development lockfile, and a 2,000-card rendering regression guardrail. Cross-profile Chrome Sync is still not an atomic compare-and-swap; real two-profile/network-recovery tests, host-permission checks, private-network trust-boundary review, real-device cold-cache profiling, and complete keyboard/screen-reader accessibility sign-off remain release checks. See [3.0 Security Hardening](docs/SECURITY_HARDENING_V3.md), [3.1 Reliability Testing](docs/RELIABILITY_TESTING_3_1.md), [3.2 Browser Integration](docs/BROWSER_INTEGRATION_TESTING_3_2.md), [3.3 Performance](docs/PERFORMANCE_OPTIMIZATION_3_3.md), [3.4 Accessibility](docs/ACCESSIBILITY_AUDIT_3_4.md), and [3.5 Final Release Audit](docs/FINAL_RELEASE_AUDIT_3_5.md).

### Manual Chrome verification — 2026-12-16

The repository owner reported that all 10 manual checks passed in Google Chrome:

1. Add a shortcut, retrieve its title, and display its favicon.
2. Edit and delete shortcuts and verify the expected behavior.
3. Create, edit, and filter groups.
4. Open Global Settings and change general settings.
5. Open Clock, Calendar, and Weather settings.
6. Verify Save and Cancel behavior and preservation of saved settings.
7. Verify live Clock and Calendar previews.
8. Search for a city and change Weather measurement units.
9. Verify drag-and-drop, resizing, and keyboard navigation.
10. Check the layout at different Chrome window sizes.

This is a manual verification report supplied by the repository owner, not an independently executed test by CI. Keyboard navigation was included in this checklist; this does not constitute a complete WCAG accessibility audit. Cross-profile synchronization and a full screen-reader/accessibility audit are not claimed as verified.

## Known limitations

- Chrome Sync has storage quotas and write-rate limits.
- Icon image blobs are local to each Chrome profile; only automatic icon metadata/source URLs synchronize.
- Custom icon images must be transferred between profiles through a version 2 JSON backup.
- Automatic icon retrieval depends on the website, network, and external favicon services. The built-in default icon is used when retrieval fails.
- Failed automatic icon retrieval is retried after a minimum six-hour interval.
- Title retrieval may fail for inaccessible websites, blocked responses, or pages whose title is generated only by JavaScript. Users can enter or edit the title manually.
- The calendar's bundled offline event data covers 1405. Future-year event coverage depends on the upstream FarsiUI data publication.
- The extension interface is Persian and right-to-left (RTL).
- Manual cross-device Sync and full browser-level visual testing should be performed on the target Chrome profiles/devices.

## Version history

Version **3.0.0** is the current release candidate in the repository. PRs #24–#29, #31, #32, #34, #36, and #37 are merged into `main`. PR #37 passed 126 unit tests, 17 Chromium browser tests, and 7 release-integrity tests on its exact head; the post-merge `main` workflow [#50033283418](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033283418) passed all three jobs after one browser-test retry. The latest published release remains **2.2.0**: 3.0.0 has not been tagged or published. Publication is gated on the remaining manual checks in [3.5 Final Release Audit](docs/FINAL_RELEASE_AUDIT_3_5.md).

### 3.0.0 — Security and quality release candidate

- Validate shortcut and metadata-fetch URLs, reject embedded credentials, and enforce URL length limits.
- Bound calendar responses and backup imports; retain the documented HTTP/HTTPS host-permission decision.
- Add behavioral reliability regressions for widget settings and stale Weather searches.
- Add Playwright/Chromium integration tests for startup, Save/Cancel, persistence, and keyboard dialog behavior.
- Add repeatable 500/1,000/2,000-shortcut performance measurements, with a 1,000 ms CI regression guardrail for 2,000 cards.
- Add axe-core WCAG 2.1 A/AA automation that blocks serious and critical findings across six UI surfaces, plus calendar keyboard-navigation regressions.
- Add release-integrity checks for Manifest V3, CSP, packaged scripts, permissions, dependencies, and synchronized version metadata.
- PRs #24–#29, #31, #32, #34, and #36 are merged; the production-hardening follow-up is under review on its dedicated branch.
- **Release status:** candidate only. Cross-profile Sync, failure-recovery, DevTools profiling, and complete assistive-technology/accessibility sign-off remain open. No public 3.0.0 release has been published.

### 2.2.0 — Reliability, stability, and performance

- Harden settings Save/Cancel and live widget previews.
- Prevent stale Weather search responses from replacing current results.
- Bound favicon downloads to 1 MiB while streaming.
- Validate total Chrome Sync quota and clean up incomplete storage generations.
- Improve Jalali date and Weather location validation.
- GitHub Actions: 101 tests passed, 0 failed.
- Manual Chrome verification: 10/10 checks reported successful by the repository owner on 2026-12-16.

### 2.1.0 — Unified Widget Settings

- Add a shared Widget Settings Registry for clock, Jalali calendar, and weather.
- Add a consistent gear button to each dashboard widget and each Global Settings row.
- Replace the separate weather dialog with a dedicated in-dialog settings view.
- Add dedicated clock, calendar, and weather settings views with Back navigation.
- Keep appearance and widget preferences in one draft and one transactional Save/Cancel lifecycle.
- Preserve existing weather preference fields and enabled-state compatibility.

### 2.0.2 — Global Settings checkbox fix

- Read checkbox state from the native input event and keep it synchronized with the settings draft.
- Stop rebuilding the complete settings form during preview.
- Add behavioral regression coverage for checkbox and select binding.

### 2.0.1 — Non-modal feedback

- Replace blocking browser alert, prompt, and confirm flows with contextual feedback and inline confirmations.
- Keep settings surfaces open after successful saves.


### 2.0.0

- Add a dedicated Global Settings center with Appearance and Widgets sections.
- Add Light, Dark, and System theme modes and eight accent-color presets backed by semantic CSS variables.
- Add independent visibility controls for the clock, Jalali calendar, and weather widgets.
- Add clock display preferences (date, seconds, and 12/24-hour format), calendar detail visibility, and direct access to weather-specific settings.
- Apply settings as a live preview and save the complete settings draft transactionally; Cancel restores the saved state.
- Preserve legacy user preferences through settings normalization and allow System theme in JSON backup validation.


The detailed, version-by-version record is maintained in [CHANGELOG.md](CHANGELOG.md). Major milestones:

| Version | Main changes |
|---|---|
| 1.0.0 | Initial Manifest V3 New Tab dashboard, shortcuts, groups, themes, backup/restore, Chrome Sync, title and favicon retrieval |
| 1.0.1 | Group filter buttons and faster streaming title extraction |
| 1.0.2 | Layered favicon fallback chain |
| 1.0.3 | Discover website-declared favicons from HTML |
| 1.2.0 | IndexedDB icon cache and version 2 backups |
| 1.2.1 | More robust regression tests after formatting |
| 1.3.0 | Dedicated add-link tile and active-group preselection |
| 1.3.1 | URL scheme normalization and immediate/default icon preview |
| 1.4.0 | Synchronized automatic icon source metadata and lazy per-device icon retrieval |
| 1.5.0 | Persian clock and Jalali calendar |
| 1.5.1 | Dashboard widget rail and central links panel |
| 1.6.0 | Stable Chrome Extension ID |
| 1.7.0 | Inline group management and seven-custom-group limit |
| 1.7.1 | Metadata loading indicator, save-button lock, and hover explanation |
| 1.8.0 | Compact side-rail weather widget, city selection, forecast, local cache, and synchronized preferences |
| 2.0.0 | Global Settings center, theme modes, accent presets, and widget visibility |
| 2.0.1 | Non-modal contextual feedback and inline confirmations |
| 2.0.2 | Checkbox interaction fix and behavioral regression coverage |
| 2.1.0 | Shared widget settings registry, in-dialog settings views, and consistent widget gear buttons |

## License

QuickLinks is distributed under the **GNU General Public License v3.0**. See [LICENSE](LICENSE).

Copyright (C) 2026 QuickLinks contributors.

The bundled calendar data has its own attribution and upstream license notices in the calendar data directory.
