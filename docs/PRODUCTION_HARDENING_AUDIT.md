# Production Hardening Audit

**Project:** QuickLinks (Chrome Extension, Manifest V3)  
**Audit baseline:** `main` at commit `8d6a4d5e1a3113383fc4ae2f6e75f7e76ac22d61`  
**Manifest version at baseline:** `3.9.0`  
**Audit date:** 2026-12-18  
**Status:** Findings documented; remediation not started.

> This document records a repository-level code and configuration review. It is not a security certification, penetration test, or validation on physical Chrome installations. Findings distinguish observed implementation facts from risks that require reproduction. Do not mark an item resolved solely because a proposed change was merged; its acceptance criteria and regression tests must pass.

## 1. Executive summary

QuickLinks has a useful automated quality foundation: unit tests, Chromium extension integration tests, release-integrity tests, a generation/chunk-based Chrome Sync persistence design, and bounded network response handling in the site-title fetcher.

The highest-priority areas for additional assurance are:

1. Cross-device consistency and recovery for Chrome Sync.
2. Network destination policy for automatic metadata and favicon retrieval.
3. Enforceable repository governance and release gates.
4. Release/version/documentation consistency.
5. Failure-atomic backup restore and IndexedDB lifecycle handling.

No application code was changed as part of this audit. The work in this branch is documentation-only.

## 2. Scope and evidence standard

### Reviewed

- `manifest.json`
- `js/storage.js` (including `IconDatabase` and `StorageService`)
- `js/site-title.js`
- `.github/workflows/tests.yml`
- `README.md`
- Existing release and repository audit documentation
- Repository branches, tags, releases, pull requests, recent commits, and available workflow results

### Not fully verified

- Running the extension in a locally installed stable Chrome on multiple physical devices.
- A reproducible two-device Chrome Sync race.
- End-to-end behavior of every favicon, weather, calendar, import, and restore path.
- Effective branch protection/rulesets: the repository API request for governance settings was not authorized in this audit session. A prior audit document reports missing protection, but that historical statement is not treated as current proof.
- External service availability, privacy behavior, and long-term API compatibility.
- Manual screen-reader, keyboard-only, and real-device performance testing.

### Severity definitions

- **P0 — Critical:** credible risk of unrecoverable user-data loss, security compromise, or release integrity failure; investigate before further feature work.
- **P1 — High:** material security, reliability, or governance risk; should be addressed before the next stable release.
- **P2 — Medium:** maintainability, compatibility, or quality risk with a reasonable workaround.
- **P3 — Low:** improvement that does not currently block safe operation.

Confidence labels:
- **Observed:** directly visible in the reviewed source/configuration.
- **Risk to validate:** plausible consequence; requires a targeted reproducer or runtime test before claiming the defect is confirmed.
- **Unverified:** current repository/account state could not be established with available permissions.

## 3. Findings register

### PH-001 — Cross-device Chrome Sync conflict and lost-update policy

- **Severity:** P0 (data integrity)
- **Confidence:** Risk to validate
- **Area:** Persistence / synchronization
- **Evidence:** `js/storage.js`; generation-based chunk storage and a locally tracked loaded generation are present. The design uses Chrome Sync as the shared persistence layer.
- **Risk:** A browser-local lock cannot coordinate independent Chrome profiles/devices. Two devices can read the same generation, independently write new generations, and race while updating shared metadata. Chrome Sync does not provide an application-level atomic compare-and-swap transaction. The exact user-visible outcome depends on write ordering, sync propagation, and conflict handling; a lost update has not been reproduced in this audit.
- **Required investigation:**
  1. Model writes from two independent profiles starting from the same generation.
  2. Determine how stale metadata, partially propagated chunks, quota errors, and delayed sync events are handled.
  3. Define an explicit conflict policy: detect, preserve both candidate states where possible, and ask the user to resolve rather than silently overwrite.
