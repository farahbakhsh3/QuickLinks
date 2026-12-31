# Security and privacy

> **Source baseline:** QuickLinks 5.3.10 (release candidate; publication pending). This is an engineering description, not a penetration-test report or security certification.

## 1. Security model

QuickLinks is a client-side Chrome extension with no application backend. Dashboard data is stored in Chrome Storage and IndexedDB. Some features make requests to user-selected websites or external data providers.

Primary trust boundaries include user-entered HTTP/HTTPS URLs, remote HTML/images, imported JSON backups, browser storage, extension permissions, external network destinations, and DOM rendering of user-controlled or remote-derived text.

## 2. Permissions and authority

`manifest.json` declares:
- `storage` for Chrome storage APIs;
- `http://*/*` and `https://*/*` host permissions for automatic title/favicon retrieval.

These host permissions are broad. They support arbitrary HTTP/HTTPS metadata retrieval without a per-site grant, but materially expand the extension's network authority. This is a product trade-off, not a least-privilege permission set.

The extension page CSP currently sets `script-src 'self'`, `object-src 'self'`, and permits HTTP/HTTPS image and connection sources. `object-src 'self'` does **not** mean all object content is prohibited. Documentation must describe the actual directive, not overstate it.

## 3. Network data flows

| Feature | Data flow | Privacy/security note |
| --- | --- | --- |
| Website title | `js/site-title.js` fetches the entered HTTP/HTTPS URL | The destination can observe the request and network address. Redirect handling needs destination-aware review. |
| Favicon | `js/icon-manager.js` resolves site icons and fallback sources | The Google favicon fallback may receive the target domain/URL; this is a third-party request. |
| Weather/geocoding | `js/weather/weather-api.js` contacts external weather/location services | Query/city and request metadata are sent to the provider. |
| Calendar refresh | `js/calendar/calendar-data-manager.js` uses its configured upstream source | Refreshed data is validated/cached locally; see calendar attribution. |
| Custom background | Image is processed and stored locally | The background feature does not upload the selected image. |

QuickLinks does not request browser geolocation. Update this table when destinations or data flows change.

## 4. Website metadata retrieval

The site-title implementation validates URL syntax, permits HTTP/HTTPS, rejects embedded credentials, omits request credentials, applies connection/body timeouts, limits streamed response size, and checks content type before parsing HTML metadata.

Requests may follow redirects. Validating the initial URL alone does not establish that every redirect destination is safe. Redirects to local/private destinations, DNS rebinding, and unusual IP representations remain hardening areas. Do not claim complete SSRF protection or a complete network-egress defense.

## 5. Favicon handling

Favicon discovery/retrieval is implemented in `js/icon-manager.js`. Remote images are untrusted input. Keep accepted formats, response sizes, decoding, and storage bounded; avoid rendering remote SVG as active document content. Cached icon bytes are profile-local IndexedDB data; icon source metadata may be synchronized separately.

The fallback Google favicon service receives a request containing the requested domain/URL. This third-party disclosure is relevant even when no account data is intentionally sent.

## 6. Custom background images

The background manager accepts PNG, JPEG, and WebP files up to 5 MiB and validates decoded image dimensions/pixel limits before storage. Image bytes are stored in the profile-local `quicklinks-backgrounds` IndexedDB database and are not uploaded or synchronized by the background feature. Version 3 backups can include the selected image bytes; treat backup files as user data.

The Links-panel visibility preference is settings metadata. Enabling it changes presentation and does not upload the image.

## 7. Bundled background presets

The twelve built-in background illustrations are packaged SVG assets under `assets/backgrounds/`. The catalog in `assets/backgrounds/presets.json` is validated by `BackgroundManager` before preset data is used. Validation covers catalog structure, IDs, categories, asset paths, supported presentation values, and license metadata. Artwork is resolved through `chrome.runtime.getURL()`; the preset feature does not fetch artwork from a remote host, add a permission, or copy bundled SVG bytes into IndexedDB or Chrome Storage.

Catalog and artwork integrity tests check duplicate IDs/paths, allowed license metadata, safe SVG structure, offline-only references, and per-asset/total asset-size budgets. These automated checks reduce risk but do not replace review of new or changed SVG assets.

## 8. Backup and restore

Import validates supported JSON backup versions. Version 3 can contain a custom background image. Restore replaces the current dashboard dataset; it is not a merge. Export current data before importing an external or older backup.

Backups may contain shortcut URLs/titles, settings, icon data, and custom background bytes. Do not attach backups to public issue trackers.

## 9. DOM and lifecycle controls

Use text-oriented DOM APIs for untrusted strings; keep escaping centralized; guard asynchronous metadata/icon work against stale requests/renders; and release owned event listeners, timers, and preview object URLs during teardown. Preserve the script policy and do not introduce remote executable scripts.

## 10. Known limitations

The current repository does not establish complete protection against redirect-based local/private network access, DNS-rebinding resistance in every environment, cross-device atomic writes, third-party provider availability/privacy guarantees, or completion of penetration testing. See [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md) and [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md).
