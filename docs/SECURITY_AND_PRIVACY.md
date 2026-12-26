# Security and privacy

> **Documentation baseline:** QuickLinks 5.0.8 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

## 1. Security model

QuickLinks is a client-side Chrome extension. It has no application backend. Dashboard records are stored through Chrome Storage and IndexedDB. Some features make direct requests to external websites or data providers.

The primary trust boundaries are:
- user-entered URLs and imported backup files;
- HTML and icon resources returned by arbitrary websites;
- external weather and calendar providers;
- browser storage and extension permissions;
- dynamic content rendered into the dashboard.

This document describes current controls and remaining limitations. It is not a security certification or penetration-test report.

## 2. Manifest permissions

`manifest.json` declares:
- `storage` permission for Chrome storage APIs;
- `http://*/*` and `https://*/*` host permissions for automatic website title/favicon retrieval.

The host permissions are broad. They allow the extension's metadata feature to work for arbitrary user-entered HTTP(S) sites without asking for a separate site grant each time. This is a deliberate product trade-off with a meaningful privacy/security cost. Review the permission prompt before installing.

The extension CSP restricts scripts to the extension's own origin and disallows object content. The current image/connect policies permit HTTP(S) resources for the product's network features. Do not loosen CSP or add permissions without a threat and compatibility review.

## 3. Website metadata requests

The site-title implementation in `js/site-title.js` validates URL syntax and permits HTTP(S), rejects embedded username/password credentials, omits request credentials, uses bounded connection/body timeouts, limits streamed response size, and checks response content type before parsing HTML metadata.

Requests may follow redirects. Validation of the initial URL alone does not establish that every redirect destination is safe. Redirects to local/private destinations, DNS rebinding, and unusual IP representations remain explicit hardening test areas. The current implementation should not be described as a complete SSRF or network-egress defense.

The title is extracted locally in the extension; QuickLinks does not intentionally send fetched page HTML to a third-party title service. Website requests can still reveal the requested URL and the user's network address to the destination site.

## 4. Favicon handling

Favicon discovery and retrieval are implemented in `js/icon-manager.js`. The resolver can inspect website-declared icon URLs and use fallback sources. Favicon response handling applies size limits and asynchronous processing. Cached image blobs are stored locally in IndexedDB.

A favicon is untrusted remote content. Keep accepted image types and byte limits constrained, and avoid rendering remote SVG as active document content. Any change to accepted formats or URL resolution requires security regression tests.

## 5. Custom dashboard background images\n\nThe user-selected background image is processed locally; QuickLinks does not upload it to a service. `js/background-manager.js` accepts PNG, JPEG, and WebP files up to 5 MiB, decodes the image before storage, and rejects zero/invalid dimensions, either dimension above 12,000 pixels, or more than 40 megapixels. Image bytes are stored in the profile-local `quicklinks-backgrounds` IndexedDB database. They are not synchronized through Chrome Sync.\n\nThe Links-panel visibility preference is ordinary settings metadata synchronized through Chrome Storage; enabling it changes only the panel's CSS background and does not upload, copy, or otherwise transform the selected image. Version 3 JSON backups embed the selected background image as a data URL so it can be transferred between profiles. Treat backup files as sensitive user files. Import validates the data URL, MIME type, byte limit, and decoded dimensions before storing the image. The backup file itself has a separate overall size limit.\n\n## 6. Weather and calendar providers

- Weather and geocoding use Open-Meteo endpoints through `js/weather/weather-api.js`.
- Calendar refresh is handled by `js/calendar/calendar-data-manager.js` and its configured upstream source.
- QuickLinks does not request browser geolocation. Weather city search sends the search text to the geocoding provider; forecast requests use the selected city's coordinates.
- Provider requests disclose the query or coordinates needed to return the requested data. No API key is embedded for Open-Meteo.

Provider availability, retention, and privacy policies are controlled by those providers, not by QuickLinks. Consult their policies before using the integrations.

## 7. Input validation and rendering

- Shortcut URLs are restricted to absolute HTTP(S) URLs and reject embedded credentials.
- Backup imports are size-limited and structurally validated before application.
- Dynamic user-controlled text must be rendered with safe DOM APIs or escaped at the HTML boundary.
- Avoid inserting website-provided strings as raw HTML.
- Keep all network response parsing bounded and validate data before it reaches UI or storage.

Relevant implementation and tests: `js/site-title.js`, `js/background-manager.js`, `js/backup-manager.js`, `newtab.js`, `tests/background.test.js`, `tests/core.test.js`, `tests/reliability.test.js`, and `tests/calendar.test.js`.

## 8. Data handling

Chrome Sync stores supported dashboard metadata under the user's Chrome account. Icon image blobs, weather forecast cache, and calendar refresh cache are local to the profile. JSON backups may contain personal shortcut URLs, titles, settings, and icon data; treat exported backups as sensitive user files.

The extension does not include telemetry or an application server in the current repository implementation. This statement should be rechecked if analytics, remote services, or a backend are introduced.

## 9. Security review requirements

Any change involving host permissions, external URLs, redirects, HTML parsing, image formats, backup import, CSP, or storage migration must:
1. identify the input and trust boundary;
2. document the data sent and the recipient;
3. include bounded resource/time behavior;
4. add regression tests for rejected and adversarial input;
5. state manual verification limits;
6. update this document when the policy changes.

For known open hardening questions, see [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md).
