# QuickLinks

A lightweight, customizable Chrome New Tab dashboard for managing website shortcuts.

QuickLinks replaces Chrome's default New Tab page with a personal dashboard. Add website shortcuts, organize them into groups, search them, reorder them with drag and drop, and choose each shortcut's icon.

> **Version:** 1.7.1.
> Version 1.7.1 keeps **Save link** disabled while the website title and favicon are loading. Hover over the disabled button to see why; saving becomes available after retrieval succeeds or fails.
>
> Version 1.4.0 synchronizes automatic favicon source metadata and lazily downloads missing icons once per device. Cached images are reused locally; failed attempts are throttled for six hours.
>
> Version 1.3.1 fixes the add-link icon preview and automatically adds `https://` to addresses without an HTTP(S) scheme.
>
> Version 1.3.0 adds an explicit **＋ Add new link** tile at the end of the shortcut grid. When a specific group is active, the new-link form preselects that group. With **All groups** active, the group field starts empty and requires an explicit choice.

## Features

- **New Tab dashboard:** Opens whenever a new Chrome tab is created.
- **Shortcut management:** Add, edit, and delete links. A dedicated dashed **＋ Add new link** tile appears after the visible shortcuts.
- **Automatic website titles:** Fetch a page title automatically when leaving the URL field; the title remains editable.
- **Icon choices:** Discover website favicons automatically or upload a custom image. Automatic icon images are cached locally and are not downloaded again while the cache exists.
- **Groups:** Organize and filter links with inline group controls. Use each custom group's three-dot menu to rename or delete it, and the `+` button to add groups (maximum seven custom groups; the General group is not counted).
- **Search:** Search shortcut titles, URLs, and group names from the central links panel.
- **Dashboard layout:** Keep search, group filters, and shortcut cards together in one central panel; show the clock and calendar as separate compact widgets on the left.
- **Drag and drop:** Change shortcut order.
- **Themes:** Dark and light themes.
- **Backup and restore:** Export and import dashboard data, including cached automatic and custom icon images, as JSON.
- **Same-tab navigation:** Clicking a shortcut navigates the current tab to its URL.
- **Sync:** Shortcut data, groups, settings, and automatic-icon source metadata are stored with `chrome.storage.sync`.
- **Persian clock and calendar:** Live local time and a compact Jalali calendar in separate, reusable widget cards in a left-hand rail beside the central shortcut panel, with Persian numerals, day selection, official holidays, and event details.
- **Offline-first calendar data:** The bundled 1405 dataset remains available offline; supported annual data can be refreshed from FarsiUI and cached locally. Gregorian and Hijri date labels are not displayed.

## Requirements

