# QuickLinks 3.0 — Architecture and Test-Coverage Review

**Review scope:** repository structure, module boundaries, persistence and data trust boundaries, browser integration, automated tests, CI workflow, performance measurement, and accessibility automation.

**Baseline reviewed:** post-merge `main` after PR #37 (2026-12-17), commit `7ec334e0a56486c141f4f3e49165b9dd4b0436ff`.

## Executive assessment

QuickLinks is a small, dependency-light Manifest V3 extension with a useful separation between persistence, shortcut/group operations, icon acquisition, settings, and the calendar/weather widgets. Its lack of a build system is reasonable for a project of this size.

The architecture is nevertheless only partially modular. The application is assembled from ordered classic scripts that publish globals, while `newtab.js` coordinates most UI state and workflows. This keeps packaging simple but makes dependency order, integration behavior, and large-scale maintenance more fragile.

The post-PR #36 CI run [#50024844792](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50024844792) on `main` passed 119 unit/behavioral tests, 13 browser tests, and 6 release-integrity tests. This production-hardening branch adds cross-page write serialization, stale-generation detection, lunar API/cache validation, expanded accessibility gates, reproducible development installs, and a performance regression guardrail.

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
| High | Web Locks now serialize New Tab page transactions within one Chrome profile, and `StorageService` checks the active generation before switching metadata. Chrome Sync does not provide an atomic compare-and-swap shared across separate profiles/devices. | Cross-profile writes can still race in a narrow window; users may need to reload and retry after a detected conflict. | Keep generation preflight/post-commit verification, surface conflicts clearly, and complete real two-profile tests before claiming cross-device conflict-free writes. |
| Addressed | `renderLinks()` previously awaited each icon lookup sequentially, and automatic favicon acquisition had no concurrency cap. | Large dashboards could serialize local reads and start too many remote requests at once. | Rendering now resolves cached icons concurrently; automatic acquisitions use a queue capped at three concurrent jobs. Unit and deterministic browser benchmark coverage verifies the bound. A real-device cold-cache network/IndexedDB profile remains a manual performance check. |
| Medium | The main dashboard timing benchmark still stubs icon reads and downloads. | It isolates DOM rendering and does not represent complete cold-cache startup latency or memory use. | Keep the deterministic cold-cache queue benchmark as a concurrency regression, and add real IndexedDB/network cold-start profiling on representative hardware before setting a CI threshold. |
| Medium | `newtab.js` is a 700+ line orchestration module that owns settings, groups, links, backup, rendering, and event binding. | Changes in one workflow can affect unrelated UI behavior; tests rely on source inspection for some wiring. | Split by application feature behind explicit interfaces, preserving behavior and avoiding a broad rewrite. |
| Medium | Runtime modules use classic scripts and shared globals. Dependency order is encoded in `newtab.html`. | A script reorder or missing global can cause runtime failures that syntax tests do not catch. | Keep the no-build approach if desired, but document module dependencies and enforce them with architecture tests. Consider ES modules only as a separate migration. |
| Addressed in branch | axe-core now fails on serious and critical findings and scans the dashboard, Global Settings, shortcut editor, backup dialog, group editor, and Weather widget settings. | Automated scans cannot replace manual assistive-technology and visual checks. | Keep manual screen-reader, contrast, zoom/reflow, reduced-motion, and full keyboard sign-off as release gates. |
| Addressed in branch | The 2,000-shortcut benchmark now has a generous 1,000 ms regression guardrail in addition to recording timings and DOM nodes. | The guardrail catches major regressions but is not a precise device-level performance target. | Keep detailed DevTools/heap/long-task profiling as a manual check and revisit the threshold when runner baselines are stable. |
| Addressed in branch | Lunar-month loading validates cache payloads and remote solar/Hijri date relationships, and has tests for valid responses, fresh cache, stale-cache fallback, malformed dates, and timeout fallback. | Upstream API availability and real network behavior remain external dependencies. | Keep fixtures deterministic and manually verify the live API when its contract changes. |
| Addressed in branch | `package-lock.json` pins Playwright, axe-core, and their dependency graph; browser CI uses `npm ci`. | Lockfile updates must remain synchronized with `package.json`. | Keep the release-integrity test that verifies package/lockfile alignment and use `npm ci` locally and in CI. |
| Low | Several modules and parts of `newtab.html` are compressed into very long lines. | Code review, blame, diffs, and debugging are harder than necessary. | Apply a consistent formatter in a separate formatting-only change. |
| Low | No lint/format gate or coverage threshold is configured. | Dead code, style drift, and untested branches can accumulate. | Introduce ESLint/Prettier and coverage reporting in a separate change after agreeing on rules and thresholds. |

## Test inventory

The post-PR #37 head was verified by CI run [#50033103235](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033103235): 126 Node.js unit/behavioral tests, 17 Chromium browser tests, and 7 release-integrity tests (150 cases). All three jobs passed.

