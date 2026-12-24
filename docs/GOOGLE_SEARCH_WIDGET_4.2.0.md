# Google Search widget — QuickLinks 4.2.0

## Behavior
- A dedicated Google Search widget appears above dashboard content.
- Google branding identifies the destination; the submit control is embedded in the input.
- Enter and button submission navigate the current tab to Google results.
- Empty queries do nothing; Persian and reserved URL characters are encoded.
- The Links-panel search remains a separate local filter for saved shortcuts.

## Settings and persistence
The widget is registered as `googleSearch`. Its enabled flag is stored at `settings.widgets.googleSearch.enabled`; missing values default to enabled for backward compatibility. The existing Global Settings → Widgets list provides independent enable/disable control. The query is transient and is not synchronized or included in backups.

## Security and permissions
The destination origin is fixed to `https://www.google.com`. User input is only an encoded query parameter and cannot choose a host or URL scheme. Navigation uses `location.assign` in the current tab. No new manifest permission or remote script is required.

## Implementation and verification
Markup: `newtab.html`; styles: `newtab.css`; behavior: `js/google-search-widget.js`; enablement: `js/widget-settings-registry.js`; startup: `newtab.js`. Tests: `tests/google-search.test.js`, architecture, and release-integrity tests. Run `npm test`, `npm run test:browser`, and `npm run test:release`.
