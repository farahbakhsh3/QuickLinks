# QuickLinks 3.0 — Architecture and Test-Coverage Review

**Review scope:** repository structure, module boundaries, persistence and data trust boundaries, browser integration, automated tests, CI workflow, performance measurement, and accessibility automation.

**Baseline reviewed:** `main` at `1e01032edd2e321720d08fb2ee9e802df66a585b` (post-PR #34 audit).

## Executive assessment

QuickLinks is a small, dependency-light Manifest V3 extension with a useful separation between persistence, shortcut/group operations, icon acquisition, settings, and the calendar/weather widgets. Its lack of a build system is reasonable for a project of this size.

The architecture is nevertheless only partially modular. The application is assembled from ordered classic scripts that publish globals, while `newtab.js` coordinates most UI state and workflows. This keeps packaging simple but makes dependency order, integration behavior, and large-scale maintenance more fragile.

The post-PR #34 baseline CI run [#50021148114](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50021148114) passed 119 Node.js unit/behavioral tests, 13 Chromium browser tests, and 6 release-integrity tests. The review found that this green baseline still did not cover several important user workflows or some of the highest-risk runtime conditions. The production-hardening branch adds structural checks and browser-level user-flow coverage, hardens persisted-data validation, bounds Weather API responses, serializes writes across New Tab pages where Web Locks are available, detects stale Sync generations before metadata commit, validates lunar cache/API data, expands accessibility gates, and pins development dependencies.

## Current structure

| Area | Main files | Responsibility |
|---|---|---|
| Extension shell | `manifest.json`, `newtab.html`, `newtab.css` | Manifest V3 entry point, dashboard markup, styling |
| Application orchestration | `newtab.js` | UI state, event wiring, rendering, dialogs, workflows |
| Core domain | `link-manager.js`, `group-manager.js` | Shortcut and group rules |
| Persistence | `storage.js`, `data-transaction.js` | Chrome Sync generations, local storage, serialized in-page updates |
| Icons and metadata | `icon-manager.js`, `site-title.js`, `backup-manager.js` | Remote metadata, local icon cache, import/export |
| Settings | `settings-manager.js`, `widget-settings-registry.js` | Theme normalization, shared widget settings lifecycle |
| Calendar | `calendar/*`, `data/calendar/*` | Jalali date calculations, bundled/remote events, clock |
| Weather | `weather/*` | Open-Meteo API, local forecast cache, widget UI |
| Quality | `tests/*`, `.github/workflows/tests.yml`, `docs/*` | Unit, browser, accessibility, performance, release checks |

## Findings

### Addressed in this audit branch

1. **Persisted Chrome Sync data was not validated at the storage boundary.** The previous `StorageService.normalize()` only checked whether top-level collections were arrays. A malformed or legacy synchronized record could therefore reach rendering and navigation without the same URL and relationship checks applied to backup imports. The audit branch validates stored group identities/names, link identities/titles/URLs/group references/order, and optional icon-source URLs before the data is exposed to the UI. Private and intranet HTTP(S) destinations remain intentionally supported under the documented product decision; this is not a public-network-only SSRF mitigation.
2. **Group-name limits were inconsistent.** The editor allowed 40 characters while backup validation accepted at most 35. A group could therefore be created and exported but then rejected during restore. The editor and domain rules now use the same 35-character limit.
3. **Structural integrity was not directly tested.** The new architecture tests check packaged script existence, dependency ordering, unique HTML IDs, literal JavaScript-to-DOM references, manifest resources, and test-command wiring.
4. **Browser tests omitted primary user workflows.** New Chromium tests cover shortcut create/edit/delete, group create/rename/delete and reassignment, backup replacement confirmation, and widget visibility persistence.
5. **The CI actions emitted a Node.js 20 deprecation warning.** The workflow now uses the v5 releases of checkout/setup-node and explicitly limits workflow permissions to repository contents read access.
6. **A settings test name described the old 2.2.0 version while asserting 3.0.0.** The description has been corrected.
7. **Group creation and data-import limits serve different compatibility purposes.** The UI intentionally allows users to create at most seven custom groups. Storage and backup validation preserve imported/legacy datasets with up to 100 groups. Tests now assert both policies separately; the persistence limit must not be reduced to the UI creation limit because doing so could reject previously imported data.
8. **Normalized shortcut IDs could collide.** Sync and backup validation now trim IDs before checking uniqueness, and backup group references are normalized before relationship validation.
9. **Backup icon-source metadata used weaker URL checks than Sync normalization.** Backup validation now applies the same HTTP/HTTPS, hostname, credential, and length constraints before accepting the source URL.
10. **Weather API responses had no streamed size ceiling.** The weather client now enforces a one-megabyte response limit, rejects malformed JSON, and retains abort-timeout handling.

### Remaining architectural risks

| Priority | Finding | Impact | Recommended direction |
|---|---|---|---|
| High — accepted product risk | Automatic metadata/favicon retrieval accepts arbitrary HTTP(S) destinations, including loopback and private-network addresses. Imported iconSourceUrl values can also point to such destinations. | A crafted backup or shortcut may cause the extension to issue requests to local-network services. | The documented product decision intentionally permits intranet and local-service shortcuts. Do not silently block these destinations. If stronger protection is required, add an explicit user-confirmation flow for metadata acquisition from private targets and review imported backups; URL-only checks cannot guarantee DNS destination safety. |
| High | Web Locks now serialize transactions across New Tab pages in the same Chrome profile, and `StorageService` checks the active generation before switching metadata. Chrome Sync does not provide an atomic compare-and-swap shared across separate Chrome profiles/devices. | Cross-profile writes can still race in a narrow window; users may need to reload and retry after a detected conflict. | Keep the generation preflight/post-commit verification, surface conflicts clearly, and complete real two-profile tests before claiming cross-device conflict-free writes. |
| Addressed | `renderLinks()` previously awaited each icon lookup sequentially, and automatic favicon acquisition had no concurrency cap. | Large dashboards could serialize local reads and start too many remote requests at once. | Rendering now resolves cached icons concurrently; automatic acquisitions use a queue capped at three concurrent jobs. Unit and deterministic browser benchmark coverage verifies the bound. A real-device cold-cache network/IndexedDB profile remains a manual performance check. |
| Medium | The main dashboard timing benchmark still stubs icon reads and downloads. | It isolates DOM rendering and does not represent complete cold-cache startup latency or memory use. | Keep the deterministic cold-cache queue benchmark as a concurrency regression, and add real IndexedDB/network cold-start profiling on representative hardware before setting a CI threshold. |
| Medium | `newtab.js` is a 700+ line orchestration module that owns settings, groups, links, backup, rendering, and event binding. | Changes in one workflow can affect unrelated UI behavior; tests rely on source inspection for some wiring. | Split by application feature behind explicit interfaces, preserving behavior and avoiding a broad rewrite. |
| Medium | Runtime modules use classic scripts and shared globals. Dependency order is encoded in `newtab.html`. | A script reorder or missing global can cause runtime failures that syntax tests do not catch. | Keep the no-build approach if desired, but document module dependencies and enforce them with architecture tests. Consider ES modules only as a separate migration. |
| Addressed in branch | axe-core now fails on serious and critical findings and scans the dashboard, Global Settings, shortcut editor, backup dialog, group editor, and Weather widget settings. | Automated scans still cannot replace manual assistive-technology and visual checks. | Keep manual screen-reader, contrast, zoom/reflow, reduced-motion, and full keyboard sign-off as release gates. |
| Addressed in branch | The 2,000-shortcut benchmark now has a generous 1,000 ms regression guardrail in addition to recording timings and DOM nodes. | The guardrail catches major regressions but is not a precise device-level performance target. | Keep detailed DevTools/heap/long-task profiling as a manual check and revisit the threshold when runner baselines are stable. |
| Addressed in branch | Lunar-month loading now validates the cached payload and remote solar/Hijri date relationships, and has tests for valid responses, fresh cache, stale-cache fallback, malformed dates, and timeout fallback. | Upstream API availability and real network behavior remain external dependencies. | Keep fixtures deterministic and manually verify the live API when changing its contract. |
| Addressed in branch | `package-lock.json` pins Playwright, axe-core, and their dependency graph; the browser CI job uses `npm ci`. | Lockfile updates must remain synchronized with `package.json`. | Keep the release-integrity test that verifies package/lockfile alignment and use `npm ci` locally and in CI. |
| Low | Several modules and parts of `newtab.html` are compressed into very long lines. | Code review, blame, diffs, and debugging are harder than necessary. | Apply a consistent formatter in a separate formatting-only change. |
| Low | No lint/format gate or coverage threshold is configured. | Dead code, style drift, and untested branches can accumulate. | Introduce ESLint/Prettier and coverage reporting in a separate change after agreeing on rules and thresholds. |

## Test inventory

The PR #34 post-merge baseline was verified by CI run [#50021148114](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50021148114): 119 Node.js unit/behavioral tests, 4 Chromium integration tests, 4 Chromium user-flow tests, 3 axe-core accessibility tests, 2 performance benchmarks, and 6 release-integrity tests (138 cases).

This production-hardening branch adds:

- 2 persistence-concurrency regressions for Web Locks across New Tab pages and stale-generation rejection.
- 5 lunar-calendar regressions for valid remote data, fresh cache, stale-cache fallback, malformed dates, and timeout fallback.
- 4 additional axe-core scans for the shortcut editor, backup dialog, group editor, and Weather widget settings.
- 1 release-integrity regression for lockfile/package alignment and `npm ci`.
- A 1,000 ms CI guardrail for rendering 2,000 shortcut cards.
- A committed npm lockfile and CI migration from `npm install --no-package-lock` to `npm ci`.

The expected automated inventory after this branch's additions is 126 Node.js unit/behavioral tests, 4 Chromium integration tests, 4 Chromium user-flow tests, 7 axe-core accessibility tests, 2 performance benchmarks, and 7 release-integrity tests (150 test cases in total). The final counts and pass/fail status must be taken from CI on the exact branch head. The complete suite is run by `npm run test:all`. CI keeps unit, browser, and release-integrity checks in separate jobs so failures remain attributable.

## Verification boundaries

Automated tests do not establish all production conditions. The following still require real Chrome profiles/devices or explicit manual sign-off:

- Chrome Sync conflict behavior across two independent Chrome profiles/devices. Web Locks cover New Tab pages within one profile; they do not coordinate separate profiles.
- Real network interruption and quota recovery.
- Host-permission prompts and metadata acquisition on representative external sites. The product intentionally permits private-network destinations; this remains an accepted trust-boundary risk rather than an SSRF mitigation.
- Cold-cache performance on representative hardware, including heap and event-listener profiling.
- Screen-reader behavior, complete keyboard traversal, contrast, zoom/reflow, and reduced-motion behavior.

## Recommended sequence

1. Merge the production-hardening follow-up only after the complete CI matrix passes.
2. Keep the product decision that permits private/intranet HTTP(S) shortcuts explicit; consider a user-confirmation flow only as a separate product/security change.
3. Complete real two-profile Chrome Sync conflict/recovery tests; Web Locks do not coordinate separate profiles.
4. Profile real IndexedDB/network cold-cache startup on representative hardware; automated tests verify concurrency bounds but do not establish device-level latency.
5. Complete manual accessibility verification with screen readers, contrast, zoom/reflow, reduced motion, and keyboard-only navigation.
6. Split `newtab.js` and reformat compressed modules incrementally, each with behavior-preserving tests.

**Architecture verdict:** the project has a sound lightweight foundation, but it is not yet at the level where a green CI run alone proves production-grade reliability. The highest-value next work is persistence conflict handling and cold-cache icon performance, not adding more user-facing features.