- **Acceptance criteria:**
  - A documented consistency model states what Chrome Sync can and cannot guarantee.
  - A stale writer cannot silently report a durable successful update when its generation has been superseded.
  - Conflict detection preserves recoverable user data and provides an actionable UI message.
  - Tests cover concurrent writers, out-of-order chunk propagation, missing chunks, quota failure, and retry/reload.
  - A manual test protocol is executed with two independent Chrome profiles/devices; results are recorded.
- **Do not:** claim distributed locking or full multi-device transactionality using Web Locks alone.

### PH-002 — Broad host permissions and automatic network destination policy

- **Severity:** P1 (security/privacy)
- **Confidence:** Observed permission; network impact requires validation
- **Area:** Manifest / metadata and favicon fetching
- **Evidence:** `manifest.json` declares `http://*/*` and `https://*/*` under `host_permissions`. `js/site-title.js` performs a credential-omitting GET with redirects enabled, bounded connection/body timeouts, a response-size cap, and HTML content-type checks.
- **Risk:** Broad host access increases the extension's network authority. Automatic retrieval may contact destinations the user did not intend to expose to an extension, including private-network or local endpoints. Redirect-following means validating only the initial URL is insufficient. This audit has not demonstrated a working exploit or confirmed Chrome's exact enforcement behavior for every destination class.
- **Required investigation:**
  1. Trace every network-capable module and enumerate required origins.
  2. Test redirects to loopback, RFC1918, link-local, IPv6 local, and other non-public destinations.
  3. Assess DNS rebinding and redirect chains where applicable.
  4. Determine whether optional host permissions or explicit user-initiated retrieval can preserve product behavior with less privilege.
- **Acceptance criteria:**
  - A documented network policy defines permitted schemes, host classes, redirect behavior, and user consent.
  - Private/local destinations and redirect targets are handled according to that policy and covered by tests.
  - Host permissions are reduced to the least privilege that supports approved features, or a documented technical rationale explains why broader access is unavoidable.
  - Metadata retrieval failure never prevents manual link creation or editing.
  - No credentials, cookies, or authorization headers are sent to arbitrary target sites.
- **Do not:** remove intranet support without a product decision and compatibility assessment.

### PH-003 — Branch protection and merge-gate enforcement

- **Severity:** P1 (release governance)
- **Confidence:** Unverified current state
- **Area:** GitHub repository settings
- **Evidence:** `.github/workflows/tests.yml` defines unit, Chromium browser integration, and release-integrity jobs. The repository API request to inspect current branch protection/rulesets was not authorized during this audit. Historical audit documentation reports missing protection; that is not sufficient to assert the current state.
- **Risk:** If required checks are not enforced on `main`, a PR may be merged despite failed or skipped CI, or direct/force pushes may bypass review.
- **Required investigation:**
  1. Inspect effective rulesets and classic branch protection for `main`.
  2. Confirm required status-check names match the current workflow jobs.
  3. Confirm direct pushes, force pushes, and branch deletion are restricted as intended.
- **Acceptance criteria:**
  - `main` requires PR-based changes.
  - Unit, browser, and release-integrity checks are required and must pass for the latest PR head.
  - Force-push and deletion restrictions are enabled.
  - Any bypass actors are explicitly documented and minimized.
  - A controlled test confirms the rules are enforced, not merely configured.
- **Owner decision:** repository administrator must approve and configure the rules.

### PH-004 — Release metadata and documentation drift

- **Severity:** P1 (release integrity)
- **Confidence:** Observed
- **Area:** README / release notes / tags
- **Evidence:** At audit time, the repository contains a `v3.9.0` release/tag, while `README.md` still describes 3.9.0 as an unpublished release candidate and identifies 2.2.0 as the latest published release. `docs/RELEASE_NOTES_3.9.0.md` and older audit documents also contain pre-publication gating language. The audit baseline `main` commit is later than the commit referenced by the 3.9.0 tag.
- **Risk:** Users and maintainers cannot reliably identify the shipped source, supported version, and outstanding release gates. Changes merged after the release tag are not part of that tagged release.
- **Required investigation:**
  1. Compare manifest/package/lockfile versions, release tag, release commit, and current main.
  2. Separate historical audit snapshots from current status documents.
  3. Decide whether post-tag changes require a patch release or belong in the next planned release.