PR #37, now merged into main, adds:

- 2 persistence-concurrency regressions for Web Locks across New Tab pages and stale-generation rejection.
- 5 lunar-calendar regressions for valid remote data, fresh cache, stale-cache fallback, malformed dates, and timeout fallback.
- 4 additional axe-core scans for the shortcut editor, backup dialog, group editor, and Weather widget settings.
- 1 release-integrity regression for lockfile/package alignment and `npm ci`.
- A 1,000 ms CI regression guardrail for rendering 2,000 shortcut cards.

The verified inventory on the exact PR #37 head is 126 Node.js unit/behavioral tests, 17 Chromium browser tests (4 integration, 4 user-flow, 7 accessibility, and 2 performance), and 7 release-integrity tests: 150 cases total. All 150 passed in run #50033103235. The post-merge main workflow #50033283418 also passed all three jobs after retrying one transient keyboard-navigation timeout.

## Verification boundaries

Automated tests do not establish all production conditions. The following still require real Chrome profiles/devices or explicit manual sign-off:

- Chrome Sync conflict behavior across independent profiles and simultaneous New Tab pages.
- Real network interruption and quota recovery.
- Host-permission prompts and metadata acquisition on representative external sites. The product intentionally permits private-network destinations; this remains an accepted trust-boundary risk rather than an SSRF mitigation.
- Cold-cache performance on representative hardware, including heap and event-listener profiling.
- Screen-reader behavior, complete keyboard traversal, contrast, zoom/reflow, and reduced-motion behavior.

## Repository and merge status

- PR #37 was merged into main as `7ec334e0a56486c141f4f3e49165b9dd4b0436ff`; its PR CI passed 126 unit, 17 browser, and 7 release-integrity tests.
- The repository currently has no open PRs or open issues. Two closed PRs remain unmerged as historical records: #7 (old formatting attempt) and #33 (superseded by #34).
- The production-hardening branch was aligned to main after squash merge. Other historical feature/release branches remain; no open PR is associated with them.
- The repository reports no protected branches, including main. Enable branch protection/rulesets to require CI and prevent direct pushes.

## Recommended sequence

1. Run real Chrome Sync conflict/recovery tests across two independent profiles and after network/quota failures. Web Locks cover tabs in one profile only; Sync has no cross-profile atomic compare-and-swap.
2. Decide whether metadata retrieval for private-network destinations needs explicit confirmation. The current intranet support decision leaves an SSRF/local-network request risk.
3. Complete manual keyboard, screen-reader, contrast, zoom/reflow, and reduced-motion checks; automated axe-core scans are not a WCAG conformance claim.
4. Profile real IndexedDB/network cold-cache startup, heap use, long tasks, and event-listener cleanup on representative hardware.
5. Monitor the keyboard-navigation test timeout that failed once on the first post-merge main run and passed on retry.
6. Consider splitting `newtab.js` and adding a formatting/lint gate in small, behavior-preserving changes.
7. Prune historical branches only after confirming they are no longer needed for recovery or audit.

### Weather startup refresh race — fixed in follow-up

`WeatherWidget.init()` starts the initial forecast request before the application finishes applying widget settings. The startup coordinator then calls `WidgetSettingsRegistry.applySettings()`, which previously incremented the Weather request sequence even when the effective settings were unchanged. That made the in-flight startup request stale and silently discarded its result; clicking Refresh created a newer request and masked the defect. `applySettings()` now invalidates an in-flight request only when the effective enabled state, selected location, or measurement-unit cache key changes. A DOM-mocked regression test reproduces the startup ordering and asserts that the forecast is fetched and rendered without user interaction. This fix addresses the lifecycle race; API/network failures remain a separate condition handled by the existing timeout, cached-forecast fallback, and visible error state.

**Architecture verdict:** the automated foundation is materially stronger and the latest PR CI is green. The project is free of active PR/issue backlog, but it is not yet free of production risks: cross-profile Sync, private-network metadata access, manual accessibility, real-device performance, and unprotected main remain unresolved.


## Follow-up — deletion feedback and Undo

The shortcut and custom-group deletion flows no longer use inline confirmation panels. Both operations commit immediately and expose an independent five-second Undo toast. The toast region supports multiple concurrent actions; a later deletion or an unrelated status notification does not discard an earlier pending Undo.

Undo is applied as a new serialized data transaction against the latest persisted state. Shortcut restoration preserves the original record and cached local icon when available; if its former group no longer exists, it falls back to General to keep the data valid. Group restoration reinserts the group at its prior array position and restores only affected shortcuts that remain in General, avoiding overwriting later user moves. Full backup replacement remains explicitly confirmed because it replaces the complete dashboard rather than deleting one item.

Chromium coverage now exercises shortcut and group Undo plus two consecutive deletions whose Undo actions remain independently available. This is UI-level recovery for the five-second window, not a durable recycle bin: once the toast expires, the deletion is final.
