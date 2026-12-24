# Data, storage, and recovery

> **Documentation baseline:** QuickLinks 4.3.3 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

## 1. Storage map

QuickLinks uses two browser persistence systems. They have different synchronization and failure characteristics.

| Data | Persistence location | Cross-profile Chrome Sync |
| --- | --- | --- |
| Shortcut records (title, URL, group, order, icon metadata) | `chrome.storage.sync` | Yes, subject to Chrome quotas and propagation |
| Groups and supported global settings | `chrome.storage.sync` | Yes, subject to Chrome quotas and propagation |
| Dashboard background mode, color, image-fit, and Links-panel visibility preferences | Settings in `chrome.storage.sync` | Yes, subject to Chrome quotas and propagation |
| Weather preferences | Settings data in Chrome Sync | Yes |
| Automatic/custom icon image blobs | IndexedDB (`quicklinks-icons`) | No |
| Custom dashboard background image blobs | IndexedDB (`quicklinks-backgrounds`) | No |
| Failed automatic-icon retry state | `chrome.storage.local` | No |
| Refreshed calendar cache | `chrome.storage.local` | No |
| Bundled calendar dataset | Repository asset `data/calendar/1405.json` | Shipped with the extension |

Implementation: `js/storage.js`, `js/background-manager.js`, `js/settings-manager.js`, `js/icon-manager.js`, `js/calendar/calendar-data-manager.js`, and `js/weather/weather-cache.js`.

## 2. Chrome Sync model

The storage implementation uses generation/chunk-oriented persistence to work within Chrome Sync's per-item constraints and validates quota/item limits before writes. Local update coordination is provided by the application's transaction mechanism and browser-local locking where supported.

**Important limitation:** browser-local coordination does not lock independent Chrome profiles or devices. Chrome Sync does not provide application-level compare-and-swap or a distributed transaction. Concurrent edits on separate devices can therefore require conflict/recovery handling. Do not describe the current design as conflict-free multi-device synchronization.

Sync propagation is asynchronous. A successful local write does not mean every other profile has already received the new state.

## 3. Icon data

Shortcut records carry icon type/source metadata. Icon image bytes are stored in IndexedDB on the local profile. A second device can use synchronized automatic-icon source metadata to retrieve an automatic icon locally; it does not receive the original IndexedDB blob through Chrome Sync. Uploaded custom image bytes remain local unless included in a JSON backup.

The distinction between metadata and image bytes is intentional and affects migration and backup expectations.

## 4. Settings data

Theme/accent settings, dashboard background preferences, and widget preferences are normalized by `SettingsManager` and `WidgetSettingsRegistry`. The settings UI uses a shared draft; Save is the persistence boundary and Cancel restores the committed snapshot.

Current widget settings include:
- Clock: date visibility, seconds visibility, and 12/24-hour format.
- Calendar: selected-day detail visibility.
- Weather: selected city, temperature unit, wind-speed unit, and enabled state.

Weather's canonical enabled setting is `settings.weather.enabled`; the registry maintains the compatibility mirror at `settings.widgets.weather.enabled`. Do not change this shape without a migration and backup-compatibility review.

## Google Search widget settings

Google Search enablement is stored at `settings.widgets.googleSearch.enabled` and normalized by the Widget Settings Registry. The default is enabled for existing profiles missing this setting. The query is transient and is not synchronized or included in backups. This setting is independent of the local Links-panel filter.

## 5. Backup format and restore semantics

Backup implementation: `js/backup-manager.js`.

- Export format: JSON.
- Supported formats: version 1 (legacy), version 2, and version 3.
- Version 2 contains cached automatic and custom icon images. Version 3 additionally contains the optional custom dashboard background image (PNG, JPEG, or WebP; maximum 5 MiB).
- Import validation covers format version, size, groups, unique IDs, link fields, group references, URL schemes, order values, and theme and background-image payload.
- The browser File size is checked before reading the complete text; a post-read guard is also applied.
- Restore replaces the current dashboard dataset. It does not merge records from two backups.

### Safe migration procedure

1. Export a backup from each profile/device that contains data to preserve.
2. Keep the original JSON files unchanged.
3. Compare backups before choosing which dataset to restore.
4. Install the target extension identity/version.
5. Import one selected backup.
6. Verify shortcut count, groups, settings, and representative icons.
7. Keep the source backups until all required devices are checked.

Do not import multiple backups expecting automatic merging.

## 6. Recovery boundaries

The storage layer includes quota checks and generation cleanup/recovery behavior. These mechanisms reduce some partial-write risks but do not establish distributed consistency across devices.

Restore spans Chrome Storage and local IndexedDB. Treat failures at either persistence boundary as a recovery concern. The production hardening register tracks additional failure-injection work; see [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md).

## 7. Change requirements

Any change to persisted keys, generation metadata, chunk format, IndexedDB schema, icon ownership, or backup versions must include:
- a documented compatibility/migration decision;
- regression tests for old and new data;
- a recovery/rollback strategy;
- updated storage tables and backup documentation.
