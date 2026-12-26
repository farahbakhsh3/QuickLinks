# QuickLinks 5.0.0 — New Tab Architecture Refactoring Log

> Living engineering log for the staged refactoring of `newtab.js`.
> This document is created and maintained on the versioned feature-branch chain. It is not a release note and does not authorize merging any branch.

## 1. Execution contract

- Repository: `farahbakhsh3/QuickLinks`
- Architectural planning branch: `feature/5.0.0-newtab-architecture`
- First implementation branch: `feature/5.0.1-baseline`
- Merge policy: **No branch in this workstream is to be merged by the assistant.**
- Branch policy: every stage gets a new branch, created from the immediately preceding stage branch. Do not branch later stages from `main`.
- Version policy: stage identifiers advance one patch version at a time, from 5.0.1 through 5.0.8. Keep `manifest.json`, `package.json`, changelog and other version-bearing project documentation consistent with the active stage when that stage's implementation is ready.
- Implementation policy: incremental extraction; preserve current behavior and existing storage formats; no framework, bundler, runtime dependency, or ES-module migration without a separately justified decision.
- Evidence policy: record exact commands, workflow run IDs/URLs, job conclusions, test counts, failures, fixes and follow-up results. Never mark a stage complete while required tests are failing or have not run.

## 2. Baseline inspection

### 2.1 Current source snapshot

- `newtab.js`: 1,028 lines, approximately 51,550 bytes at the inspected baseline.
- Approximately 50 top-level functions and 20 mutable top-level variables were identified in the initial source scan.
- The file currently combines application startup, UI rendering, settings and background preview, links and groups, link-form workflows, context-menu interactions, backup/restore coordination, feedback and event wiring.
- `newtab.html` loads classic scripts in a fixed dependency order and loads `newtab.js` last. That order is a runtime contract and must be preserved or explicitly tested when new scripts are introduced.
- Existing domain/infrastructure modules include StorageService, DataTransaction, LinkManager, GroupManager, IconManager, SettingsManager, BackgroundManager, BackupManager, DragManager and WidgetSettingsRegistry. Reuse these; do not duplicate their responsibilities in new controllers.
- Existing runtime is Manifest V3, plain JavaScript, classic scripts, Chrome APIs and IndexedDB. No bundler or runtime framework is currently used.

### 2.2 Baseline CI evidence before implementation

A previously observed CI run on the repository's then-current mainline snapshot:
- Workflow run: https://github.com/farahbakhsh3/QuickLinks/actions/runs/51754204050
- Unit job: passed.
- Release-integrity job: passed.
- Chromium browser job: failed; 24 of 26 tests passed.

Observed browser failures:
1. `Appearance image mode exposes upload controls and persists the selected image`: timeout at `tests/browser/user-flows.test.js:466`, waiting for the expected settings status after saving image mode without selecting an image.
2. `Appearance toggles dashboard background visibility behind the links panel in every mode`: helper `expectedSelectedColor` failed because it attempted to read `color` from an undefined value at `tests/browser/user-flows.test.js:572`.

These are pre-existing baseline observations, not yet proven to reproduce on the new 5.0.1 branch. Stage 1 must reproduce and diagnose them on the actual branch before changing application code. Do not weaken assertions merely to obtain a green build.

### 2.3 CI automation

The repository workflow `.github/workflows/tests.yml` runs on every push and pull request. It defines:
- `unit`: `npm test`
- `browser`: `npm ci`, Chromium installation, then `xvfb-run -a npm run test:browser`
- `release`: `npm run test:release`

For each stage, use the GitHub Actions run triggered by the stage branch as the authoritative remote verification. Inspect all jobs and relevant logs. A cancelled or superseded run is not a successful test result.

## 3. Versioned branch chain

| Stage | Version | Branch | Must be based on |
|---:|---|---|---|
| 1 | 5.0.1 | `feature/5.0.1-baseline` | `feature/5.0.0-newtab-architecture` |
| 2 | 5.0.2 | `feature/5.0.2-application-core` | `feature/5.0.1-baseline` |
| 3 | 5.0.3 | `feature/5.0.3-links-architecture` | `feature/5.0.2-application-core` |
| 4 | 5.0.4 | `feature/5.0.4-groups-context-menu` | `feature/5.0.3-links-architecture` |
| 5 | 5.0.5 | `feature/5.0.5-settings-architecture` | `feature/5.0.4-groups-context-menu` |
| 6 | 5.0.6 | `feature/5.0.6-backup-widgets` | `feature/5.0.5-settings-architecture` |
| 7 | 5.0.7 | `feature/5.0.7-cleanup-lifecycle` | `feature/5.0.6-backup-widgets` |
| 8 | 5.0.8 | `feature/5.0.8-final-validation` | `feature/5.0.7-cleanup-lifecycle` |

Do not create a later branch until the immediately preceding stage has its implementation review, documentation update and required tests recorded. If a stage cannot meet its exit criteria, stop the chain and report the blocker instead of building on an unstable state.

## 4. Stage plan and acceptance criteria

### Stage 1 — 5.0.1 Baseline stabilization
Branch: `feature/5.0.1-baseline`

