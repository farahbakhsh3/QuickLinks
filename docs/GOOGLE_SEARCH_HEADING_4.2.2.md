# Google Search heading — QuickLinks 4.2.2

## UI behavior
- The widget title is Persian: «جستجوی گوگل».
- The multicolor Google mark appears immediately beside the title, on its right in the right-to-left layout.
- The Google mark is no longer inside the query input. The field remains dedicated to query text and the submit control.
- The explanatory hint is Persian and describes same-tab search behavior.

## Unchanged behavior
- Enter and submit-button actions navigate the current tab to `https://www.google.com/search` with an encoded query.
- Empty queries are ignored.
- The widget remains independently enabled/disabled in Global Settings.
- The dashboard two-column layout, equal-width Google and Links panels, utility rail, and responsive behavior are unchanged.

## Implementation and tests
- Markup: `newtab.html`
- Styling: `newtab.css`
- Architecture assertions: `tests/architecture.test.js`
- Release-integrity assertions: `tests/release-audit.test.js`

Run `npm test`, `npm run test:browser`, and `npm run test:release`.
