# Status Footer — QuickLinks 5.1.0

## Purpose

The status footer consolidates three low-priority pieces of dashboard information without competing with the shortcut cards:

- The number of shortcuts currently visible after the active group and search filters.
- The informational message: «اطلاعات لینک‌ها با Chrome Sync همگام می‌شوند.»
- The installed extension version, read from the Manifest at runtime.

## Placement and behavior

- The footer is nested inside `.links-panel`, immediately after `#linksArea`.
- It participates in normal document flow. It is neither fixed nor sticky and scrolls with the Links panel.
- It spans the panel's inner width, extending to the panel's lower edge.
- Desktop presentation centers the three items on one row. On narrow viewports, flex wrapping is allowed rather than forcing overflow or clipping.
- The count continues to represent the currently visible result set, not necessarily the total number of saved shortcuts.

## Appearance

- Use `--surface2` as an opaque footer surface and `--line` for the subtle top divider.
- Use `--muted` for secondary text.
- Do not sample colors from, blend with, or become transparent over the custom dashboard background.
- The same semantic tokens adapt to Light and Dark themes. Custom solid-color and image backgrounds remain visually behind the panel and cannot reduce footer contrast.
- Keep the footer compact (approximately 36px minimum height), with 11px text, centered alignment, and responsive wrapping.
- Do not use `position: fixed` or `position: sticky`.

## Data and synchronization semantics

The Chrome Sync sentence is a capability explanation, not a live synchronization indicator. It must not be presented with a green success icon or imply that a write or cross-device propagation has just completed. Chrome Sync remains asynchronous and subject to browser quotas and propagation behavior.

The displayed version is obtained from `chrome.runtime.getManifest().version`; do not hardcode a version string in the HTML.

## Verification

The architecture test checks that the footer follows the links grid inside the Links panel, contains all three information fields, uses the theme surface token, and does not declare fixed/sticky positioning. The release-integrity test checks alignment of Manifest, package, and lockfile versions.