Scope:
- Re-run the existing unit, browser and release-integrity suites on this exact branch.
- Reproduce and diagnose the two browser failures recorded above.
- Add or correct focused regression tests only when the expected behavior is established.
- Fix actual defects or stale test assumptions without relaxing meaningful behavioral assertions.
- Record baseline test counts, exact failures, root causes, changes and final CI evidence.
- Align version metadata and changelog for the active stage where appropriate.

Exit criteria: all required jobs pass, or a clearly documented and explicitly approved exception exists. No architectural extraction begins before a trustworthy baseline is available.

### Stage 2 — 5.0.2 Application core
Branch: `feature/5.0.2-application-core`

Scope:
- Introduce the application composition root and explicit dependency construction.
- Introduce a narrowly scoped ApplicationState for genuinely shared state.
- Extract shared DOM helpers and feedback/toast lifecycle where justified.
- Define controller initialization and teardown conventions.
- Keep classic-script compatibility and explicit script load order.
- Avoid turning stateless utility functions into unnecessary classes.

Exit criteria: application startup remains behaviorally equivalent; dependencies are explicit; unit, browser and release tests pass.

### Stage 3 — 5.0.3 Links architecture
Branch: `feature/5.0.3-links-architecture`

Scope:
- Separate link-list rendering from link mutation workflows.
- Extract LinksController and LinkFormController (or smaller units if evidence supports them).
- Isolate title/favicon metadata request lifecycle and stale-request protection.
- Use existing LinkManager, IconManager, StorageService and DataTransaction rather than reimplementing domain or persistence logic.
- Review event delegation, safe DOM construction and asynchronous error handling.

Exit criteria: create, edit, delete, search, open, icon/title loading and persistence flows remain covered and pass browser tests.

### Stage 4 — 5.0.4 Groups and context menu
Branch: `feature/5.0.4-groups-context-menu`

Scope:
- Extract group selection, creation, rename, delete and filtering UI coordination.
- Isolate shortcut context-menu lifecycle, keyboard behavior, focus handling and action dispatch.
- Reuse GroupManager and existing navigation/security behavior.
- Ensure unrelated controls do not trigger group or context-menu handlers.

Exit criteria: group and context-menu behavior is unchanged and regression-tested.

### Stage 5 — 5.0.5 Settings architecture
Branch: `feature/5.0.5-settings-architecture`

Scope:
- Extract SettingsController and appropriate view/rendering responsibilities.
- Define clear ownership of committed settings, draft settings, preview and cancel/restore.
- Isolate background image selection, object URL lifecycle, color presets and fit modes.
- Preserve WidgetSettingsRegistry integration and all existing settings semantics.
- Add tests for save, cancel, preview, reload and persistence boundaries.

Exit criteria: every settings mode and widget setting remains functional; no stale draft or resource leak; all relevant tests pass.

### Stage 6 — 5.0.6 Backup and widgets
Branch: `feature/5.0.6-backup-widgets`

Scope:
- Extract BackupController for UI coordination only; retain BackupManager as the domain/validation owner.
- Separate import/export UI from restore orchestration.
- Clarify widget initialization and lifecycle coordination for calendar, weather and Google Search.
- Preserve backup compatibility, data migrations, image/icon restoration and widget settings.

Exit criteria: backup compatibility and restore flows pass; widgets initialize and refresh without duplicate handlers or regressions.

### Stage 7 — 5.0.7 Cleanup and lifecycle
Branch: `feature/5.0.7-cleanup-lifecycle`

Scope:
- Reduce `newtab.js` to a small entry point/composition root.
- Remove dead code, duplicated event wiring and obsolete global mutable state.
- Ensure listeners, subscriptions, timers and object URLs have clear ownership and teardown.
- Review naming, cohesion, coupling, error boundaries and code consistency.
- Update architecture documentation to describe the actual implementation, not an aspirational design.

Exit criteria: no unexplained legacy orchestration remains in `newtab.js`; architecture checks and full regression suite pass.

#### Stage 7 implementation record

**Parent:** `feature/5.0.6-backup-widgets`  
**Implementation CI:** [run 51940945939](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51940945939)

- Added `js/app/controllers/dashboard-controller.js` as the runtime composition root. It constructs shared application state, feedback, LinksView, and the link, group, context-menu, settings, backup, and widget lifecycle controllers; owns search and rendering coordination; and provides application startup/error/teardown callbacks.
- Reduced `newtab.js` from the 170-line intermediate coordinator to a nine-line bootstrap that only creates DashboardController and Application and starts the lifecycle.
- Corrected transaction integration to use the existing `DataTransaction.create(StorageService, readData, writeData)` factory. The initial DashboardController draft incorrectly treated DataTransaction as a constructor and accessed classic-script lexical bindings as `globalThis` properties; both integration errors were corrected before final implementation verification.
- Aligned LinksView invocation with its actual API (`root`, filtered `links`, render sequence, group-name lookup, current-link lookup, and action callbacks). This restores the real card-rendering path through DashboardController.
- Added `destroy()` to LinkFormController to invalidate pending metadata requests and remove form handlers; added FeedbackController teardown to clear outstanding toast timers and remove feedback nodes. DashboardController delegates teardown to feature controllers and Application.
- Updated unit/architecture tests to assert the real composition path, corrected classic-script dependency access, and direct controller contracts. Browser performance tests now exercise LinksView directly; settings browser tests assert through the public UI and persisted behavior instead of private controller variables.

**Implementation CI results:**
- Unit: 157/157 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.
- Total: 191 tests, 0 failures.