- Google Chrome with Manifest V3 support.
- Node.js 18 or newer to run the automated tests (the tests use Node's built-in test runner).
- No build step, package installation, framework, or bundler is required to run the extension.

## Stable extension identity

QuickLinks 1.6.0 pins its Chrome extension identity with the public key in `manifest.json`. This keeps the Extension ID identical when the unpacked extension is loaded on different devices. The expected ID for this release is:

```text
hlemnomoachckgioealmjnlejpinebmb
```

The matching private key is **not stored in this repository**. Keep the separately supplied `quicklinks-extension-private-key.pem` in a secure backup. Never commit or share it publicly. The public key in `manifest.json` is sufficient for the same ID when using **Load unpacked**; the private key is needed when packaging/signing a CRX and must be preserved for future releases.

### Install on another device

1. Update the existing QuickLinks installation to this 1.7.1 source, or remove the old unpacked installation after exporting its data.
2. Download or clone this repository at the same release/branch.
3. Open `chrome://extensions` and enable **Developer mode**.
4. Select **Load unpacked** and choose the directory containing this `manifest.json`.
5. Confirm that Chrome shows Extension ID `hlemnomoachckgioealmjnlejpinebmb` on every device.
6. Ensure Chrome Sync and extension sync are enabled in the signed-in Chrome profile.

**Important data migration:** Chrome treats the previous, differently identified unpacked installations as separate extensions. Their existing Sync records do not automatically move into the new fixed-ID extension. Export a JSON backup from the old installation and import it into the 1.7.1 installation. If both devices contain different link sets, export both before migration and reconcile/import them deliberately; importing a backup replaces the currently synchronized dashboard data.

## Installation (unpacked extension)

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository directory containing `manifest.json`.
6. Open a new tab.

To update after changing source files, return to `chrome://extensions`, press the extension's **Reload** button, and open a new tab.

## Publish to GitHub

Create an empty repository on GitHub (do not initialize it with a README, license, or `.gitignore`), then run these commands from the project directory:

```bash
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

Replace `USERNAME` and `REPOSITORY` with the GitHub account and repository name. The initial local commit is already present in the supplied Git bundle.

## Usage

### Add or edit a shortcut

1. Select the dashed **＋ Add new link** tile at the end of the shortcut grid.
2. Enter a website address. If it does not begin with `http://` or `https://`, QuickLinks automatically adds `https://` when you leave the field.
3. If a specific group filter is active, that group is preselected. With **All groups** active, choose a group explicitly; the group field starts empty.
4. After entering a valid address, leave the URL field. QuickLinks then retrieves the website title and favicon in parallel; no separate per-site permission prompt is used.
5. While either metadata request is pending, **Save link** is disabled. Hover over it to see the waiting explanation. The button is re-enabled after both requests finish, including when one or both requests fail.
6. The title request allows up to 12 seconds to connect and 8 seconds to read the response body. QuickLinks stops reading as soon as it finds a title. If retrieval fails, enter the title manually; a failed favicon request keeps the default icon.
7. Edit the retrieved title if needed, confirm the group, keep the automatic favicon or upload a custom image, then save the shortcut.

Use the small menu on a shortcut card to edit or delete it. Opening the edit dialog does not trigger a network request for an uncached icon.

### Groups

Use the group filter buttons to view **All groups** or a specific group. Each custom group has a three-dot menu for renaming or deleting it. Use the `+` button after the group filters to create a group. Up to seven custom groups can be created; **General** is a built-in group and does not count toward this limit. The General group cannot be renamed or deleted. When another group is deleted, its shortcuts are moved to General.

### Reorder shortcuts

Drag a shortcut card and drop it onto another card. The order is persisted with the shortcut data.

### Backup and restore

Use the backup control in the top bar to export a JSON backup or restore from a previously exported JSON file. Restoring replaces the current synchronized dashboard data.

## Data and synchronization

QuickLinks stores synchronized shortcut metadata in Chrome Sync and icon image blobs in IndexedDB:

| Data | Storage | Synchronizes between signed-in Chrome profiles? |
|---|---|---|
| Shortcut titles, URLs, groups, order | `chrome.storage.sync` | Yes, subject to Chrome Sync limits |
| Groups and theme settings | `chrome.storage.sync` | Yes, subject to Chrome Sync limits |
| Automatic and uploaded icon images | IndexedDB | No; local to this Chrome profile/device |
| Automatic icon type and discovered source URL | Shortcut record in `chrome.storage.sync` | Yes |
| Failed-fetch retry timestamp | `chrome.storage.local` | No; local to each device |

The sync implementation splits shortcut records into multiple storage items to stay below the per-item size limit. Chrome still enforces overall storage quotas and write-rate limits. A save can fail if the profile reaches those limits; the extension displays the resulting error.

**Automatic icon loading:** New Tab first reads IndexedDB. If an automatic icon is missing, the bundled default is shown immediately and the download runs asynchronously. The image is then cached locally; the source URL is synchronized with the shortcut so another device can fetch from that source. Failed attempts are recorded in local storage and retried after at least six hours, not on every New Tab opening. Custom images remain local and can be transferred with version 2 JSON backups. Version 1 backups remain supported but do not contain icons.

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
│   ├── calendar/
│   │   ├── calendar-data-manager.js
│   │   ├── calendar-widget.js
│   │   ├── clock-manager.js
│   │   └── jalali-date.js
│   ├── backup-manager.js
│   ├── drag-manager.js
│   ├── group-manager.js
│   ├── icon-manager.js
│   ├── link-manager.js
│   ├── site-title.js
│   ├── data-transaction.js
│   └── storage.js
├── tests/
│   └── core.test.js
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

## Persian calendar data

QuickLinks bundles the 1405 Iranian calendar dataset so the calendar remains usable offline. Jalali date calculations use the browser's built-in ICU Persian calendar support; no date-conversion CDN is required.

The bundled data includes official holiday records and non-holiday observances adapted from FarsiUI. When a year is viewed, QuickLinks may refresh that year's holiday and event JSON files from the FarsiUI GitHub repository. A refresh is optional: unavailable or invalid remote data never replaces a valid local dataset. Cached data is stored in `chrome.storage.local`, not Chrome Sync. Future years are shown without event markers until their data is published.

Source and license details: [data/calendar/ATTRIBUTION.md](data/calendar/ATTRIBUTION.md).

## Automated tests

The project uses Node.js's built-in test runner. No third-party test dependencies are required.

```bash
npm test
```

Or run the test file directly:

```bash
node --test tests/*.test.js
```

The unit tests cover:

- URL validation and shortcut creation.
- Jalali/Gregorian conversion, month lengths, Saturday-first grids, and month navigation.
- Calendar event dataset validation and offline/remote data fallback.
- Shortcut reordering.
- Group creation and deletion behavior.
- Sync-storage save/load and chunking.
- Backup JSON validation and normalization.
- Transactional state updates, failed-save handling, and rollback of automatic/custom icon cache mutations.
- Website-title extraction, early streaming extraction, timeout phases, fallback behavior, and form/permission configuration.

These tests do not replace end-to-end testing in Chrome. In particular, verify New Tab override behavior, actual Chrome Sync behavior across profiles, favicon fallback loading, file upload, dialogs, and drag-and-drop in the browser.

## Permissions

The extension requests `storage` and required HTTP/HTTPS host permissions.

- `storage` is used for synchronized shortcut metadata and legacy custom-icon migration. IndexedDB stores automatic and custom icon image blobs locally.
- `chrome_url_overrides.newtab` replaces Chrome's New Tab page.
- Required HTTP/HTTPS host access is declared at installation so title fetching does not trigger a separate permission prompt for each website. Chrome displays a broad site-access warning when the extension is installed or updated.
- The page HTML is fetched directly by the extension without sending cookies or credentials. The title is extracted locally; QuickLinks does not send the page content to a third-party title service.

Favicon HTML and image resources are requested only when an automatic icon is missing from local IndexedDB or when the user explicitly requests an automatic icon. Cached images are not fetched again during ordinary New Tab rendering.

## Known limitations

- Automatic icon source URLs synchronize, but icon image bytes do not. Each Chrome profile maintains its own IndexedDB cache.
- Custom icon images are local and must be transferred with a JSON backup.
- A failed automatic icon fetch is retried after a six-hour minimum interval. The default icon is shown while the remote image is unavailable.
- Live website-title retrieval depends on the target site's availability, CORS/extension access behavior, response type, and whether the title is present in the returned HTML. JavaScript-rendered titles may not be available.
- The extension has not yet undergone full manual cross-device Chrome Sync testing.
- The current interface is Persian (RTL).
- Future-year event coverage depends on publication by the upstream data source.
- Chrome storage quotas apply; this is not an unlimited bookmark database.

## License

QuickLinks is distributed under the GNU General Public License v3.0. See [LICENSE](LICENSE).

Copyright (C) 2026 QuickLinks contributors.

Unless required by applicable law or agreed to in writing, this program is distributed without any warranty; without even the implied warranty of merchantability or fitness for a particular purpose.
