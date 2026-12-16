# QuickLinks 3.5 — Final Quality and Release Audit

## Audit scope

This final 3.x audit consolidates security, reliability, browser behavior, performance measurement, accessibility automation, documentation, and release metadata.

## Automated release gates

The repository test suite now includes:

- Existing Node.js regression tests for URL validation, backup import, Chrome Sync generation integrity, settings lifecycle, weather race handling, calendar validation, and safe rendering.
- Chromium extension integration tests for startup, Settings Save/Cancel, reload persistence, and keyboard dialog behavior.
- A repeatable 500/1,000/2,000 shortcut rendering benchmark with machine-readable timing and DOM-node output.
- axe-core WCAG 2.1 A/AA scans for the dashboard and Global Settings dialog, plus semantic calendar-grid and arrow-key navigation regression checks.
- Release metadata checks for Manifest V3, synchronized package/extension versions, packaged local scripts, CSP restrictions, host permission scope, and absence of runtime npm dependencies.

Run all automated checks with:

```bash
npm run test:all
```

The CI workflow runs unit tests, Chromium browser tests, and release-integrity checks in separate jobs. The Chromium suite includes the performance and accessibility audit files.

## Release-readiness matrix

| Area | Evidence | Status |
|---|---|---|
| 3.0 URL/input security hardening | Regression tests and security documentation; PR #24 | Merged into `main`; automated validation green |
| 3.1 behavioral reliability | Targeted behavioral regressions; PR #25 | Merged into `main`; automated validation green |
| 3.2 browser integration | Playwright Chromium tests; PR #26 | Merged; unit and browser CI passed |
| 3.2 cross-profile Chrome Sync | Two signed-in Chrome profiles | Manual verification still required |
| 3.3 rendering performance | 500/1,000/2,000-card Chromium benchmark; PR #27 | Merged; benchmark job passed; device profiling remains |
| 3.3 memory/leak profiling | Chrome DevTools heap snapshots and listener inspection | Manual verification still required |
| 3.4 accessibility automation | axe-core dashboard/settings scans and calendar keyboard regressions; PR #28 | Merged; browser CI passed |
| 3.4 assistive technology | Screen reader, full keyboard, contrast, zoom/reflow | Manual verification still required |
| 3.5 release integrity | Manifest/CSP/permission/dependency checks; PR #29 | Merged; release CI passed |
| Current integration | All PRs #24–#29 merged in dependency order | Current `main` workflow [#49837893444](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49837893444): unit, browser, and release jobs passed |

The 3.x quality-engineering work is integrated into `main`. It does not change the stable extension version (2.2.0) and does not mean that all manual release checks have been completed.

## Manual sign-off checklist

Do not mark 3.x release-ready until the following are completed on supported Chrome installations:

- [ ] Verify Chrome Sync across two independent profiles signed into the intended Google account.
- [ ] Verify recovery after a real network interruption and a Sync quota failure.
- [ ] Verify host-permission prompts and title/favicon retrieval on representative external domains.
- [ ] Capture DevTools performance traces and heap snapshots for large dashboards.
- [ ] Review benchmark trends across repeated runs; set thresholds only after a stable baseline exists.
- [ ] Complete keyboard-only traversal of all dialogs, widgets, calendar controls, and drag/drop alternatives.
- [ ] Complete screen-reader checks and contrast/zoom/reflow checks.
- [ ] Review every axe-core violation and record accepted exceptions with rationale.
- [ ] Confirm the full CI matrix is green on the final head commit.
- [x] Merge PRs #24–#29 in dependency order using regular merge commits.

## Merge and release policy

The 3.x branches were intentionally stacked and have now been merged in order: PR #24 (3.0), #25 (3.1), #26 (3.2), #27 (3.3), #28 (3.4), and #29 (3.5). All six PRs are closed as merged. This work does not publish a release or change the stable extension version; version changes require a separate release decision after the outstanding manual sign-off checks are complete.