After metadata alignment, final branch-head CI passed in [run 51941804271](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51941804271): Unit 157/157, Chromium browser 26/26, and Release integrity 8/8 (191 tests, 0 failures). The first metadata run exposed two stale hard-coded 5.0.6 expectations in `tests/core.test.js` and `tests/settings.test.js`; both were updated to 5.0.7 and the complete final run passed.

### Stage 8 — 5.0.8 Final validation
Branch: `feature/5.0.8-final-validation`

Scope:
- Run full unit, browser, release-integrity, accessibility and performance suites available in the repository.
- Review manifest, permissions, CSP, script ordering, storage compatibility and extension packaging.
- Inspect the complete diff across the branch chain for accidental behavior changes or duplicated code.
- Complete README, architecture, testing, changelog and version metadata.
- Produce a stage-by-stage summary table with changes, tests, outcomes and links to workflow runs.
- Prepare the branch for user review; do not merge it.

Exit criteria: all required checks pass, documentation matches implementation, and final report clearly identifies any limitations.

#### Stage 8 final validation record

**Branch:** `feature/5.0.8-final-validation`  
**Parent:** `feature/5.0.7-cleanup-lifecycle`  
**Starting commit:** `9a6617fde1ed406b00e509e68985f423ed4c0fed`

- Created the final validation branch directly from the final 5.0.7 branch head. The branch began with an identical tree and no inherited uncommitted changes.
- Confirmed the branch chain `feature/5.0.1-baseline` through `feature/5.0.8-final-validation` exists. No pull requests were created for this refactoring workstream and no branch was merged.
- Reviewed the New Tab script order: the DashboardController is loaded after its dependencies and before the nine-line `newtab.js` bootstrap; `newtab.js` remains the final script.
- Confirmed the browser suite includes separate Chromium tests for accessibility (`tests/browser/accessibility.audit.test.js`) and performance (`tests/browser/performance.benchmark.test.js`), in addition to extension integration and user-flow tests.
- Reviewed Manifest V3 permissions and CSP. The extension requests `storage` plus broad HTTP/HTTPS host access for automatic website title/favicon retrieval; the CSP keeps executable scripts on the extension origin. The broad host permission remains an explicit trade-off, not a claim of complete redirect/SSRF protection.
- Reconfirmed persistence boundaries: dashboard metadata uses Chrome Storage Sync; icon and custom background image bytes remain profile-local in IndexedDB and are included in JSON backup/restore. They are not synchronized as image bytes between devices.
- Refreshed the current documentation baselines to 5.0.8 in the README, documentation index, architecture, features, data/storage, security/privacy, and testing guides. The Extension ID guide remains version-scoped historical guidance.
- Aligned `manifest.json`, `package.json`, `package-lock.json`, release-integrity tests, and version-specific tests to 5.0.8. No runtime feature or storage-format change is intended in this final-validation stage.

**Final CI:** [run 51942363353](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51942363353) passed all jobs: Unit 158/158, Chromium browser 26/26, Release integrity 8/8 (192 tests, 0 failures). The browser run includes seven axe-based WCAG 2.1 A/AA audits, calendar keyboard-navigation coverage, the 500/1,000/2,000-shortcut performance benchmark, extension integration, and user-flow tests. Stage 8 exit decision: **complete**.

## 5. Required per-stage log format

For each stage, append a dated section containing:

1. Branch name, parent branch and starting commit.
2. Scope and implementation decisions.
3. Files added, changed or removed, with reasons.
4. Detailed behavior and architectural changes.
5. Tests added/changed and the behaviors they cover.
6. Commands executed and environment details where available.
7. GitHub Actions run URL/ID and each job's conclusion.
8. Test counts and any failures, including root cause.
9. Fixes and re-run results.
10. Known limitations, deferred work and exit decision.

Do not overwrite historical stage results. Append a new section for each stage and correct previous entries with an explicit dated note if new evidence changes an earlier conclusion.

## 6. Current execution status

### Stage 1 — 5.0.1
- Branch created: `feature/5.0.1-baseline`
- Parent: `feature/5.0.0-newtab-architecture`
- Initial commit: branch creation from the 5.0.0 planning branch.
- Implementation code changed: no.
- This log created: yes.
- Baseline CI on this exact branch: passed after correcting stale test assumptions and version-specific test fixtures.
- Root-cause analysis: completed; see the Stage 1 execution record below.
- Stage exit decision: **complete** after the final 5.0.1 CI run passed.

## 7. Final stage summary

This table must be completed at the end of the workstream. Do not mark a row complete until the corresponding branch and evidence exist.

