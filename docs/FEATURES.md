# Feature guide

> **Documentation baseline:** QuickLinks 4.3.3 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

This guide describes behavior exposed by the current dashboard markup and application code. It is the canonical user-facing feature reference; storage internals belong in [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md).

## Shortcuts

- Add a shortcut from the add tile at the end of the grid.
- Enter an HTTP or HTTPS website address. A bare domain is normalized by adding `https://` when the URL field loses focus.
- Title and favicon retrieval run asynchronously after URL entry. Saving remains disabled while the metadata requests are pending.
- Edit the retrieved title manually. If title retrieval fails, enter a title yourself.
- Choose a group and use an automatic, default, or uploaded icon.
- Open a shortcut in the current tab.
- Search shortcuts and reorder them with drag and drop.
- Delete a shortcut and use the five-second Undo notification to restore it.

Relevant code: `newtab.html`, `newtab.js`, `js/link-manager.js`, `js/site-title.js`, `js/icon-manager.js`, `js/drag-manager.js`.

## Shortcut context menu

Right-click an existing shortcut card to open the QuickLinks context menu. The menu provides:
- **Open in current tab:** navigate the active New Tab page to the shortcut URL.
- **Open in new tab:** create a browser tab for the shortcut without navigating the dashboard tab.
- **Edit shortcut:** open the existing edit dialog for that shortcut.
- **Copy address:** copy the stored HTTP(S) URL to the clipboard and show a status notification.
- **Delete shortcut:** use the existing deletion and five-second Undo behavior, including icon recovery when available.

The native browser context menu is suppressed only for an existing shortcut card. It is not suppressed on the add-link tile, groups, widgets, or other dashboard controls. The menu is positioned within the visible viewport and closes after an action, an outside pointer interaction, Escape, or window blur.

Keyboard users can focus a shortcut card and press **Shift+F10** or the **Context Menu** key. Arrow Up/Down and Home/End move between menu items; Enter activates the focused item; Escape closes the menu and returns focus to the originating card. Enter or Space on a focused card opens that shortcut in the current tab.

Implementation and verification details: [Shortcut context menu design and implementation](LINK_CONTEXT_MENU_4.1.0.md).

## Google Search

A dedicated Google Search widget titled «جستجوی گوگل», with the Google mark beside its heading, appears above dashboard content. Enter and button submission navigate the current tab to Google's results page. Queries are trimmed and URL-encoded; an empty query does nothing. Its independent enable/disable control appears in Global Settings → Widgets. Disabling it hides only Google Search. The existing Links-panel search remains a separate local filter and never submits to Google.

Relevant code: `js/google-search-widget.js`, `js/widget-settings-registry.js`, and `newtab.html`.

## Groups

- **All groups** is a filter, not a stored group.
- **General** is the built-in group and cannot be renamed or deleted.
- Up to seven custom groups can be created.
- Group names must be non-empty and unique.
- Renaming preserves the group ID and therefore existing shortcut assignments.
- Deleting a custom group moves its shortcuts to General. Undo restores the group and affected assignments.

Relevant code: `js/group-manager.js` and group UI handlers in `newtab.js`.

## Appearance and settings

Global Settings opens on Appearance. Users can select Light, Dark, or System mode and one of eight accent presets. The dashboard background is independent: use the default, a solid color, or a local PNG/JPEG/WebP image (maximum 5 MiB). Image backgrounds offer seven fit modes: Cover (crop to fill), Contain (show the full image), Stretch (fill both dimensions), Original size, Fit width, Fit height, and Tile (repeat). The selected mode is previewed in Appearance and persists with the background setting; older settings without a fit value default to Cover. A separate Appearance toggle is always available in all three background modes to reveal the selected dashboard background behind the Links panel; when disabled, the panel keeps its normal opaque surface. Older settings default this option to off. The image is local to the current Chrome profile; JSON backup version 3 includes it for transfer. Other dashboard panels and individual shortcut cards retain their normal readable surfaces. When Solid color is selected, eight curated presets are offered for the effective light or dark theme. Changing the theme changes the available palette but does not overwrite the current background color; a color from the other theme remains active as a custom color until the user chooses another preset or color.

The Widgets section controls Clock, Calendar, and Weather independently. Each widget has an enable/disable control and a settings view. Widget-specific settings open inside the same dialog. Changes are held in a shared draft; Save commits them, while Cancel discards them. Disabling a widget hides it; it does not delete its preferences.

Relevant code: `js/settings-manager.js`, `js/widget-settings-registry.js`, and the settings lifecycle in `newtab.js`.

## Clock and Jalali calendar

The clock displays local time and can show the Jalali date. Its settings control date visibility, seconds, and 12/24-hour format.

The calendar uses a Saturday-first month grid, Persian numerals, month navigation, day selection, current-day highlighting, and available holiday/event details. The repository bundles the 1405 dataset for offline use. The calendar can refresh supported data from its upstream source and validates refreshed data before accepting it. It does not invent future-year events.

Relevant code: `js/calendar/` and `data/calendar/`. Data attribution and licensing are in `data/calendar/ATTRIBUTION.md`.

## Weather

The optional weather widget displays current conditions and forecast information from Open-Meteo. Users select a city manually and can choose temperature and wind units. QuickLinks does not request browser geolocation.

Weather settings are synchronized as preferences. Forecast cache is local to the profile. Cached information may be displayed during a refresh or network outage; it should not be interpreted as a live observation if the provider is unavailable.

Relevant code: `js/weather/`. External request and privacy details are in [Security and privacy](SECURITY_AND_PRIVACY.md).

## Backup and restore

Users can export dashboard data as JSON and restore a previously exported backup. Supported backup formats include legacy versions 1 and 2 and version 3. Version 2 includes icon image data; version 3 also includes the optional dashboard background image. Restore validates image MIME type, decoded dimensions, and the 5 MiB per-background limit.

Restore is a **replacement**, not a merge. The import flow validates the file and presents a confirmation before replacing the current dashboard. Export a backup before importing if the existing state must be retained.

Relevant code: `js/backup-manager.js`, `js/storage.js`, and icon persistence in `js/icon-manager.js`.

## Known product boundaries

- Chrome Sync has quotas and asynchronous cross-profile propagation; QuickLinks cannot promise instantaneous or conflict-free multi-device synchronization.
- Icon image blobs are local and do not move between devices through Chrome Sync. Use JSON backup to transfer them.
- Website title and favicon retrieval can fail due to site behavior, network restrictions, redirects, or provider availability.
- Weather and refreshed calendar data depend on external providers.
- Import replaces the active dashboard dataset.
