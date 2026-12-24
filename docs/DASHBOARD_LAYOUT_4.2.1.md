# Dashboard layout — QuickLinks 4.2.1

## Desktop structure
The dashboard uses a two-column layout beneath the top bar:
- Left column: clock, Jalali calendar, and weather widgets in the utility rail.
- Right column: Google Search first, followed by the Links panel.
- Google Search and Links are direct children of the same main column and stretch to the same available width.

The dashboard keeps a 16px top margin from the QuickLinks header. The main column uses a 16px vertical gap between Google Search and Links.

## Google Search field
The multicolor Google mark is embedded inside the search field at its right edge (RTL layout). The search input and submit button remain in the same form. Enter and submit-button behavior, current-tab navigation, query encoding, and independent widget enablement are unchanged.

## Responsive behavior
At widths of 760px and below, the utility rail and main column stack vertically. The utility widgets use a two-column grid where space permits and a single column on narrow phones. Google Search and Links remain full-width within their shared main column.

## Implementation and verification
- Structure: `newtab.html`
- Layout and responsive rules: `newtab.css`
- Architecture assertions: `tests/architecture.test.js`
- Release metadata assertions: `tests/release-audit.test.js`

Run `npm test`, `npm run test:browser`, and `npm run test:release`. Automated tests do not replace manual viewport checks in Chrome.
