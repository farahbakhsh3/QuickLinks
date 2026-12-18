# QuickLinks 3.4 — Accessibility and UX Reliability

## Automated audit

The Chromium browser job runs axe-core against two real extension states:

- The dashboard after initial load.
- The Global Settings dialog after opening it.
- The Jalali calendar grid, including its semantic week rows, grid cells, and arrow-key navigation.

The audit selects WCAG 2.0 and 2.1 Level A/AA rules. It emits machine-readable violation summaries and fails CI on critical-impact violations. Serious, moderate, and minor findings remain visible in the CI log and must be reviewed; a green run is not equivalent to a full WCAG conformance claim.

## Existing keyboard coverage

The browser integration suite also checks keyboard activation of the Settings button, Escape dismissal of the dialog, focus restoration to the invoking control, and arrow-key navigation within the Jalali calendar grid.

## Manual verification still required

A complete accessibility audit cannot be established from axe-core alone. The following require manual review with real assistive technology and supported browser configurations:

- Full Tab/Shift+Tab traversal and logical focus order across all dialogs and widget controls.
- Screen-reader announcements and accessible names for dynamic content, weather results, calendar grid cells, and feedback messages.
- Focus containment and restoration for every modal and nested view.
- Contrast verification for all eight accent colors in light and dark themes.
- Zoom/reflow at 200% and 400%, reduced-motion behavior, and high-contrast settings.
- Keyboard operation of drag-and-drop and custom calendar interactions.

## Acceptance criteria

- Automated WCAG 2.1 A/AA scans run against dashboard and Global Settings in Chromium.
- Critical-impact findings fail CI.
- Lower-impact findings are reported, not silently ignored.
- Manual assistive-technology checks are explicitly recorded as pending until executed.


## Integration and CI status

PR #28 was merged after PR #27. Its final workflow [#49836648385](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49836648385) passed the unit and browser jobs. Automated axe-core checks and calendar keyboard regressions are green, including in the final `main` workflow [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841); they do not establish full WCAG conformance. Screen-reader, complete keyboard, contrast, zoom, and reflow verification remain manual release gates.
