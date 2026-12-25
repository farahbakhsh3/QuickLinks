# Testing and verification

> **Documentation baseline:** QuickLinks 4.3.3 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

Post-merge verification: GitHub Actions run [#51603597182](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51603597182) passed all three jobs (unit, Chromium browser, release integrity) on merge commit `09277ca44d1b0f2dd3351d34a8dbe8e5c02594a1`. This verifies the merged `main` snapshot; it is not a substitute for the manual checks listed below.

## 1. Test strategy

QuickLinks has three automated validation layers:
1. Node.js unit and architecture tests.
2. Chromium browser integration, user-flow, accessibility, and performance tests.
3. Release-integrity tests.

The test commands and CI workflow are defined in `package.json` and `.github/workflows/tests.yml`. CI uses Node.js 22. Browser CI installs Playwright Chromium and runs under a virtual display.

## 2. Commands

```bash
# Install development-only dependencies
npm ci

# Unit, component, and architecture tests
npm test

# Chromium extension/browser tests
npm run test:browser

# Release metadata and integrity checks
npm run test:release

# All three suites in sequence
npm run test:all

# Optional focused suites
npm run test:accessibility
npm run test:performance
```

The extension itself does not require npm dependencies to run. `npm ci` is for the test toolchain.

## 3. Test inventory

| Area | Test files | What the suite covers |
| --- | --- | --- |
| Architecture and wiring | `tests/architecture.test.js` | Source structure and key runtime contracts |
| Core storage, links, backup, metadata | `tests/core.test.js` | Core validation and persistence behavior |
| Dashboard backgrounds | `tests/background.test.js` | Image validation, size/dimension limits, settings wiring, and backup v3 icon/color compatibility |
| Reliability regressions | `tests/reliability.test.js` | Targeted race/failure regressions |
| Settings | `tests/settings.test.js` | Normalization, draft, registry, Save/Cancel behavior |
| Google Search | `tests/google-search.test.js` | Query encoding, empty input, same-tab navigation, event binding |
| Calendar | `tests/calendar.test.js` | Date/data validation and calendar behavior |
| Weather | `tests/weather.test.js` | API normalization, city search, cache, rendering |
| Browser accessibility | `tests/browser/accessibility.audit.test.js` | Automated axe checks in Chromium |
| Browser integration | `tests/browser/extension.integration.test.js` | Extension loading and integration checks |
| Browser user flows | `tests/browser/user-flows.test.js` | User-facing interactions, shortcut context-menu actions, tab navigation, keyboard operation, dashboard image selection, all seven image-fit modes and their preview styles, fit persistence after reload, solid-color preset selection, theme switching without color overwrite, Links-panel background visibility in all three modes and persistence after reload, background persistence, and v3 backup/restore flows |
| Browser performance | `tests/browser/performance.benchmark.test.js` | Repeatable browser performance measurements |
| Release integrity | `tests/release-audit.test.js` | Release metadata and repository invariants |

A test file name is not a guarantee of complete coverage. Read the assertions and fixtures to determine the exact scenarios tested.

### Dashboard background regression coverage

`tests/background.test.js` covers default/color/image preference normalization, PNG/JPEG/WebP and 5 MiB limits, decoded dimensions, settings/backup wiring, preservation of v2 icon data in v3 backups, and immutable theme-specific preset catalogs. Chromium user-flow tests exercise the image picker, local persistence after reload, v3 restore of both solid-color and image backgrounds, the light/dark preset selection flow, and Links-panel background painting toggle in default, color, and image modes with persisted preference after reload. They verify that changing the theme swaps the available palette without changing the currently selected background color. The CI run for this branch must pass these tests before merge.

### Shortcut context-menu regression coverage

`tests/browser/user-flows.test.js` exercises right-click activation, the complete menu item set, keyboard invocation and navigation, focus restoration, copy feedback, edit-dialog integration, delete/Undo recovery, and current-tab versus new-tab navigation. These tests run in Chromium as part of `npm run test:browser`.

The browser suite does not replace manual checks with a physical mouse, keyboard, screen reader, or touch device. In particular, validate native context-menu behavior, focus visibility, and touch interactions on supported real-world devices before treating the accessibility review as complete.

## 4. CI workflow

`.github/workflows/tests.yml` defines three jobs:
- `unit`: runs `npm test`;
- `browser`: installs development dependencies and Chromium, then runs `npm run test:browser`;
- `release`: runs `npm run test:release`.

The workflow triggers on pushes and pull requests. A green run means these automated jobs passed for that workflow revision. It does not prove that every external website, Chrome Sync profile, operating system, or physical device behaves correctly.

## 5. Manual verification boundaries

The following checks require real Chrome profiles or human interaction and must not be inferred from Node CI alone:
- Chrome Sync behavior across two independent profiles/devices, including concurrent edits and delayed propagation.
- Permission prompt and website metadata retrieval on representative public, private, redirected, and unavailable sites.
- Backup/restore interruption and recovery across Chrome Storage and IndexedDB.
- Keyboard-only navigation, focus restoration, and screen-reader announcements.
- Performance and memory behavior on representative lower-powered hardware.
- Manual installation and migration between different extension IDs.

Record the Chrome version, operating system, profile setup, exact steps, observed result, and date when reporting manual verification.

## 6. Reporting test results

A valid test report identifies:
- commit SHA or PR head tested;
- command or manual procedure;
- pass/fail result;
- environment (Node, Chrome, OS, device where relevant);
- skipped or unavailable checks;
- known limitations.

Never report a test as passed if it was not run on the exact code under review. Never equate automated accessibility checks with a complete accessibility audit.