- **Acceptance criteria:**
  - README identifies the actual latest published release and links to it.
  - Release notes accurately describe the tagged commit only.
  - Historical audit documents are clearly labeled with their snapshot date and are not presented as current state.
  - A release-integrity test checks version/tag/documentation consistency where practical.
  - Every published release identifies its exact source commit.

### PH-005 — Backup import/restore failure atomicity

- **Severity:** P1 (data integrity)
- **Confidence:** Risk to validate
- **Area:** Backup / persistence / IndexedDB
- **Evidence:** `js/backup-manager.js` performs structural validation and `js/storage.js` stores icons in IndexedDB while application data uses Chrome Sync.
- **Risk:** Restore spans distinct persistence systems. If application data and icon records are updated in separate operations, a failure midway may leave missing icons, orphaned records, or a partially restored state. The audit has not yet established whether the complete restore path has a rollback/commit protocol.
- **Required investigation:**
  1. Trace the full import/restore call graph, including icon writes, storage writes, cleanup, and UI success reporting.
  2. Inject failures after each persistence boundary.
  3. Verify that the previous valid dataset remains recoverable.
- **Acceptance criteria:**
  - Restore is staged and validated before replacing active data.
  - Any failed restore leaves the previous dataset usable or provides a deterministic recovery path.
  - Orphaned icon records are detected and safely cleaned without deleting referenced icons.
  - Tests cover malformed, oversized, legacy, truncated, and interrupted backups.
  - Success is reported only after all required persistence operations complete.

### PH-006 — IndexedDB connection lifecycle

- **Severity:** P2 (reliability)
- **Confidence:** Observed gap in reviewed implementation; impact requires runtime validation
- **Area:** `IconDatabase` in `js/storage.js`
- **Evidence:** The reviewed `open()` path caches a database promise and handles open errors and blocked upgrades. Explicit `db.onversionchange` handling and closing/resetting the cached connection are not present in the reviewed implementation.
- **Risk:** Schema upgrades or other connection lifecycle events may leave a stale connection or block upgrades in future versions.
- **Acceptance criteria:**
  - Version-change events close the old connection and invalidate the cached promise.
  - Blocked upgrades produce a recoverable, user-safe state.
  - Tests cover upgrade, blocked, close, reopen, and transaction-abort paths.

### PH-007 — Application entry point has broad coordination responsibilities

- **Severity:** P2 (maintainability)
- **Confidence:** Observed architectural concern
- **Area:** `newtab.js`
- **Evidence:** The entry point coordinates initialization, UI event wiring, rendering, settings, links, groups, and other modules.
- **Risk:** Changes in one feature can create unintended coupling and make isolated tests harder. File size alone is not the defect; responsibility overlap and dependency direction are.
- **Acceptance criteria:**
  - Responsibilities and module boundaries are documented.
  - Business operations are moved behind explicit application services incrementally.
  - UI modules do not directly duplicate persistence rules.
  - Refactoring preserves existing behavior with regression tests and small reviewable PRs.
- **Constraint:** No large rewrite or behavior change as part of a cleanup-only refactor.

### PH-008 — Global script scope and implicit load-order dependencies

- **Severity:** P2 (maintainability)
- **Confidence:** Observed architectural concern
- **Area:** `newtab.html` and JavaScript modules
- **Evidence:** The application uses classic scripts and shared global objects; consumers depend on other scripts having loaded first.
- **Risk:** Implicit dependencies increase the chance of initialization-order defects and make modules harder to test independently.
- **Acceptance criteria:**
  - Script dependency order is documented and tested.
  - Module APIs and ownership of global names are explicit.
  - Any ES module migration is isolated, justified, and verified against Manifest V3/CSP and extension packaging.
