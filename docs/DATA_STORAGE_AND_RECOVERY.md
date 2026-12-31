# Data, storage, and recovery

 > **Source baseline:** QuickLinks 5.2.1, with the v5.3.0 background-library workstream documented below. This guide is authoritative for persistence, synchronization, backup, and restore semantics.

## 1. Storage map

| Data | Persistence | Sync behavior |
| --- | --- | --- |
| Shortcut records and group assignments | `chrome.storage.sync` | Synchronized subject to Chrome quotas/propagation |
| Groups and supported settings | `chrome.storage.sync` | Synchronized subject to quotas/propagation |
| Theme, accent, background mode/color/preset ID/fit/visibility, widget preferences | Settings in Chrome Sync | Synchronized metadata |
| Weather preferences | Settings in Chrome Sync | Synchronized |
| Icon image blobs | IndexedDB (`quicklinks-icons`) | Local to each profile |
| Custom dashboard background bytes | IndexedDB (`quicklinks-backgrounds`) | Local to each profile; retained independently of the active background mode |
| Built-in background preset artwork | Packaged `assets/backgrounds/` SVG assets | Shipped with the extension; only the stable preset ID is stored in settings |
| Failed automatic-icon retry state | `chrome.storage.local` | Local |
| Refreshed calendar cache | `chrome.storage.local` | Local |
| Bundled calendar dataset | `data/calendar/` extension assets | Shipped with extension |

Implementation owners include `js/storage.js`, `js/data-transaction.js`, icon/background/settings managers, and calendar/weather cache modules.

## 2. Chrome Sync consistency model

The storage layer uses generation/chunk-oriented persistence to accommodate Chrome Sync item constraints and validates writes against quotas. Application mutations are coordinated through DataTransaction and browser-local coordination where supported.

**This is not a distributed transaction system.** Browser-local locks cannot coordinate independent Chrome profiles/devices. Chrome Sync does not provide application-level compare-and-swap. Separate profiles can edit stale snapshots while changes propagate asynchronously. A successful local write does not prove every other profile has received the state.

Do not promise conflict-free multi-device synchronization. Export backups regularly and avoid simultaneous edits from multiple profiles until a tested conflict-resolution policy exists.

## 3. Icon records

Shortcut records retain icon type/source metadata. Icon bytes live in local IndexedDB. Another device may use synchronized automatic-icon source metadata to fetch an icon locally; it does not receive the original blob through Chrome Sync. Uploaded custom icon bytes remain local unless included in a JSON backup.

## 4. Settings lifecycle

SettingsManager normalizes the shared settings object. WidgetSettingsRegistry owns widget-specific defaults and normalization. SettingsController owns one shared draft:
1. Load and normalize committed settings.
2. Populate controls and bind edits to the draft.
3. Apply preview without persisting the draft.
4. Save through the shared transaction/storage path.
5. Cancel by restoring the committed snapshot.

Widget preferences include clock date/seconds/12-24-hour options, calendar selected-day details, weather city/units/enabled state, and Google Search enabled state. Google Search query text is transient and is not synchronized or backed up. Its canonical enablement path is `settings.widgets.googleSearch.enabled`. Do not change settings paths without migration tests.

## 5. Backup formats

Backup implementation: `js/backup-manager.js`.

| Version | Contents |
| --- | --- |
| v1 | Legacy dashboard data |
| v2 | Dashboard data plus supported cached automatic/custom icon images |
| v3 | v2 data plus optional custom dashboard background image |

The current exporter produces v3. The importer retains v1/v2 compatibility. Version 3 can embed image bytes as a data URL; validate MIME type, encoded/decoded size, and decoded dimensions before persistence.

## 6. Restore semantics

Restore is a **replace** operation, not a merge:
- Existing dashboard data is replaced by the imported dataset.
- Existing icon records are reconciled and imported icon data is applied.
- If a backup includes a custom background image, a new local IndexedDB record is created and its identifier is written into settings without changing an active preset/color/default mode. Preset artwork itself is not copied into the backup; its stable ID is validated against the bundled catalog. If the custom-image ID has no local blob on the exporting profile, the exporter omits that inactive image rather than failing; restore clears the dangling ID while preserving the valid preset.
- If image-mode settings arrive without image bytes, they are normalized to a safe default mode.
- Theme and widget settings are reapplied and the dashboard rerendered after a successful transaction.
- Failure paths attempt to clean up newly created background blobs.

Export current data before restoring a backup that may replace needed information.

## 7. Recovery and migration

- Keep an external copy of important JSON backups; browser profile storage is not a backup strategy.
- Before changing extension identity, export a backup and follow [Extension identity](EXTENSION_ID.md). A new extension ID creates a separate storage namespace.
- Do not manually edit Chrome Sync generation/chunk keys.
- After restore, verify shortcuts, groups, theme, widget preferences, icons, and background appearance.
- Missing images on another device may be expected because local blobs do not sync; restore a backup containing those assets.

## 8. Quotas and failure modes

Chrome Sync has per-item and total storage quotas, and propagation is asynchronous. Large image bytes are deliberately kept in IndexedDB. IndexedDB can still be cleared with browser site data/profile removal. Quota errors, browser shutdown during writes, and concurrent edits require explicit error handling and recovery testing.

The application transaction boundary coordinates local mutations; it does not make Chrome's underlying storage APIs transactional across devices.