| Version | Branch | Work completed | Tests / CI | Status |
|---|---|---|---|---|
| 5.0.1 | `feature/5.0.1-baseline` | Baseline regression test corrections; 5.0.1 metadata alignment; full evidence log | 146 unit + 26 browser + 8 release; all passed in [run 51928412796](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51928412796) | Complete |
| 5.0.2 | `feature/5.0.2-application-core` | ApplicationState, DOM helpers, FeedbackController, Application bootstrap; updated tests and docs | 151 unit + 26 browser + 8 release passed in [final run 51929923785](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51929923785) | Complete |
| 5.0.3 | `feature/5.0.3-links-architecture` | LinksView and LinkFormController; removed link-form/rendering implementation from newtab.js | 152 unit + 26 browser + 8 release passed in [final run 51931003485](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931003485) | Complete |
| 5.0.4 | `feature/5.0.4-groups-context-menu` | GroupsController and ContextMenuController; removed group/context-menu workflows from newtab.js | 153 unit + 26 browser + 8 release passed in [final run 51931995937](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931995937) | Complete |
| 5.0.5 | `feature/5.0.5-settings-architecture` | SettingsController; moved draft, preview, save/cancel, widget and background settings workflows out of newtab.js | 154 unit + 26 browser + 8 release passed in [final run 51934665274](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934665274) | Complete |
| 5.0.6 | `feature/5.0.6-backup-widgets` | BackupController and WidgetLifecycleController; removed backup and widget startup workflows from newtab.js | 157 unit + 26 browser + 8 release passed in [final run 51934938402](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934938402) | Complete |
| 5.0.7 | `feature/5.0.7-cleanup-lifecycle` | DashboardController composition root; nine-line `newtab.js`; corrected transaction/view integration; listener and toast-timer teardown; version/docs aligned | 157 unit + 26 browser + 8 release passed in [final run 51941804271](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51941804271) | Complete |
| 5.0.8 | `feature/5.0.8-final-validation` | Final architecture/security/storage/docs audit; accessibility and performance verification; version 5.0.8 alignment | 158 unit + 26 browser + 8 release passed in [final run 51942363353](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51942363353) | Complete |

---

**Merge policy reminder:** all eight branches remain unmerged. The user performs any desired merge after reviewing the completed work.


### Stage 1 — 5.0.1 baseline stabilization: execution record

**Branch:** `feature/5.0.1-baseline`  
**Parent:** `feature/5.0.0-newtab-architecture`  
**Final implementation/test commit before version metadata update:** `3c602899057d9a23a9d398f1beb1c7bf8a06fb0c`

#### Changes made

Only the browser regression tests and their diagnostics were changed during baseline stabilization; no application runtime behavior was changed.

1. `tests/browser/user-flows.test.js`
   - Changed the expected solid background color lookup to use `BackgroundManager.normalize(data.settings).background.color`. The raw persisted settings object is allowed to omit normalized defaults, so reading `data.settings.background.color` directly was an invalid test assumption.
   - Strengthened the image-mode save-guard test. It now verifies the draft state (`mode: image`, `imageId: null`) before saving, uses a sentinel status value to prove the Save handler ran, and checks the resulting user-facing validation message with diagnostic state.
   - Added focused diagnostics around image application: selected mode, generated image ID, IndexedDB record availability/type, root dataset and CSS variable.
   - Corrected the image-fit matrix to distinguish the configured custom-property value from the CSSOM-normalized inline preview value. The width mode is configured as `100% auto`, while Chromium exposes the preview's `backgroundSize` as `100%`. Comparing both layers to one literal had caused a false timeout.

#### Failure investigation history

| Workflow run | Commit | Browser result | Finding / action |
|---|---|---:|---|
| [51927094570](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51927094570) | `bd713867` | 24/26 | Reproduced both pre-existing failures: image-mode test timed out waiting for the no-image validation state; color helper read an unnormalized settings shape. |
| [51927536250](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51927536250) | `c6751e43` | 25/26 | Color helper fixed. The image test progressed past the no-image guard and exposed the next stale expectation in the image preview/apply sequence. |
| [51927799360](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51927799360) | `75c03613` | 25/26 | Diagnostics confirmed the image record and dashboard background application were successful. Failure was in the width-fit assertion: configured CSS custom property and CSSOM preview serialization were incorrectly treated as identical. |
| [51928022845](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51928022845) | `3c602899` | 26/26 | All browser tests passed after separating configured and CSSOM-normalized expected values. Unit and release jobs also passed. |

#### Final automated test evidence

Workflow: [51928022845](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51928022845)

| Job | Tests | Passed | Failed | Result |
|---|---:|---:|---:|---|
| Unit | 146 | 146 | 0 | PASS |
| Chromium browser | 26 | 26 | 0 | PASS |
| Release integrity | 8 | 8 | 0 | PASS |
| **Total** | **180** | **180** | **0** | **PASS** |

No cancelled run is counted as a pass. The final run completed all three jobs successfully.

#### Stage 1 exit decision

- Baseline regression suite: **passed**.
- Browser image-mode guard: verified.
- Background image IndexedDB/application path: verified by browser diagnostics and passing persistence/reload flow.
- Background fit behavior: configured values and CSSOM preview values now tested separately.
- Runtime code changes: none; this stage establishes a reliable test baseline.
- Remaining work: align the branch's source version metadata to 5.0.1, update the release-integrity expectation for the current source version, then rerun the full CI suite.



#### Version metadata alignment and final stage verification

The 5.0.1 stage identifier is now reflected consistently in:
- `manifest.json`
- `package.json`
- both version fields in `package-lock.json`
- README current-source version
- root Changelog's `[Unreleased] - 5.0.1` section
- documentation index baseline
- release-integrity and version-identity test expectations

Two additional stale test fixtures were found during the version alignment:
- `tests/core.test.js` pinned the manifest version to 4.3.3 in the stable extension identity test.
- `tests/settings.test.js` pinned Manifest/package metadata to 4.3.3.
The release audit also had the prior source version hardcoded, and the package-lock root package entry required updating in addition to the top-level version. These expectations were updated to 5.0.1; published release 4.2.2 remains unchanged.

