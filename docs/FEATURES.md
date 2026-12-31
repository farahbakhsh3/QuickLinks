# Feature guide

> **Source baseline:** QuickLinks 5.4.0 (release candidate; publication pending). This guide describes the current `main` implementation, not a published v5.3.8 release.

This is the canonical user-facing behavior guide. Storage details belong in [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md).

## Dashboard

The New Tab page is Persian-first and right-to-left. It includes a header, Google Search panel, shortcut Links panel, and utility rail for clock, Jalali calendar, and optional weather. The layout adapts to narrow viewports.

## Status footer

A compact status row appears at the bottom of the Links panel, after the shortcut grid. It shows the currently visible shortcut count, explains that supported link information is synchronized through Chrome Sync, and displays the installed extension version from the manifest. The row remains in normal page flow and scrolls with the panel. Its opaque theme surface is independent of custom dashboard background colors and images; on narrow screens, its contents may wrap.

## Shortcuts

- Add a shortcut from the add tile.
- Enter an HTTP/HTTPS address. A bare domain is normalized to HTTPS when the URL field loses focus.
- Title and favicon retrieval run asynchronously after a valid URL is entered.
- Save is disabled while metadata requests are pending. If title retrieval fails, enter a title manually.
- Choose an automatic, default, or uploaded icon and assign a group.
- Open shortcuts in the current tab and reorder them by drag and drop.
- Delete a shortcut and use the five-second Undo notification when available.

## Shortcut context menu

Right-click an existing shortcut card, or focus it and press Shift+F10 / the Context Menu key.

- **Open in current tab:** navigate the active New Tab page to the shortcut.
- **Open in new tab:** open the shortcut separately without navigating the dashboard tab.
- **Edit:** open the existing shortcut editor.
- **Copy address:** copy the stored URL and display feedback.
- **Delete:** run the standard delete/Undo workflow.

The menu stays within the viewport, supports keyboard navigation, closes on Escape/outside interaction/window blur, and returns focus to the card when appropriate. The native browser menu is suppressed only on an existing shortcut card.

## Groups

- All groups is a filter, not a stored group.
- General is built in and cannot be renamed or deleted.
- Up to seven custom groups are supported.
- Names must be non-empty and unique.
- Renaming preserves group IDs and shortcut assignments.
- Deleting a custom group moves its shortcuts to General; Undo restores the group and affected assignments.

## Google Search

The separate Google Search widget submits on Enter or button activation to Google's results page in the current tab. Queries are trimmed and URL-encoded; empty queries are ignored. Its enable/disable setting is independent of the Links-panel local shortcut filter.

## Appearance

The **ظاهر برنامه** category contains the Light, Dark, or System theme selector and the accent-color presets. It does not own dashboard background controls.

## Background

The dedicated **پس‌زمینه** category follows Appearance in Global Settings. It owns all dashboard background controls:
- Default background
- Solid color, including theme-specific presets
- All 74 bundled preset artworks (62 JPG photographs and 12 SVG illustrations) from Nature, Abstract, Architecture, and Minimal categories
- Local image
- Image fit: Cover, Contain, Stretch, Original size, Fit width, Fit height, and Tile
- Optional visibility of the selected background behind the Links panel

Theme and background selection are independent; switching theme should not overwrite the selected background color. Custom image bytes remain local to the browser profile and are included only in supported backup exports.

## Clock and calendar

The clock displays local time and Jalali date. Clock preferences include date/seconds visibility and 12/24-hour formatting. The calendar uses a Saturday-first Jalali month grid, month navigation, selected-day details, and bundled calendar data with source attribution.

## Weather

Weather is optional and can be configured from widget settings. Users can select a city and temperature/wind units. Weather/geocoding depend on external network services and may be unavailable in restricted networks. Forecast cache is local; QuickLinks does not request browser geolocation.

## Backup and restore

The JSON exporter produces v3 backups. The importer retains v1 and v2 compatibility. Version 3 can include custom dashboard background image bytes. Import validates the file and asks for confirmation.

**Restore replaces the current dashboard dataset; it is not a merge.** Export current data before importing if it may be needed later. Custom icon/background image bytes do not sync automatically but supported assets can be included in backups.

## Limitations

Chrome Sync propagation is asynchronous and subject to quotas. Cross-device concurrent edits are not guaranteed to merge without conflict. Custom image blobs are profile-local until exported. Metadata and weather features require network access. Automated browser tests do not replace manual device and assistive-technology verification.
