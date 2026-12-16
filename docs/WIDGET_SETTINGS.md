# Widget Settings Architecture

## Purpose

QuickLinks uses a shared lifecycle contract for dashboard widgets. Each widget owns its settings schema and widget-specific behavior. The application owns the common dialog, navigation, draft lifetime, persistence boundary, and error feedback.

The implementation remains plain JavaScript. This is a lightweight registry, not a general-purpose plugin framework.

## Registry contract

The central registry is `js/widget-settings-registry.js`. Each definition provides:

| Member | Responsibility |
| --- | --- |
| `id` | Stable, unique widget identifier. |
| `title`, `description`, `icon` | User-facing identity in Global Settings. |
| `elementId` | Dashboard widget root element. |
| `settingsPanelId` | Dedicated view inside the shared settings dialog. |
| `settingsPath` | Canonical path to widget preferences. |
| `enabledPath` | Canonical path to the enabled flag. |
| `getDefaults()` | Safe defaults for the widget. |
| `normalizeSettings(value)` | Widget-specific validation and normalization. |
| `renderSettings(settings)` | Populate the widget's settings controls from the draft. |
| `bindControls(bind)` | Register widget-owned controls through the common binding adapter. |
| `openSettings(settings, onChange)` | Enter the widget-specific settings view. |
| `applySettings(settings)` | Apply the current draft to the widget module. |
| `restoreSettings(settings)` | Restore the saved snapshot after Cancel. |

The registry also exposes shared helpers: `get()`, `list()`, `isEnabled()`, `setEnabled()`, `setWidgetSettings()`, `normalizeSettings()`, `renderSettings()`, `bindControls()`, `openSettings()`, `applySettings()`, and `restoreSettings()`.

## State and persistence

- `SettingsManager.normalize()` performs common theme/accent normalization and delegates widget-specific normalization to the registry.
- `settingsDraft` is the source of truth while Global Settings is open.
- UI controls emit changes into the draft. Save does not collect values from controls that may never have been initialized.
- Preview applies the draft to widget modules without persisting it.
- Cancel calls the registry restore lifecycle with the last committed settings snapshot.
- Save persists the complete normalized settings object through `commitUpdate()` and the existing transactional storage path.
- The dialog is made inert during asynchronous Save and restored in a `finally` block so a concurrent edit cannot be overwritten by the saved snapshot.
- Widget modules do not write settings directly to Chrome Storage.

## Compatibility and canonical paths

- Clock preferences are stored at `settings.widgets.clock`.
- Calendar preferences are stored at `settings.widgets.calendar`.
- Weather preferences remain at `settings.weather`.
- The canonical Weather enabled flag is `settings.weather.enabled`. The compatibility mirror `settings.widgets.weather.enabled` is maintained by registry normalization and the shared enablement helper.
- The persisted settings shape and backup format are unchanged in version 2.2.0.

## Widget responsibilities

| Widget | Preferences | Apply / restore behavior |
| --- | --- | --- |
| Clock | Date visibility, seconds visibility, 12/24-hour cycle | Clock settings provider reads the active draft. Calendar's shared refresh hook immediately refreshes the clock formatter. |
| Calendar | Selected-day detail visibility | `CalendarWidget.refreshSettings()` updates selected-day details and triggers immediate clock refresh. |
| Weather | Selected city, temperature unit, wind-speed unit, enabled state | `WeatherWidget.applySettings()` updates module state and refreshes forecast data when its effective configuration changes. |

## Adding a future widget

1. Add its dashboard root element and settings panel inside the existing Global Settings dialog.
2. Add a registry definition with defaults, normalization, paths, render/bind functions, entry point, apply, and restore behavior.
3. Keep its settings in the shared settings object; do not add an independent persistence path.
4. Use the shared registry helpers for enablement and settings updates.
5. Add tests for defaults, normalization, rendering, binding, navigation, preview, Save, Cancel, and legacy data.
6. Update README, CHANGELOG, and release history.

Adding a widget still requires its own dashboard markup and widget module. The contract removes duplicated lifecycle orchestration; it does not claim that a new widget can be added by changing only one registry entry.

## UI and accessibility rules

1. Every dashboard widget exposes a keyboard-focusable settings gear with an accessible name.
2. Every widget row exposes independent enable/disable and settings controls.
3. Dashboard and Global Settings gear buttons open the same in-dialog view.
4. Do not create nested dialogs or close the parent dialog when changing views.
5. Back returns to the widget overview without discarding the draft.
6. Save is the single persistence boundary; Cancel restores committed state.
7. Disabling a widget changes visibility only and does not delete preferences.
8. Keep labels associated with controls and announce status feedback through live regions.

## Version 2.2.0 implementation notes

- Make the shared draft the save source of truth for Weather preferences.
- Restore full Weather module state on Cancel.
- Read Clock and Calendar preview values from the active draft.
- Add immediate clock refresh for settings previews.
- Extend the registry with a lifecycle contract and delegate coordinator operations to it.
- Retain the existing storage shape and Weather enabled-state compatibility mirror.


## Current verification status

The widget settings lifecycle was implemented and stabilized in version 2.2.0. The 3.0.0 release candidate adds broader browser and accessibility automation without changing the persisted settings schema. The manifest/package metadata are aligned to 3.0.0. The latest `main` workflow [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841) passed all jobs. Cross-profile Sync and a complete manual accessibility audit remain open. Automated checks do not replace cross-profile Sync testing or a complete manual accessibility audit.