Final verification commit: `68f2d64623ffc6eb89f42467da89331837f5f3cb`  
Final workflow: [51928412796](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51928412796)  
Workflow conclusion: **success**.

| Job | Tests | Passed | Failed | Conclusion |
|---|---:|---:|---:|---|
| Unit | 146 | 146 | 0 | PASS |
| Chromium browser | 26 | 26 | 0 | PASS |
| Release integrity | 8 | 8 | 0 | PASS |
| **Total** | **180** | **180** | **0** | **PASS** |

Stage 1 is complete. Runtime behavior was intentionally left unchanged; this stage establishes a verified test and version baseline for the architectural extraction stages.


### Stage 2 — 5.0.2 Application Core: execution record

**Branch:** `feature/5.0.2-application-core`  
**Parent:** `feature/5.0.1-baseline`  
**Implementation scope:** extract shared application state, DOM primitives, feedback lifecycle, and DOM-ready bootstrap while preserving the classic-script runtime.

#### Files added

- `js/app/application-state.js`
  - Adds `ApplicationState` with private fields for the shared dashboard data, active group, search term, and transaction coordinator.
  - Exposes validated accessors; search normalization preserves the previous locale-independent `trim().toLowerCase()` behavior.
  - Rejects invalid data, group values, and transaction objects early.
- `js/app/dom.js`
  - Adds `QuickLinksDOM.byId()` and `QuickLinksDOM.escapeHtml()`.
  - Validates IDs and centralizes the HTML escaping previously embedded in `newtab.js`.
- `js/app/feedback-controller.js`
  - Adds `FeedbackController` for toast creation, timed dismissal, Undo actions, and inline status updates.
  - Injects document lookup and timer dependencies, making the feedback behavior independently testable.
- `js/app/application.js`
  - Adds the `Application` lifecycle class for DOM-ready initialization, idempotent startup, startup error handling, and listener teardown.

#### Files changed

- `newtab.html`: loads the four application-core scripts after existing feature dependencies and before `newtab.js`; the entry point remains last.
- `newtab.js`:
  - Replaces the top-level `appData`, `activeGroup`, `searchTerm`, and `transactions` variables with one `ApplicationState` instance.
  - Routes all existing feature workflows through `appState.data`, `appState.activeGroup`, `appState.searchTerm`, and `appState.transactions`.
  - Replaces local DOM lookup and escaping implementations with `QuickLinksDOM`.
  - Replaces inline toast/status implementation with thin adapters delegating to `FeedbackController`.
  - Replaces the direct DOMContentLoaded listener with the `Application` lifecycle object.
  - Leaves feature workflows (links, groups, settings, backup, widgets, context menu) in place for their scheduled extraction stages.
- `tests/core.test.js`: updates the transaction/state integration expectations and adds unit coverage for ApplicationState, DOM helpers, FeedbackController status updates, and Application startup lifecycle.
- `tests/architecture.test.js`: verifies the new script dependency order and that shared state/feedback/startup responsibilities are no longer implemented directly in `newtab.js`.
- `tests/settings.test.js`: moves feedback-boundary assertions to the new FeedbackController module.
- `tests/browser/performance.benchmark.test.js`: updates the benchmark fixture to seed `appState.data` rather than the removed `appData` global.

#### Test investigation history

| Workflow run | Commit | Result | Finding / action |
|---|---|---|---|
| [51929240280](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51929240280) | `6f6159dc` | Unit 150/151; Browser 25/26; Release 8/8 | Unit failure was an architecture assertion still expecting `function toast` and `appFeedback` inside `newtab.js`. Browser failure was the performance fixture assigning the removed `appData` global. Both tests were updated to assert/use the new module boundary. |
| [51929458560](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51929458560) | `94bca933` | All jobs passed | Unit 151/151, Browser 26/26, Release 8/8. Verified the implementation before version/documentation alignment. |

#### Stage 2 implementation verification

The implementation run [51929458560](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51929458560) completed successfully:
- Unit: 151/151 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.

The source metadata and current architecture documentation were then advanced to 5.0.2. The final workflow for the metadata/documentation commit is [51929923785](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51929923785); it completed successfully with all three jobs passing.

#### Stage 2 exit decision

- Application state, DOM helpers, feedback, and startup lifecycle extracted: **implemented**.
- Existing runtime behavior and browser flows: **passed** in implementation CI.
- Source version metadata aligned to 5.0.2: **yes**.
- Final CI on the complete 5.0.2 branch head: **passed** in run 51929923785.
- Stage 2 exit decision: **complete**.


### Stage 3 — 5.0.3 Links Architecture: execution record

**Branch:** `feature/5.0.3-links-architecture`  
**Parent:** `feature/5.0.2-application-core`  
**Implementation scope:** extract shortcut rendering and the link-form workflow from `newtab.js` into dedicated View and Controller modules.

#### Files added

- `js/app/views/links-view.js`
  - Adds `LinksView`, responsible for shortcut-card DOM creation, empty state, add-link tile, icon fallback/hydration, stale-render protection, and drag callback wiring.
  - Receives links, state-derived render validity, group labels, and user actions through explicit arguments.
  - Uses DOM creation and `textContent` for link titles/group labels rather than interpolating user-controlled values into HTML.
  - Handles asynchronous icon hydration errors through an injected callback.