- **Constraint:** Do not combine module-system migration with unrelated feature work.

### PH-009 — Static analysis and formatting gates are incomplete

- **Severity:** P2 (quality/maintainability)
- **Confidence:** Observed in reviewed package/workflow configuration
- **Area:** package scripts / CI
- **Evidence:** The reviewed workflow runs `npm test`, `npm run test:browser`, and `npm run test:release`. A dedicated lint/format check and coverage threshold were not present in the reviewed workflow.
- **Risk:** Style regressions, suspicious patterns, and untested critical branches may pass CI.
- **Acceptance criteria:**
  - Adopt a narrowly scoped ESLint configuration compatible with the existing codebase.
  - Add formatting verification without forcing unrelated mass reformatting.
  - Publish coverage reports and establish thresholds from measured baseline data.
  - New checks run in CI and fail on violations.
- **Constraint:** Avoid arbitrary coverage percentages before measuring current coverage.

### PH-010 — Network fetcher security regression coverage

- **Severity:** P1 (security assurance)
- **Confidence:** Observed test gap to validate against current test inventory
- **Area:** `js/site-title.js` and favicon fetching
- **Evidence:** The site-title fetcher has useful controls including URL parsing, HTTP(S)-only validation, rejection of embedded credentials, omitted credentials, timeouts, streamed body-size limiting, and content-type checks. Redirects are followed.
- **Risk:** Edge cases around redirects, IP address forms, IPv6, malformed responses, oversized streaming bodies, and local destinations may not be adequately covered.
- **Acceptance criteria:**
  - Tests cover redirect chains and redirect destinations.
  - Tests cover loopback, private, link-local, IPv6 local, credentials, malformed URLs, and unusual IP representations.
  - Tests cover timeout during connection and body streaming, incorrect content type, and size-limit enforcement.
  - All security policy decisions are documented and consistent across title and favicon fetchers.

### PH-011 — External service resilience and stale-data semantics

- **Severity:** P2 (availability)
- **Confidence:** Risk to validate
- **Area:** Weather / calendar / favicon providers
- **Evidence:** The project integrates external services and contains caching/fallback logic in parts of the application.
- **Risk:** API changes, rate limiting, network outage, or stale cached data may produce blank widgets or misleadingly current-looking information.
- **Acceptance criteria:**
  - Each integration documents timeout, retry/backoff, cache TTL, and fallback behavior.
  - Stale data is distinguishable from fresh data where that distinction matters.
  - A provider outage does not block unrelated dashboard functions.
  - Tests simulate offline, timeout, malformed response, and provider error cases.

### PH-012 — Accessibility and real-device performance validation

- **Severity:** P2 (usability/quality)
- **Confidence:** Partial automated coverage observed; manual validation outstanding
- **Area:** UI / accessibility / performance
- **Evidence:** Browser tests include accessibility checks using axe-core. The configured gate treats serious and critical findings as failures; lower-severity findings may remain report-only.
- **Risk:** Automated DOM checks do not fully validate keyboard workflows, focus restoration, screen-reader announcements, contrast in all themes, or performance on lower-powered devices.
- **Acceptance criteria:**
  - Keyboard-only tests cover all primary flows and dialogs.
  - Focus is restored correctly after modal/toast interactions.
  - Screen-reader labels and live announcements are manually verified.
  - Moderate/minor axe findings are tracked and triaged.
  - Performance measurements include a documented representative device and repeatable methodology.

## 4. Priority and sequencing

