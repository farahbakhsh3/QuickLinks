# Shortcut context menu — QuickLinks 4.1.0

**Status:** Implemented on the 4.1.0 development branch  
**Published baseline:** v4.0.0  
**Scope:** Shortcut-card interaction in the New Tab dashboard

## Product behavior

Right-clicking an existing shortcut card opens one shared QuickLinks menu. The menu is not rendered separately inside every card.

| Action | Behavior |
| --- | --- |
| Open in current tab | Navigate the active dashboard tab to the stored shortcut URL. |
| Open in new tab | Create a new browser tab for the stored shortcut URL. Keep the dashboard tab unchanged. |
| Edit shortcut | Open the existing shortcut edit dialog for the selected shortcut ID. |
| Copy address | Copy the stored URL and display a success or failure notification. |
| Delete shortcut | Invoke the existing deletion transaction and five-second Undo flow. |

The existing primary left-click behavior remains unchanged: clicking a shortcut card opens it in the current tab. The existing card-level edit control also remains available.

## Interaction and dismissal

- The custom menu opens only when the event target belongs to an existing .link-card that is not the add-link tile.
- The native browser context menu is prevented only for that shortcut-card interaction. Other dashboard controls retain their native behavior.
- The menu uses fixed viewport positioning and clamps its coordinates to an 8px viewport margin.
- The menu closes after an action, an outside pointer interaction, Escape, or window blur.
- When dismissed with Escape, focus returns to the shortcut card that opened the menu.
- When the edit action is selected, focus is allowed to move into the existing edit dialog.

## Keyboard and accessibility

- Shortcut cards are keyboard-focusable named groups and expose an accessible label; their custom key handling supports Enter and Space activation without nesting the existing edit button inside another interactive role.
- Enter or Space on a focused card opens the shortcut in the current tab.
- Shift+F10 or the Context Menu key opens the context menu for the focused card.
- Arrow Up/Down move through menu items; Home/End move to the first/last item; Enter activates the focused item; Escape closes the menu.
- Menu actions are native buttons exposed with role=menuitem; the menu exposes role=menu and an accessible name.
- Focus-visible outlines are provided for shortcut cards and menu actions.

## Implementation boundaries

- newtab.html contains the single menu element and its scoped presentation rules.
- newtab.js delegates pointer and keyboard events from #linksArea, resolves the selected record by its stable ID, and owns menu visibility and focus.
- Current-tab navigation uses location.assign.
- New-tab navigation uses a user-initiated window.open call with the _blank target. The returned window's opener reference is immediately set to null to prevent reverse-tabnabbing. No new manifest permission is introduced.
- Editing calls the existing openEdit workflow.
- Deletion calls the existing deleteLink workflow, retaining its storage transaction and Undo/icon-restoration behavior.
- Copying prefers navigator.clipboard.writeText and falls back to a temporary local textarea with document.execCommand("copy") when Clipboard API access is unavailable.
- No URL is reconstructed, normalized, or sent to an external service by the menu. The stored HTTP(S) URL is used as-is.

## Automated verification

The Chromium tests in tests/browser/user-flows.test.js cover:

1. Right-click activation and the five expected actions.
2. Keyboard invocation, arrow navigation, Escape dismissal, and focus restoration.
3. Copy feedback.
4. Opening the existing edit dialog for the selected shortcut.
5. Deletion and restoration through the existing Undo action.
6. Opening a new tab without navigating the dashboard.
7. Opening the current tab when explicitly selected.

Run:

    npm ci
    npm run test:all

CI executes the unit, Chromium browser, and release-integrity jobs on the pull-request revision. A passing browser test is not a substitute for manual verification with a physical mouse, keyboard, screen reader, or touch device.

## Manual verification checklist

- [ ] Right-click each area of a shortcut card, including its icon and title.
- [ ] Confirm right-clicking the add-link tile, groups, search input, widgets, and page background does not open the shortcut menu.
- [ ] Confirm the menu stays within the viewport at all four screen corners and at a narrow window width.
- [ ] Verify both light and dark themes.
- [ ] Verify keyboard focus order and visible focus with keyboard only.
- [ ] Verify current-tab and new-tab navigation in a normal Chrome profile.
- [ ] Verify clipboard behavior under the browser's actual permission/security context.
- [ ] Verify touch behavior separately; long-press context-menu support is not claimed by this release.
- [ ] Verify screen-reader announcements and menu semantics with a supported screen reader.

## Known limitations

- The context menu is designed for desktop pointer and keyboard interaction. A dedicated long-press menu for touch screens is not included.
- Clipboard fallback behavior depends on browser support for the legacy execCommand("copy") API if Clipboard API access is denied.
- Automated CI cannot establish complete screen-reader or real-device accessibility.
