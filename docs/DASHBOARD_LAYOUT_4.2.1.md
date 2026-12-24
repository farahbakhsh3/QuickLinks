# Dashboard layout — QuickLinks 4.2.1

## Desktop structure
The dashboard uses a two-column layout beneath the top bar:
- Left column: clock, Jalali calendar, and weather widgets in the utility rail.
- Right column: Google Search first, followed by the Links panel.
- Google Search and Links are direct children of the same main column and stretch to the same available width.

The dashboard keeps a 16px top margin from the QuickLinks header. The main column uses a 16px vertical gap between Google Search and Links.

## Google Search field
The multicolor Google mark was initially placed inside the search field in the 4.2.1 implementation. In the final 4.2.2 layout it is placed beside the Persian «جستجوی گوگل» heading, on its right in RTL; it is no longer inside the input. The field contains query entry and the submit control. Enter and submit-button behavior, current-tab navigation, query encoding, and independent widget enablement are unchanged.

For the final heading and branding behavior, see [Google Search heading — 4.2.2](GOOGLE_SEARCH_HEADING_4.2.2.md).

## Responsive behavior
At widths of 760px and below, the utility rail and main column stack vertically. The utility widgets use a two-column grid where space permits and a single column on narrow phones. Google Search and Links remain full-width within their shared main column.

## Implementation and verification
- Structure: `newtab.html`
- Layout and responsive rules: `newtab.css`
- Architecture assertions: `tests/architecture.test.js`
- Release metadata assertions: `tests/release-audit.test.js`

Run `npm test`, `npm run test:browser`, and `npm run test:release`. Automated tests do not replace manual viewport checks in Chrome.
