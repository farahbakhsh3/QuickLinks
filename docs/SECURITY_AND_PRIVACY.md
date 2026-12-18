# Security and privacy

> **Documentation baseline:** QuickLinks 4.0.0 release candidate. This guide describes the current candidate source, not a published release.

> **Documentation baseline:** QuickLinks 4.0.0 release candidate. This guide describes the current candidate source, not a published release.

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

## 5. Weather and calendar providers

- Weather and geocoding use Open-Meteo endpoints through `js/weather/weather-api.js`.
- Calendar refresh is handled by `js/calendar/calendar-data-manager.js` and its configured upstream source.
- QuickLinks does not request browser geolocation. Weather city search sends the search text to the geocoding provider; forecast requests use the selected city's coordinates.
- Provider requests disclose the query or coordinates needed to return the requested data. No API key is embedded for Open-Meteo.

Provider availability, retention, and privacy policies are controlled by those providers, not by QuickLinks. Consult their policies before using the integrations.

## 6. Input validation and rendering

- Shortcut URLs are restricted to absolute HTTP(S) URLs and reject embedded credentials.
- Backup imports are size-limited and structurally validated before application.
- Dynamic user-controlled text must be rendered with safe DOM APIs or escaped at the HTML boundary.
- Avoid inserting website-provided strings as raw HTML.
- Keep all network response parsing bounded and validate data before it reaches UI or storage.

Relevant implementation and tests: `js/site-title.js`, `js/backup-manager.js`, `newtab.js`, `tests/core.test.js`, `tests/reliability.test.js`, and `tests/calendar.test.js`.

## 7. Data handling

Chrome Sync stores supported dashboard metadata under the user's Chrome account. Icon image blobs, weather forecast cache, and calendar refresh cache are local to the profile. JSON backups may contain personal shortcut URLs, titles, settings, and icon data; treat exported backups as sensitive user files.

The extension does not include telemetry or an application server in the current repository implementation. This statement should be rechecked if analytics, remote services, or a backend are introduced.

## 8. Security review requirements

Any change involving host permissions, external URLs, redirects, HTML parsing, image formats, backup import, CSP, or storage migration must:
1. identify the input and trust boundary;
2. document the data sent and the recipient;
3. include bounded resource/time behavior;
4. add regression tests for rejected and adversarial input;
5. state manual verification limits;
6. update this document when the policy changes.

For known open hardening questions, see [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md).
