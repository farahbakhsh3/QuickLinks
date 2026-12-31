# Testing and verification

> **Source baseline:** QuickLinks 5.4.0 (release candidate; publication pending)  
> **CI workflow:** `.github/workflows/tests.yml`  
> **Toolchain:** Node.js 22; Playwright Chromium for browser tests.

This document defines available automated checks and their limits. A command is not evidence that it passed; record results for the exact commit under review.

## 1. Setup

```bash
npm ci
```

The extension has no runtime npm dependencies. npm installs development-only test tooling, including Playwright and axe-core.

## 2. Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Unit, architecture, domain, settings, reliability, and background regression suites |
| `npm run test:browser` | Playwright Chromium browser/integration/user-flow tests |
| `npm run test:release` | Release metadata and repository integrity assertions |
| `npm run test:all` | Runs unit, browser, then release-integrity suites |
| `npm run test:accessibility` | Focused automated axe audit |
| `npm run test:performance` | Focused browser performance benchmarks |

Standard gate:

```bash
npm ci
npm run test:all
```

Optional focused checks:

```bash
npm run test:accessibility
npm run test:performance
```

## 3. Test inventory

| Area | Test file(s) | Main coverage |
| --- | --- | --- |
| Visual system | `tests/design-system.test.js` | Shared tokens, component adoption, focus and reduced-motion contracts |
| Shortcut cards | `tests/shortcut-card-design.test.js` and `tests/browser/user-flows.test.js` | Card layout contracts, icon/group hierarchy, responsive dimensions |
| Architecture/wiring | `tests/architecture.test.js` | Composition root, bootstrap boundary, script contracts, status-footer placement and theme surface |
| Background | `tests/background.test.js` | Custom-image validation/storage, preset catalog loading and path security, async apply/fallback, backup restore and dormant custom-image retention |
| Background preset catalog | `tests/background-catalog.test.js`, `tests/background.test.js` | All 74 packaged SVG/JPG assets, category coverage, duplicate-ID/path rejection, JPEG signatures, safe local paths, asset-appropriate license metadata, and per-file/total size budgets |
| Background backup round-trip | `tests/background.test.js`, `tests/browser/user-flows.test.js` | v3 export/import of a selected preset plus custom image bytes, unknown preset fallback, and cross-profile missing-image handling |
| Background settings navigation | `tests/architecture.test.js`, `tests/settings.test.js`, `tests/browser/user-flows.test.js` | Dedicated category visibility, settings navigation, draft preview and responsive interaction |
| Background preset gallery | `tests/browser/user-flows.test.js`, `tests/browser/accessibility.audit.test.js` | Category filtering, lazy local artwork loading, keyboard selection, mobile layout, WCAG automated audit, dark/light theme persistence, and Links-panel rendering |
| Core | `tests/core.test.js` | Storage, links, groups, backup, metadata workflows |
| Reliability | `tests/reliability.test.js` | Targeted failure/race regressions |
| Settings | `tests/settings.test.js` | Normalization, registry, drafts, preview, Save/Cancel |
| Google Search | `tests/google-search.test.js` | Query encoding, empty input, same-tab navigation |
| Calendar | `tests/calendar.test.js` | Jalali date/data normalization and calendar behavior |
| Weather | `tests/weather.test.js` | API normalization, city search, cache, widget behavior |
| Browser flows | `tests/browser/user-flows.test.js` and related tests | DOM interactions, settings, context menu, navigation, backup, responsive behavior |
| Browser integration | `tests/browser/extension.integration.test.js` | Browser/extension integration contracts |
| Accessibility | `tests/browser/accessibility.audit.test.js` | Automated axe checks in Chromium |
| Performance | `tests/browser/performance.benchmark.test.js` | Repeatable browser performance measurements |
| Release integrity | `tests/release-audit.test.js` | Version alignment, documentation presence, release invariants, and candidate-to-published metadata transition |

A test filename does not guarantee complete coverage. Inspect assertions and fixtures for the exact scenarios.

## 4. CI contract

The GitHub Actions workflow runs on pushes and pull requests and defines:
- **unit:** Node.js 22, then `npm test`.
- **browser:** Node.js 22, `npm ci`, Playwright Chromium installation, then `xvfb-run -a npm run test:browser`.
- **release:** Node.js 22, then `npm run test:release`.

The workflow cancels superseded runs for the same branch/event group. A cancelled/superseded run is not a pass. Inspect the run associated with the exact commit proposed for merge/release. Accessibility and performance commands are separate optional suites, not separate jobs in this workflow.

## 5. What automation does not prove

Unless separately executed and recorded, the suites do not prove manual testing across operating systems/Chrome versions, screen-reader and touch usability, low-memory real-device performance, two-profile Chrome Sync conflict behavior, recovery from every quota/crash/interrupted write, protection against every redirect/DNS-rebinding scenario, external provider availability, penetration-test completion, or security certification.

## 6. Verified candidate snapshot — 2026-12-31

The v5.3.0 source candidate was present on `main` at commit [`43e16d868f41e7634222968eb1196c1c2f5a9356`](https://github.com/farahbakhsh3/QuickLinks/commit/43e16d868f41e7634222968eb1196c1c2f5a9356). The push-triggered [workflow run #52951309034](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52951309034) completed successfully; its **unit**, **browser**, and **release** jobs all concluded `success`.

The final candidate-preparation PRs also have successful job-level evidence:
- [PR #68 workflow run #52949528252](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52949528252): unit, browser, and release jobs succeeded.
- [PR #69 workflow run #52950648220](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52950648220): unit, browser, and release jobs succeeded.
- [PR #70 workflow run #52951049890](https://github.com/farahbakhsh3/QuickLinks/actions/runs/52951049890): unit, browser, and release jobs succeeded.

These are historical results for the exact commits named by those runs, not a guarantee that a later commit will pass. The automated checks do not close the manual-verification gaps listed above. In particular, manual screen-reader, keyboard-only, and real-device visual review for the v5.3.0 candidate has not been independently completed.

## 7. Evidence to record

For each candidate, record branch, exact commit SHA, Node/npm/browser versions, exact commands, pass/fail/skip counts, exit codes, CI URL and job conclusions, manual environment/results, and known limitations. Never mark a test passed if it was not run or weaken meaningful assertions merely to make CI green.