- `js/app/controllers/link-form-controller.js`
  - Adds `LinkFormController` with private fields for icon draft, title-fetch sequence, and metadata-loading state.
  - Owns link form initialization, add/edit lifecycle, group selection, URL normalization, title/favicon metadata retrieval, stale request protection, form validation, save, delete, and undo.
  - Receives state, domain services, storage, transaction, rendering, and feedback dependencies through its constructor.

#### Files changed

- `newtab.html`: adds LinksView and LinkFormController in dependency order before `newtab.js`.
- `newtab.js`:
  - Replaces the large inline `renderLinks` and `createAddLinkCard` implementations with a LinksView call and explicit callbacks.
  - Removes link-form functions and mutable draft variables from the entry point.
  - Instantiates LinkFormController and retains small action adapters for the remaining context-menu and card actions.
  - Delegates link form event registration to `linkFormController.initialize()`.
  - Shrinks the file from 1,028 lines at the v5.0.0 baseline to 561 lines at this stage.
- `tests/core.test.js`: updates source-boundary assertions to target the new modules; preserves tests for default icons, stale metadata requests, form validation, group selection, icon fallback, and card rendering.
- `tests/architecture.test.js`: verifies script load order, controller/view boundaries, and that link form and card construction are no longer implemented in `newtab.js`.
- `tests/browser/performance.benchmark.test.js` remains unchanged from 5.0.2 and continues to exercise the real dashboard rendering path.

#### Test investigation history

| Workflow run | Commit | Result | Finding / action |
|---|---|---:|---|
| [51930427829](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51930427829) | `db2d1bed` | Unit 146/152; Browser cancelled; Release 8/8 | Six unit assertions still assumed the old inline implementation. Assertions were moved to the new controller/view modules; no application behavior was changed to satisfy stale source-layout expectations. |
| [51930583296](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51930583296) | `627b014c` | All jobs passed | Unit 152/152, Browser 26/26, Release 8/8. This verified the extraction before 5.0.3 version/documentation alignment. |

#### Stage 3 implementation verification

The implementation run [51930583296](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51930583296) completed successfully:
- Unit: 152/152 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.

Source metadata, Changelog, README, documentation index, and architecture documentation were then advanced to 5.0.3. The final workflow for the complete 5.0.3 branch head is [51931003485](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931003485); it completed successfully with all three jobs passing.

#### Stage 3 exit decision

- LinksView extraction: **implemented**.
- LinkFormController extraction: **implemented**.
- Existing link create/edit/delete, icon, metadata, drag, context-menu, and browser flows: **passed** in implementation CI.
- Source version metadata aligned to 5.0.3: **yes**.
- Final CI on the complete 5.0.3 branch head: **passed** in run 51931003485.
- Stage 3 exit decision: **complete**.


### Stage 4 — 5.0.4 Groups and Context Menu: execution record

**Branch:** `feature/5.0.4-groups-context-menu`  
**Parent:** `feature/5.0.3-links-architecture`  
**Implementation scope:** move group UI/state coordination and shortcut context-menu behavior into dedicated controllers.

#### Files added

- `js/app/controllers/groups-controller.js`
  - Adds `GroupsController` with private group-editor mode and selected group ID.
  - Owns filter-chip rendering, All Groups selection, group overflow menus, group editor open/close/save, create/rename/delete, and group-delete undo.
  - Reuses GroupManager for domain rules and the shared transaction coordinator for persistence.
  - Owns group-specific document and dialog event bindings, with an explicit destroy method.
- `js/app/controllers/context-menu-controller.js`
  - Adds `ContextMenuController` with private active-link identity.
  - Owns context-menu open/close, viewport positioning, current/new-tab navigation, edit/delete delegation, clipboard copy and fallback, keyboard navigation, focus restoration, outside-pointer handling, Escape, and window-blur handling.
  - Delegates edit/delete to LinkFormController; does not duplicate link-domain or persistence logic.
  - Stores and removes its event listeners through initialize/destroy methods.

#### Files changed

- `newtab.html`: adds GroupsController and ContextMenuController scripts before `newtab.js`.
- `newtab.js`:
  - Removes group-editor and active-context-link mutable globals.
  - Removes group filter rendering, group editor, group CRUD/undo, context-menu positioning/actions/clipboard/keyboard functions.
  - Creates both controllers with explicit dependencies.
  - Delegates filter rendering to GroupsController and initialization of group/context event listeners to their respective controllers.
  - Keeps `render()` as a small coordinator that renders group filters and shortcut cards.
- `tests/core.test.js`: moves group UI assertions to GroupsController and updates the VM test harness for the added controllers.
- `tests/settings.test.js`: updates feedback/group boundary checks and settings function extraction to the new source layout.
- `tests/architecture.test.js`: verifies script load order, group/context controller ownership, and that those workflows are absent from `newtab.js`.

#### Test investigation history

| Workflow run | Commit | Result | Finding / action |
|---|---|---:|---|
| [51931396154](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931396154) | `53b0a7f5` | Unit 147/153; Browser cancelled; Release 8/8 | Six source-layout assertions still expected group markup and group-editor references in `newtab.js`; the VM harness also needed the new controller dependencies. Tests were updated to inspect GroupsController and provide the controller stubs. |
| [51931582903](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931582903) | `3ef153af` | All jobs passed | Unit 153/153, Browser 26/26, Release 8/8. Verified group and context-menu extraction before 5.0.4 version/documentation alignment. |