| Order | Finding | Priority | Workstream |
|---:|---|---|---|
| 1 | PH-001 | P0 | Cross-device data integrity |
| 2 | PH-002 | P1 | Network security and permissions |
| 3 | PH-003 | P1 | Repository governance |
| 4 | PH-004 | P1 | Release integrity and documentation |
| 5 | PH-005 | P1 | Backup/restore reliability |
| 6 | PH-010 | P1 | Network security regression tests |
| 7 | PH-006 | P2 | IndexedDB lifecycle |
| 8 | PH-007 | P2 | Application boundaries |
| 9 | PH-008 | P2 | Module dependency management |
| 10 | PH-009 | P2 | Static analysis and formatting |
| 11 | PH-011 | P2 | External service resilience |
| 12 | PH-012 | P2 | Accessibility and performance |

## 5. Proposed execution plan

### Phase A — Confirm the highest-risk assumptions

- [ ] Reproduce or disprove PH-001 with two independent Chrome profiles.
- [ ] Map every network request and test redirect/private-network behavior for PH-002/PH-010.
- [ ] Obtain an authorized view of effective `main` branch rules for PH-003.
- [ ] Reconcile the 3.9.0 tag, release commit, README, and release notes for PH-004.
- [ ] Trace restore operations and inject failures for PH-005.

**Exit gate:** each P0/P1 item has reproducible evidence, a decision, and approved acceptance criteria.

### Phase B — Implement bounded remediations

- [ ] Implement the approved Sync conflict/recovery policy.
- [ ] Implement least-privilege network access and destination policy.
- [ ] Enforce required checks and branch rules.
- [ ] Correct release documentation and integrity automation.
- [ ] Make backup restore failure-safe.

**Exit gate:** targeted regression tests pass, full CI passes, and each PR contains a risk/rollback note.

### Phase C — Maintainability and quality

- [ ] Address IndexedDB lifecycle.
- [ ] Extract application services incrementally.
- [ ] Document module dependencies or plan a separate ES module migration.
- [ ] Add lint/format/coverage reporting.
- [ ] Improve external service fallback and manual accessibility/performance validation.

**Exit gate:** no unrelated behavior changes, measurable test coverage, and updated architecture documentation.

## 6. Change-control rules for this hardening effort

1. One finding or tightly related set of findings per PR.
2. No feature additions during security/reliability remediation.
3. No broad refactor mixed with a security fix.
4. Every fix must include a regression test or a documented reason why automation is not feasible.
5. Never claim a risk is fixed based only on code inspection; record test evidence.
6. Do not merge a PR with failing or missing required checks.
7. Do not publish a release until the release commit, manifest version, tag, README, and release notes agree.
8. Preserve user data first: migrations and restore paths require backup and rollback strategies.
9. Keep this audit as a dated baseline; append verification evidence or create a new dated audit rather than silently rewriting historical findings.

## 7. Audit limitations and sign-off

This is a repository-level engineering audit based on the source and GitHub state available on 2026-12-18. It does not certify the extension as secure, prove a multi-device data-loss defect, or replace runtime security testing.

**No remediation has been performed by this document-only change.** Findings marked `Risk to validate` or `Unverified` must be confirmed before being represented as proven defects.

**Recommended next decision:** approve Phase A only. Do not begin broad implementation until the P0/P1 assumptions have been reproduced, scoped, and converted into testable engineering tasks.


## Follow-up — QuickLinks 5.0.8 documentation baseline

**Follow-up date:** 2026-12-26  
**Scope:** documentation accuracy and traceability only; this is not a remediation sign-off.

The 5.0.8 documentation baseline now explicitly records the risks and boundaries that must remain visible to maintainers:
- Chrome Sync is asynchronous and does not provide distributed locking or compare-and-swap.
- HTTP/HTTPS host permissions are broad and support arbitrary website metadata retrieval.
- The favicon fallback may disclose the requested domain/URL to Google's favicon service.
- Custom icon/background image bytes are profile-local unless exported.
- Restore replaces the current dataset rather than merging it.
- Automated CI does not establish manual accessibility, cross-profile concurrency correctness, or penetration-test completion.

**No finding is marked resolved by this documentation work.** PH-001 through PH-005 remain open until their own acceptance criteria are met and evidence is recorded. The current guide set is indexed in `docs/README.md`.
