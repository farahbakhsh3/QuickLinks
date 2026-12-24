# Links-panel background visibility — v4.3.3

## Purpose

QuickLinks can optionally show the dashboard's selected solid color or image behind the Links panel instead of drawing the panel's normal opaque surface.

## User setting

Global Settings → Appearance contains **«نمایش پس‌زمینه انتخاب‌شده در باکس لینک‌ها»**. The checkbox remains available regardless of whether the dashboard background mode is Default, Solid color, or Image.

- Enabled: the Links panel background becomes transparent, revealing whatever dashboard background is currently active.
- Disabled: the Links panel retains its normal theme-aware surface.
- The setting affects the outer Links panel only; shortcut cards and their individual surfaces are unchanged.

## Persistence and compatibility

The preference is stored as `settings.background.showOnLinksPanel`, alongside the existing background mode, color, image ID, and fit preference. It is synchronized through the existing Chrome Storage settings path and is included in existing JSON backups as part of the settings object. No backup format change or new permission is required.

Settings created before v4.3.3, or values that are missing or not Boolean, normalize to `false`. This preserves the existing opaque Links-panel appearance for existing users.

## Implementation

- `js/background-manager.js`: normalizes the Boolean preference and applies it to `document.documentElement.dataset.backgroundOnLinksPanel`.
- `newtab.js`: renders the checkbox from the settings draft, previews changes immediately, and persists the value through the existing Save/Cancel lifecycle.
- `newtab.css`: makes only `.links-panel` transparent when the root data attribute is enabled.

## Regression coverage

- `tests/background.test.js`: default, explicit true, and invalid-value normalization; settings UI wiring.
- `tests/browser/user-flows.test.js`: setting availability and transparent/opaque rendering in Default, Solid color, and Image modes, plus persistence after reload.