#### Stage 4 implementation verification

The implementation run [51931582903](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931582903) completed successfully:
- Unit: 153/153 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.

Source metadata, Changelog, README, documentation index, and architecture documentation were then advanced to 5.0.4. The final workflow for the complete 5.0.4 branch head is [51931995937](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51931995937); it completed successfully with all three jobs passing.

#### Stage 4 exit decision

- GroupsController extraction: **implemented**.
- ContextMenuController extraction: **implemented**.
- Group create/rename/delete/undo and context-menu mouse/keyboard/navigation/copy flows: **passed** in implementation CI.
- Source version metadata aligned to 5.0.4: **yes**.
- Final CI on the complete 5.0.4 branch head: **passed** in run 51931995937.
- Stage 4 exit decision: **complete**.


### Stage 5 — 5.0.5 Settings Architecture: execution record

**Branch:** `feature/5.0.5-settings-architecture`  
**Parent:** `feature/5.0.4-groups-context-menu`  
**Implementation scope:** move settings draft state, appearance/widget/background controls, preview, save/cancel, and settings event wiring into SettingsController.

#### Files added

- `js/app/controllers/settings-controller.js`
  - Adds `SettingsController` with private settings draft, staged background blob, original background image ID, preview object URL, system-theme media query, and initialization state.
  - Owns settings normalization, theme application, widget enablement and widget settings registry integration.
  - Owns Appearance/Widgets navigation, widget-specific settings views, background color presets, image preview, image validation/upload/removal, fit preview, Save/Cancel, and dialog locking during asynchronous persistence.
  - Uses injected SettingsManager, BackgroundManager, WidgetSettingsRegistry, application state, transaction callback, DOM lookup and feedback.
  - Supplies `getDraftOrCurrentSettings()` so Calendar and Weather read the active draft without gaining direct access to private draft state.
  - Restricts accent-selection handlers to `.accent-options [data-accent]`, preventing the root `<html>` element from matching the control selector.

#### Files changed

- `newtab.html`: loads SettingsController after its existing dependencies and before `newtab.js`.
- `newtab.js`:
  - Removes settings draft/background preview globals and the inline settings workflow implementations.
  - Creates SettingsController with explicit dependencies and delegates settings initialization.
  - Retains only narrow adapters needed by backup restore and widget startup.
  - Routes Calendar and Weather settings reads through `getDraftOrCurrentSettings()`.
  - Removes direct settings event bindings from the entry point.
  - Current size: 234 lines, compared with 1,028 lines at the v5.0.0 baseline.
- `tests/settings.test.js`: moves settings architecture assertions to SettingsController, including preview, widget settings, save/cancel, dialog locking and Appearance default.
- `tests/background.test.js`: verifies background persistence and application through SettingsController.
- `tests/calendar.test.js`: verifies Calendar draft access through SettingsController.
- `tests/browser/user-flows.test.js`: reads the active background draft through the controller's public getter.
- `tests/core.test.js`: updates the New Tab VM harness for SettingsController dependencies.
- `tests/architecture.test.js`: enforces script load order, controller ownership and removal of settings state/workflows from `newtab.js`.

#### Test investigation history

| Workflow run | Commit | Result | Finding / action |
|---|---|---:|---|
| [51932523843](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51932523843) | `7aa...` | Unit 151/154; Browser cancelled; Release 8/8 | Stale tests expected settings functions/state in `newtab.js`; assertions were moved to SettingsController and the VM harness was extended. |
| [51932744516](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51932744516) | `7f...` | Unit 154/154; Browser 25/26; Release 8/8 | Browser test still referenced the removed `settingsDraft` lexical variable. It was updated to use `settingsController.getDraftOrCurrentSettings()`. |
| [51933010923](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51933010923) | `...` | All jobs passed | Unit 154/154, Browser 26/26, Release 8/8. Verified the SettingsController implementation before version/documentation alignment. |

#### Stage 5 implementation verification

The implementation run [51933010923](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51933010923) completed successfully:
- Unit: 154/154 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.

Source metadata, Changelog, README, documentation index, and architecture documentation were then advanced to 5.0.5. The final workflow for the complete 5.0.5 branch head is [51934665274](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934665274); all three jobs completed successfully.

#### Stage 5 exit decision

- SettingsController extraction: **implemented**.
- Settings draft/preview/save/cancel, widget settings and background flows: **passed** in implementation CI.
- Accent selector scope: **corrected** and covered by architecture assertions.
- Source version metadata aligned to 5.0.5: **yes**.
- Final CI on the complete 5.0.5 branch head: **passed** in run 51934665274.
- Stage 5 exit decision: **complete**.


### Stage 6 — 5.0.6 Backup and Widgets: execution record

**Branch:** `feature/5.0.6-backup-widgets`  
**Parent:** `feature/5.0.5-settings-architecture`  
**Implementation scope:** move backup export/import/restore coordination and widget startup into dedicated controllers.

#### Files added

