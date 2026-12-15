# Widget Settings Architecture

## Purpose

QuickLinks uses one consistent settings architecture for all dashboard widgets. Each widget owns its preference fields and settings UI, while the application owns navigation, draft state, persistence, and visibility.

## Registry contract

The central registry is js/widget-settings-registry.js. Each widget definition provides:
- id: stable, unique identifier.
- title and description: user-facing labels.
- icon: compact identity glyph for the Global Settings row.
- settingsPanelId: ID of the widget's in-dialog settings view.
- enabledPath: path to its enabled flag in the normalized settings object.

To add a widget, add its definition to the registry, add its dashboard card and settings view, and connect its rendering/update lifecycle. Do not add widget-specific branching to the generic dialog navigation.

## User interface rules

1. Every dashboard widget exposes a settings gear with the shared widget-settings-btn class, a descriptive title, and an aria-label.
2. Every widget row in Global Settings exposes an independent enable/disable checkbox and a settings gear.
3. The dashboard gear and Global Settings gear must open the same settings view.
4. Widget settings are rendered inside globalSettingsDialog. Do not create a nested dialog or close the parent dialog when changing views.
5. The Back action returns to the widget list without discarding the draft.
6. The Global Settings Save action is the single persistence boundary for appearance and widget settings. Cancel discards the draft.
7. Disabling a widget changes visibility only. It must not delete that widget's preferences.

## State and persistence

- SettingsManager.normalize() normalizes legacy and current settings.
- settingsDraft is the editable in-memory draft while the dialog is open.
- commitUpdate() persists the complete normalized settings object through the existing transactional storage path.
- Weather settings are collected from widget-owned controls and merged into the same draft; the weather module does not write to Chrome Storage directly.
- The current compatibility shape is retained: clock and calendar preferences live under settings.widgets, while weather-specific preferences remain under settings.weather. The weather enabled flag is mirrored at settings.widgets.weather.enabled for compatibility.
- No backup format change is required for this release.

## Widget responsibilities

| Widget | Dedicated preferences | Apply behavior |
| --- | --- | --- |
| Clock | Jalali date visibility, seconds visibility, 12/24-hour cycle | CalendarWidget reads normalized clock settings through its existing clock settings provider. |
| Calendar | Selected-day detail visibility | CalendarWidget.refreshSettings() updates the calendar presentation. |
| Weather | Selected city, temperature unit, wind-speed unit | WeatherWidget.applySettings() updates the weather configuration and refreshes forecast data when its location or units change. |

## Adding a future widget

1. Add a stable registry entry and a unique settings panel ID.
2. Add an enabled flag with a safe default in SettingsManager.normalize().
3. Add the dashboard widget and its gear button.
4. Add its settings panel inside Global Settings.
5. Implement a widget-owned settings read/collect/apply API; do not persist outside the shared save path.
6. Add tests for visibility, draft preservation, settings navigation, persistence, and legacy defaults.
7. Update README and CHANGELOG with the user-facing behavior and compatibility impact.

## Accessibility and responsive behavior

- Gear buttons must be keyboard-focusable and have accessible names.
- Hover, focus, and active states must be visible in both themes.
- Settings views must remain usable without hover and fit narrow screens.
- Keep labels associated with controls and status feedback announced through live regions.

## Version 2.1.0 implementation notes

- Added WidgetSettingsRegistry and registry-driven widget rows.
- Added clock, calendar, and weather settings views inside the existing dialog.
- Replaced the standalone weather dialog with draft-based settings collection.
- Added shared dashboard and Global Settings gear entry points.
