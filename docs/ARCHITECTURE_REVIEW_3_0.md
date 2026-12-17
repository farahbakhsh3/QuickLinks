# QuickLinks 3.0 — Architecture and Test-Coverage Review

**Review scope:** repository structure, module boundaries, persistence and data trust boundaries, browser integration, automated tests, CI workflow, performance measurement, and accessibility automation.

**Baseline reviewed:** post-merge `main` after PR #34 (2026-12-17), commit `2562e0107e435e54768d062f1d5403fff0bc6801`.

## Executive assessment

QuickLinks is a small, dependency-light Manifest V3 extension with a useful separation between persistence, shortcut/group operations, icon acquisition, settings, and the calendar/weather widgets. Its lack of a build system is reasonable for a project of this size.

The architecture is nevertheless only partially modular. The application is assembled from ordered classic scripts that publish globals, while `newtab.js` coordinates most UI state and workflows. This keeps packaging simple but makes dependency order, integration behavior, and large-scale maintenance more fragile.

The post-merge CI on `main` passed: 119 unit/behavioral tests, 13 browser tests, and release-integrity checks. The audit added structural checks and browser-level user-flow coverage, hardened persisted-data validation, bounded Weather API response streaming, and constrained automatic favicon acquisition concurrency.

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

### Addressed and merged in PR #34

1. **Persisted Chrome Sync data was not validated at the storage boundary.** The previous `StorageService.normalize()` only checked whether top-level collections were arrays. A malformed or legacy synchronized record could therefore reach rendering and navigation without the same URL and relationship checks applied to backup imports. PR #34 validates stored group identities/names, link identities/titles/URLs/group references/order, and optional icon-source URLs before data is exposed to the UI. Product compatibility intentionally continues to permit private-network and intranet HTTP(S) destinations. This does not eliminate SSRF exposure; URL validation alone cannot guarantee the eventual DNS destination.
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
| High | `DataTransaction` serializes writes only inside one page instance. Multiple open New Tab pages can still read the same old snapshot and overwrite one another through Chrome Sync. | Lost updates across tabs/profiles are possible. | Add optimistic generation checks and a conflict/reload policy; test two independent extension contexts. |
| Addressed | `renderLinks()` previously awaited each icon lookup sequentially, and automatic favicon acquisition had no concurrency cap. | Large dashboards could serialize local reads and start too many remote requests at once. | Rendering now resolves cached icons concurrently; automatic acquisitions use a queue capped at three concurrent jobs. Unit and deterministic browser benchmark coverage verifies the bound. A real-device cold-cache network/IndexedDB profile remains a manual performance check. |
| Medium | The main dashboard timing benchmark still stubs icon reads and downloads. | It isolates DOM rendering and does not represent complete cold-cache startup latency or memory use. | Keep the deterministic cold-cache queue benchmark as a concurrency regression, and add real IndexedDB/network cold-start profiling on representative hardware before setting a CI threshold. |
| Medium | `newtab.js` is a 700+ line orchestration module that owns settings, groups, links, backup, rendering, and event binding. | Changes in one workflow can affect unrelated UI behavior; tests rely on source inspection for some wiring. | Split by application feature behind explicit interfaces, preserving behavior and avoiding a broad rewrite. |
| Medium | Runtime modules use classic scripts and shared globals. Dependency order is encoded in `newtab.html`. | A script reorder or missing global can cause runtime failures that syntax tests do not catch. | Keep the no-build approach if desired, but document module dependencies and enforce them with architecture tests. Consider ES modules only as a separate migration. |
| Medium | Accessibility automation fails only on critical axe-core findings and scans the dashboard and Global Settings surfaces. | Serious/moderate violations and dialogs/widgets outside those surfaces may remain undetected. | Fail CI on serious and critical findings; audit link editor, backup dialog, group editor, weather settings, and calendar states. |
| Medium | Performance tests report elapsed time and DOM node counts but define no regression threshold. | A performance regression can pass CI as long as all cards render. | Establish stable baselines on a controlled runner and use trend/threshold checks with tolerances. |
| Medium | Calendar lunar-month loading and several offline/cache failure paths have no direct behavioral tests. | API shape changes and malformed lunar responses may not be caught. | Add fixture-based tests for valid, invalid, stale-cache, timeout, and recovery cases. |
| Medium | There is no committed package lockfile; CI installs with `npm install --no-package-lock`. | Transitive development dependency resolution is not fully reproducible. | Generate and commit a lockfile, then use `npm ci` in CI. |
| Low | Several modules and parts of `newtab.html` are compressed into very long lines. | Code review, blame, diffs, and debugging are harder than necessary. | Apply a consistent formatter in a separate formatting-only change. |
| Low | No lint/format gate or coverage threshold is configured. | Dead code, style drift, and untested branches can accumulate. | Introduce ESLint/Prettier and coverage reporting in a separate change after agreeing on rules and thresholds. |

## Test inventory

The baseline suite contained 113 Node.js unit/behavioral tests, 4 Chromium integration tests, 3 accessibility tests, 1 performance benchmark, and 6 release-integrity tests.

This branch adds:

- 3 architecture/structure tests.
- 4 persistence/group-domain regression tests (including normalized-ID collision, group-limit, and normalized group-reference boundaries).
- 4 Chromium user-flow tests.
- 3 Weather API response-boundary tests for oversized payloads, malformed JSON, and timeout behavior.
- 2 unit regressions for bounded/deduplicated icon acquisition and 1 browser benchmark for the deterministic cold-cache acquisition queue.

The post-merge inventory is 119 Node.js unit/behavioral tests, 13 browser tests (integration, user-flow, accessibility, and performance coverage), and 7 release-integrity tests. The post-merge main workflow #50021148114 passed all three CI jobs. The complete suite is run by `npm run test:all`. CI keeps unit, browser, and release-integrity checks in separate jobs so failures remain attributable.

## Verification boundaries

Automated tests do not establish all production conditions. The following still require real Chrome profiles/devices or explicit manual sign-off:

- Chrome Sync conflict behavior across independent profiles and simultaneous New Tab pages.
- Real network interruption and quota recovery.
- Host-permission prompts and metadata acquisition on representative external sites. The product intentionally permits private-network destinations; this remains an accepted trust-boundary risk rather than an SSRF mitigation.
- Cold-cache performance on representative hardware, including heap and event-listener profiling.
- Screen-reader behavior, complete keyboard traversal, contrast, zoom/reflow, and reduced-motion behavior.

## Recommended sequence

1. PR #34 is merged and its reported unit, browser, and release-integrity jobs passed.
2. Decide whether metadata acquisition for private-network destinations should require explicit user confirmation, without breaking the documented intranet shortcut workflow.
3. Address cross-context Sync conflict handling before claiming multi-tab reliability.
4. Profile real IndexedDB/network cold-cache startup on representative hardware; automated tests verify concurrent cached-icon lookups and a three-job acquisition cap, but do not establish device-level latency.
5. Expand accessibility coverage and make serious axe-core findings fail CI; complete manual keyboard, screen-reader, contrast, zoom, and reflow checks.
6. Add calendar lunar failure-path tests for valid, invalid, stale-cache, timeout, and recovery cases.
7. Add a lockfile and reproducible dependency installation.
8. Split `newtab.js` and reformat compressed modules incrementally, each with behavior-preserving tests.

**Architecture verdict:** the project has a sound lightweight foundation and materially stronger automated coverage after PR #34. A green CI run still does not prove production-grade multi-context Sync, real-device cold-cache performance, complete accessibility, or safe private-network metadata retrieval. The highest-value next work is persistence conflict handling and manual release verification, not adding more user-facing features.