- `js/app/controllers/backup-controller.js`
  - Adds `BackupController` with private pending-import state.
  - Owns export button handling, backup-file reading, restore confirmation, cancellation, restore transaction coordination, icon/background restoration, and post-restore UI refresh.
  - Reuses BackupManager for backup parsing/format validation and the shared transaction coordinator for data replacement.
  - Applies both theme and widget settings after a successful restore so imported widget enablement is reflected immediately.
  - Provides initialize/destroy methods for event ownership.
- `js/app/controllers/widget-lifecycle-controller.js`
  - Adds `WidgetLifecycleController` to coordinate Google Search, Calendar, and Weather startup.
  - Separates `initializeSearchWidget()` from `initializeDashboardWidgets()` to preserve the existing timing: Google Search is initialized before storage loading; Calendar and Weather are initialized after settings are loaded.
  - Supplies live settings getters to Calendar and Weather through SettingsController.
  - Provides a teardown hook for widgets that expose destroy methods.

#### Files changed

- `newtab.html`: adds BackupController and WidgetLifecycleController after their dependencies and before `newtab.js`.
- `newtab.js`:
  - Removes the mutable `pendingBackupImport` variable and all inline backup export/import/restore handlers.
  - Removes direct Google Search, Calendar, and Weather initialization.
  - Instantiates BackupController and WidgetLifecycleController and delegates their lifecycle.
  - Preserves Google Search startup before storage loading, then initializes dashboard widgets after SettingsController.
  - Current size: 170 lines, compared with 1,028 lines at the v5.0.0 baseline.
- `tests/core.test.js`: adds direct coverage for WidgetLifecycleController idempotent initialization and BackupController restore behavior, including icon mutation reset, background cleanup, active-group reset, and settings reapplication.
- `tests/architecture.test.js`: verifies script load order, controller ownership, and absence of backup/widget startup logic from `newtab.js`.
- `tests/settings.test.js`, `tests/calendar.test.js`, and `tests/weather.test.js`: update source-boundary assertions to the extracted controllers.

#### Test investigation history

| Workflow run | Commit | Result | Finding / action |
|---|---|---:|---|
| [51933889556](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51933889556) | `0e27d930` | Unit 151/155; Browser cancelled; Release 8/8 | Four source-boundary assertions still expected backup/widget behavior inside `newtab.js`; tests were moved to the extracted modules. |
| [51934065733](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934065733) | `0d2b7cbf` | Unit 152/155; Browser cancelled; Release 8/8 | Remaining assertions still expected inline calendar getter, backup confirmation and Weather initialization; the tests were redirected to WidgetLifecycleController and BackupController. |
| [51934392377](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934392377) | `4b4ada85` | Unit 155 tests; 2 failed | Calendar getter regex did not allow spacing and a cross-realm array comparison failed despite matching values. Assertions were corrected and the cross-realm value normalized before comparison. |
| [51934576355](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934576355) | `fb897d11` | All jobs passed | Unit 157/157, Browser 26/26, Release 8/8. Verified BackupController and WidgetLifecycleController before version/documentation alignment. |

#### Stage 6 implementation verification

The implementation run [51934576355](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934576355) completed successfully:
- Unit: 157/157 passed.
- Chromium browser: 26/26 passed.
- Release integrity: 8/8 passed.

Source metadata, Changelog, README, documentation index, and architecture documentation were then advanced to 5.0.6. The final workflow for the complete 5.0.6 branch head was [51934938402](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51934938402); all three jobs passed: Unit 157/157, Chromium browser 26/26, Release integrity 8/8.

#### Stage 6 exit decision

- BackupController extraction: **implemented**.
- WidgetLifecycleController extraction: **implemented**.
- Backup export/import/restore and dashboard widget initialization: **passed** in implementation CI.
- Source version metadata aligned to 5.0.6: **yes**.
- Final CI on the complete 5.0.6 branch head: **passed** in run 51934938402.
- Stage 6 exit decision: **complete**.


## 5.0.8 final documentation and release-governance follow-up

The implementation branch `feature/5.0.8-final-validation` contains the final composition-root integration and the staged controller extraction. The documentation follow-up is maintained separately on `docs/5.0.8-documentation-refresh`, based directly on that branch.

This follow-up aligns the canonical guides with the implementation:
- `newtab.js` is the minimal bootstrap; DashboardController is the composition root.
- ApplicationState, Application, LinksView, and the six feature/lifecycle controllers have explicit ownership documented.
- Startup ordering and controller teardown are described as runtime contracts.
- Chrome Sync, local IndexedDB assets, v1/v2/v3 backup compatibility, and replace-on-restore semantics are documented.
- The broad host permission and third-party favicon fallback are disclosed in the security guide.
- Unit, browser, release-integrity, optional accessibility, and optional performance suites are distinguished accurately.
- Current source version is separated from the latest published release.

### Evidence boundary

This documentation update does not claim that CI passed on the final candidate commit, that manual Chrome checks were completed, or that cross-profile Sync/security/accessibility testing was performed. Record those results against the exact candidate SHA in `docs/RELEASE_CANDIDATE_5.0.8.md` before publication.

### Stage 8 status

- Final source integration: present on `feature/5.0.8-final-validation`.
- Version metadata: source files report 5.0.8.
- Current documentation refresh: in progress on `docs/5.0.8-documentation-refresh`.
- Final candidate CI evidence: must be verified for the final commit; earlier stage runs are not substitutes.
- Publication/tag: not performed by this documentation change.
