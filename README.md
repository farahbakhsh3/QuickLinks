# QuickLinks

A lightweight, customizable Chrome New Tab dashboard for managing website shortcuts.

QuickLinks replaces Chrome's default New Tab page with a personal dashboard. Add website shortcuts, organize them into groups, search them, reorder them with drag and drop, and choose each shortcut's icon.

> **Version:** 1.3.1.
>
> Version 1.3.1 fixes the add-link icon preview, automatically adds `https://` to addresses without an HTTP(S) scheme, and previews the fetched favicon asynchronously.
>
> Version 1.3.0 adds an explicit **＋ Add new link** tile at the end of the shortcut grid. When a specific group is active, the new-link form preselects that group. With **All groups** active, the group field starts empty and requires an explicit choice.

## Features

- **New Tab dashboard:** Opens whenever a new Chrome tab is created.
- **Shortcut management:** Add, edit, and delete links. A dedicated dashed **＋ Add new link** tile appears after the visible shortcuts.
- **Automatic website titles:** Fetch a page title automatically when leaving the URL field; the title remains editable.
- **Icon choices:** Automatically discover and download the website favicon once when adding a shortcut or changing its URL, or upload a custom image. Cached images are reused on subsequent New Tab renders.
- **Groups:** Organize links and filter the dashboard by group.
- **Search:** Search shortcut titles, URLs, and group names.
- **Drag and drop:** Change shortcut order.
- **Themes:** Dark and light themes.
- **Backup and restore:** Export and import dashboard data, including cached automatic and custom icon images, as JSON.
- **Same-tab navigation:** Clicking a shortcut navigates the current tab to its URL.
- **Sync:** Shortcut data, groups, and settings are stored with `chrome.storage.sync`.

## Requirements

- Google Chrome with Manifest V3 support.
- Node.js 18 or newer to run the automated tests (the tests use Node's built-in test runner).
- No build step, package installation, framework, or bundler is required to run the extension.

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
4. After entering a valid address, QuickLinks asynchronously attempts to load the favicon for the form preview. When you leave the URL field, it also attempts to retrieve the website title; no separate per-site permission prompt is used.
5. The request allows up to 12 seconds to connect and 8 seconds to read the response body. QuickLinks stops reading as soon as it finds a title. If retrieval fails, enter the title manually.
6. Edit the retrieved title if needed. The title remains editable.
7. Confirm the group, keep the automatic favicon or upload a custom image, then save the shortcut.

Use the small menu on a shortcut card to edit or delete it.

### Groups

Use the group filter buttons to view **All groups** or a specific group. Select **Manage groups** in the top bar to add or remove groups. The default **General** group cannot be deleted. When another group is deleted, its shortcuts are moved to General.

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

The sync implementation splits shortcut records into multiple storage items to stay below the per-item size limit. Chrome still enforces overall storage quotas and write-rate limits. A save can fail if the profile reaches those limits; the extension displays the resulting error.

**Important:** Icon images are stored locally in IndexedDB and are not synchronized through Chrome Sync. Version 2 JSON backups embed cached icon images, so they can be restored on another device. Version 1 backups remain supported but do not contain icons.

## Project structure

```text
QuickLinks/
├── assets/
│   └── default-icons/
├── js/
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

Favicon HTML and image resources are requested only during icon acquisition (new shortcut, changed URL, or explicit automatic-icon selection). They are not requested again during ordinary card rendering.

## Known limitations

- Icon images are stored locally in IndexedDB and are not synchronized through Chrome Sync. Version 2 JSON backups include cached icons; older version 1 backups remain importable without icons.
- A favicon is downloaded when a shortcut is created, its URL changes, an uncached shortcut is opened for editing, or the user explicitly selects the automatic icon action. The resulting image is stored in IndexedDB. Rendering cards and opening the edit dialog use the local cache and do not request remote favicons. If all remote sources fail, the bundled default icon is used.
- Live website-title retrieval depends on the target site's availability, CORS/extension access behavior, response type, and whether the title is present in the returned HTML. JavaScript-rendered titles may not be available.
- The extension has not yet undergone full manual cross-device Chrome Sync testing.
- The current interface is Persian (RTL).
- Chrome storage quotas apply; this is not an unlimited bookmark database.

## License

QuickLinks is distributed under the GNU General Public License v3.0. See [LICENSE](LICENSE).

Copyright (C) 2026 QuickLinks contributors.

Unless required by applicable law or agreed to in writing, this program is distributed without any warranty; without even the implied warranty of merchantability or fitness for a particular purpose.
