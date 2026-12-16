# QuickLinks 3.1 — Reliability and Behavioral Testing

## Purpose

This workstream improves confidence in existing behavior without adding product features or changing the persisted data format. It builds on the 3.0 security-hardening workstream. PR #25 was merged after PR #24, and both phases are now part of `main`.

## Baseline audit

The repository already had useful coverage. This workstream deliberately avoids duplicating it:

- `tests/core.test.js` already exercises Chrome Sync quota preflight, cleanup after a failed chunk write, and preservation of the previously active generation.
- `tests/settings.test.js` already exercises settings normalization, control binding, registry lifecycle methods, Save/Cancel wiring, and weather draft preservation. Several application-wiring checks are source assertions rather than browser interaction tests.
- `tests/weather.test.js` already covers API normalization, invalid coordinates, local cache behavior, and safe rendering.
- `tests/calendar.test.js` and `tests/core.test.js` cover calendar validation, response limits, timeout behavior, backup validation, and transactional storage behavior.

## Added regression coverage

`tests/reliability.test.js` adds two focused behavioral regressions, and the existing Sync pointer-failure test is strengthened:

1. **Widget settings binding:** invokes the registered control callbacks and asserts the resulting shared draft values. This verifies behavior rather than merely checking that a binding function name exists.
2. **Weather search sequencing:** starts two city searches, resolves the newer request first, then resolves the older request. The visible result must remain the newer query.
3. **Sync metadata commit failure:** the existing `tests/core.test.js` pointer-failure regression now also asserts that uncommitted generation chunks are removed while the previous generation remains readable.

The existing quota and partial-chunk-write tests remain in place.

## Test execution

The project uses Node.js's built-in test runner. The CI workflow already runs `npm test` on pushes and pull requests; the new `tests/reliability.test.js` file is included by the existing `tests/*.test.js` glob. No third-party test dependency or build step is introduced.

Run locally:

```bash
npm test
```

## Verification boundaries

These tests use deterministic Node.js VM contexts and lightweight DOM/storage fakes. They are behavioral regression tests, but they are **not** a real Chrome browser integration suite.

The following checks remain outside this automated suite and must not be reported as completed based only on Node.js CI:

- Load the unpacked extension in Chrome and exercise New Tab startup, settings navigation, keyboard focus, Save, Cancel, and reload persistence.
- Verify Chrome Sync across two independent Chrome profiles, including quota/network failure and recovery.
- Verify host-permission prompts and metadata retrieval on representative external sites.
- Measure rendering and memory behavior with a large shortcut collection in Chrome DevTools.
- Complete a keyboard/screen-reader accessibility audit.

## Acceptance criteria for this branch

- Existing tests remain intact and pass.
- New regressions prove settings draft callbacks, stale weather search suppression, and old-generation preservation after metadata commit failure.
- CI runs the full test suite on this branch.
- No product feature, storage schema, or broad application refactor is included.
- Browser-only checks and their results are recorded separately before release readiness is claimed.


## Integration and verification status

PR #25 was merged into `main` in the planned dependency order. The current `main` workflow run [#49837893444](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49837893444) passed the unit, browser, and release-integrity jobs. Cross-profile Chrome Sync and the other checks listed under Verification boundaries remain manual tasks.
