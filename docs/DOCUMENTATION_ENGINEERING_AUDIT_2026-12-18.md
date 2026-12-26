# Documentation Engineering Audit — 2026-12-18

## 1. Executive summary

**Target:** `maintenance/4.0-production-hardening-audit`  
**Reviewed head:** `466daef372ca933c0bdff13bd17ce756004d15b1`  
**Comparison baseline:** `main` at `8d6a4d5e1a3113383fc4ae2f6e75f7e76ac22d61`  
**Related change:** [PR #42](https://github.com/farahbakhsh3/QuickLinks/pull/42)

The documentation redesign is a substantial improvement in information architecture: current user guidance is separated from historical audits, the README is shorter, and dedicated guides exist for architecture, features, storage/recovery, security, testing, and releases.

However, **the documentation set is not yet ready to be treated as an authoritative engineering specification**. The audit found one definite automated-validation contradiction, several source-to-documentation accuracy defects, incomplete privacy and persistence boundaries, and a significant design-traceability gap.

This review is static. It compares repository files, source code, tests, manifest/package configuration, workflow configuration, Git history, pull requests, tags, and published release metadata. It does not claim that a local Chrome runtime, two-profile Sync test, penetration test, or manual accessibility audit was executed.

## 2. Scope and method

### Current documents reviewed

- Root: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`
- Current guides: `docs/README.md`, `ARCHITECTURE.md`, `FEATURES.md`, `DATA_STORAGE_AND_RECOVERY.md`, `SECURITY_AND_PRIVACY.md`, `TESTING.md`, `RELEASING.md`, `EXTENSION_ID.md`, `RELEASE_NOTES_3.9.0.md`, `PRODUCTION_HARDENING_AUDIT.md`
- Historical records: archived architecture review, widget-settings design, reliability, security, browser testing, performance, accessibility, release audit, and repository audit documents.
- Implementation/configuration: `manifest.json`, `package.json`, `package-lock.json`, `.github/workflows/tests.yml`, `newtab.html`, `newtab.js`, storage/transaction/backup/site-title/icon/settings/calendar/weather modules.
- Tests: architecture, core, reliability, settings, calendar, weather, browser integration/user flows/accessibility/performance, and release integrity.
- GitHub evidence: PR history #1–#42, relevant merge chronology, `v3.9.0` tag and published release.

### Evidence labels

- **Confirmed:** directly established by source/configuration or repository metadata.
- **Strong inference:** follows from the implementation structure, but needs runtime reproduction for impact.
- **Unverified:** requires a local Chrome/device/account test or access not available during this review.

## 3. Findings

### DOC-001 — Release-integrity tests contradict the redesigned documentation structure

**Severity:** P1 — merge blocker  
**Confidence:** Confirmed

**Evidence**

`tests/release-audit.test.js` still requires these old root paths:

- `docs/SECURITY_HARDENING_V3.md`
- `docs/RELIABILITY_TESTING_3_1.md`
- `docs/BROWSER_INTEGRATION_TESTING_3_2.md`
- `docs/PERFORMANCE_OPTIMIZATION_3_3.md`
- `docs/ACCESSIBILITY_AUDIT_3_4.md`
- `docs/FINAL_RELEASE_AUDIT_3_5.md`
- `docs/ARCHITECTURE_REVIEW_3_0.md`
- `docs/RELEASE_HISTORY.md`
- `docs/WIDGET_SETTINGS.md`

The redesign moves these files to `docs/archive/`. The same test also requires every old path to be linked from `README.md`, although the new README intentionally points to the documentation index instead.

The test named `3.9.0 release candidate metadata and release notes are aligned` asserts that `docs/RELEASE_NOTES_3.9.0.md` contains the text `Release candidate`. The redesigned release notes correctly state `Published`.

**Impact**

The release-integrity job is expected to fail on this PR head. This is a deterministic assertion mismatch, not a speculative runtime issue.

**Required action**

Replace the obsolete assertions with the new documentation contract:
- require the canonical current guides and the documentation index;
- verify archived historical records exist under `docs/archive/` without requiring them to be linked from the root README;
- validate the published v3.9.0 state against the actual tag/release metadata;
- distinguish current `[Unreleased]` changelog entries from tagged release notes.

The release test should validate the intended documentation architecture, not freeze old filenames and old release status.

---

### DOC-002 — CSP description is factually incorrect

**Severity:** P1 — security-documentation defect  
**Confidence:** Confirmed

**Evidence**

`manifest.json` declares:

```text
object-src 'self'
```

But `docs/SECURITY_AND_PRIVACY.md` says the CSP “disallows object content.”

**Impact**

`object-src 'self'` does not mean “disallow all object content”; it permits same-origin extension resources. The current text overstates the restriction and may cause reviewers to believe the policy is stricter than it is.

**Required action**

Either:
1. change the policy to `object-src 'none'` after checking compatibility and updating the CSP/release tests; or
2. document the current directive accurately and explain its intended use.

Do not silently change the manifest in a documentation-only audit.

---

### DOC-003 — Favicon privacy disclosure omits a third-party endpoint

**Severity:** P1 — privacy transparency  
**Confidence:** Confirmed

**Evidence**

`js/icon-manager.js` constructs a Google favicon service URL:

`https://www.google.com/s2/favicons?domain_url=...`

The security guide discusses website-declared icons and fallback sources but does not clearly identify this Google endpoint as a recipient of the requested domain/URL information.

**Impact**

The statement that metadata is fetched locally can be read as if all icon discovery and retrieval are direct-to-site operations. That is incomplete. A third-party favicon endpoint receives a request containing the target domain URL. This is a privacy/data-flow fact even if no user account data is intentionally sent.

**Required action**

Add a network data-flow table listing:
- direct page metadata fetch;
- declared favicon URL fetch;
- Google favicon fallback endpoint;
- Open-Meteo geocoding and forecast endpoints;
- calendar year and lunar-calendar endpoints.

For each, identify the trigger, data sent, recipient, credentials policy, and fallback behavior. Then decide whether Google fallback remains an approved product dependency or should be removed/replaced.

---

### DOC-004 — Architecture overstates centralized storage ownership

**Severity:** P2 — architecture accuracy  
**Confidence:** Confirmed

**Evidence**

`docs/ARCHITECTURE.md` says `StorageService` owns persistence mechanics and feature modules should not invent independent storage formats.

However:
- `js/calendar/calendar-data-manager.js` directly reads/writes `chrome.storage.local` for calendar and lunar caches.
- `js/weather/weather-cache.js` owns a separate cache wrapper and uses local storage.
- The storage guide itself documents these separate local caches.

**Impact**

The architecture description suggests a more centralized persistence boundary than the implementation actually has. A maintainer could incorrectly assume every storage operation passes through `StorageService`.

**Required action**

Document two distinct persistence layers:
1. canonical user dataset persistence through `StorageService` and the `DataTransaction` mutation path;
2. feature-owned ephemeral/cache persistence for Weather and Calendar, with explicit key prefixes, TTL/expiry, validation, and failure semantics.

If centralization is a desired future architecture, record it as a target decision, not as current implementation.

---

### DOC-005 — DataTransaction guarantee is not described precisely enough

**Severity:** P2 — data-integrity semantics  
**Confidence:** Strong inference

**Evidence**

`js/data-transaction.js` serializes operations in one page queue and requests a browser Web Lock named `quicklinks-sync-data-transaction`. It reloads the latest persisted state after acquiring the lock. It also snapshots and rolls back icon mutations if the subsequent storage save fails.

This is useful coordination, but it does not create an atomic transaction spanning Chrome Sync and IndexedDB, nor does Web Locks coordinate independent Chrome profiles/devices.

**Impact**

The phrase “transaction” can be misread as a full ACID transaction. The current guide correctly warns about cross-profile limitations but does not describe the exact commit order and rollback boundary.

**Required action**

Document:
- lock scope (same browser profile/origin, not distributed);
- read-modify-write sequence;
- icon mutation order relative to Chrome Sync commit;
- rollback behavior and rollback failure reporting;
- what happens after the metadata generation has been committed;
- which paths bypass this mechanism (ephemeral caches and any direct maintenance operations).

Use “application-level serialized update with compensating icon rollback” where appropriate, not “atomic cross-store transaction.”

---

### DOC-006 — Backup documentation does not fully specify restore commit and rollback behavior

**Severity:** P1 — recovery documentation gap  
**Confidence:** Strong inference; full call graph/runtime failure behavior requires validation

**Evidence**

`BackupManager.validate()` returns normalized data and icon payloads. `BackupManager.read()` validates the JSON file and enforces a 25 MiB input limit and 18 MiB aggregate icon limit. The current storage architecture uses Chrome Sync for the canonical dataset and IndexedDB for icon blobs.

The current guides correctly state that restore replaces rather than merges, but do not give a precise step-by-step commit protocol or describe the recovery state if an icon write or Chrome Sync write fails partway through restore.

**Impact**

“Restore replaces the current dashboard dataset” is not enough for a production recovery guide. Users and maintainers need to know whether the old state is preserved, when success is reported, and how to recover from partial failure.

**Required action**

Trace and document the complete import call graph from the file input handler in `newtab.js` through validation, confirmation, icon persistence, dataset persistence, cleanup, and UI success reporting. Add fault-injection tests at every persistence boundary before making atomicity claims.

---

### DOC-007 — Extension identity guide is version-stamped and contains an unverified key-file assertion

**Severity:** P2 — operational documentation  
**Confidence:** Confirmed for stale wording; key-file availability unverified

**Evidence**

`docs/EXTENSION_ID.md` begins “QuickLinks 1.6.0 uses…” although the guide describes the current manifest's public key and current installation procedure. It also says the private key is supplied separately as `quicklinks-extension-private-key.pem`; the current repository tree does not contain that private key, and this review cannot verify that the user has that exact file.

**Impact**

The guide appears version-specific and may cause a maintainer to rely on a filename or key artifact that is not actually available.

**Required action**

Rewrite the opening as a current invariant derived from `manifest.json`. Describe the private key as an externally managed secret whose location/availability must be confirmed by the release owner. Do not state that a particular file is supplied unless that fact is verified.

---

### DOC-008 — “Immutable release snapshot” overstates GitHub tag/release guarantees

**Severity:** P2 — release governance accuracy  
**Confidence:** Confirmed

**Evidence**

The release notes call v3.9.0 an “immutable” release. GitHub release metadata currently reports `immutable: false`. A Git tag is a reference to a commit; unless repository policy prevents retargeting/deletion, it should not be described as technically immutable.

**Impact**

The documentation claims a repository guarantee that is not configured/verified.

**Required action**

Use “tagged source snapshot” or “published release snapshot.” Only use “immutable” after GitHub immutable-release protections or equivalent tag governance are enabled and verified.

---

### DOC-009 — Current architecture guide lacks explicit design decision records

**Severity:** P2 — design traceability  
**Confidence:** Confirmed

**Evidence**

The repository history contains an explicit staged quality roadmap:
- PR #24: 3.0 security hardening;
- PR #25: 3.1 reliability and behavioral testing;
- PR #26: 3.2 browser integration testing;
- PR #27: 3.3 performance/resource optimization;
- PR #28: 3.4 accessibility and UX reliability;
- PR #29: 3.5 final quality/release audit;
- PR #31: documentation/test audit after 3.x integration;
- PR #33/#34: architecture audit and icon-loading/regression improvements;
- PR #37: production hardening follow-up;
- PR #38: Weather startup refresh race;
- PR #39: deletion Undo behavior;
- PR #40: 3.9.0 release;
- PR #41: header spacing.

The new architecture guide describes the current structure but does not explain the rationale, alternatives, constraints, or accepted trade-offs behind important decisions such as broad host permissions, fixed extension identity, Chrome Sync generation/chunk persistence, local icon blobs, the shared widget settings registry, and the five-second Undo model.

**Impact**

The code map answers “where is it implemented?” but not “why is it designed this way?”, “which constraints must not be broken?”, or “which decisions are still provisional?” This is exactly the design-to-implementation gap raised in the request.

**Required action**

Introduce a small Architecture Decision Records (ADR) set, not another narrative mega-document. Each ADR should contain:
- context/problem;
- decision and status (accepted, superseded, or proposed);
- alternatives considered;
- consequences and trade-offs;
- implementation references;
- tests/acceptance evidence;
- migration/reversal notes.

Initial ADRs should cover:
1. Chrome Sync data model and conflict limitations;
2. local IndexedDB icon blobs and backup transfer;
3. network permissions and metadata/favicon retrieval;
4. shared widget settings draft/registry lifecycle;
5. backup replacement and recovery semantics;
6. extension ID stability and migration;
7. classic-script packaging/load-order constraints.

---

### DOC-010 — Design-stage records are archived but not mapped to current implementation

**Severity:** P2 — lifecycle traceability  
**Confidence:** Confirmed

**Evidence**

The archive retains stage-specific reports, but the current documentation index only identifies them generically as historical records. There is no single stage-to-deliverable matrix connecting the 3.0–3.5 quality roadmap to the final code paths, tests, PRs, and remaining gaps.

**Impact**

A maintainer cannot quickly tell whether a historical goal was:
- implemented and still present;
- implemented then superseded;
- partially implemented;
- only tested in a limited environment;
- left as an open risk.

**Required action**

Add a design/evolution map with columns:
`Stage / Goal / PRs / Current code / Tests / Evidence / Residual risks`.
Keep it concise and link to ADRs and archived reports. Do not copy entire historical audit content into a new document.

---

### DOC-011 — Current documentation contract is not itself tested

**Severity:** P2 — maintainability  
**Confidence:** Confirmed

**Evidence**

The release audit test currently encodes obsolete documentation filenames and release-candidate wording. There is no corresponding check that all links in the new documentation index resolve, that code paths in the code map exist, or that current docs do not use stale version/status labels.

**Impact**

Documentation drift is not detected in the same way source/test drift is detected. The previous failure mode can recur.

**Required action**

Add a focused documentation-integrity test that verifies:
- all local Markdown links resolve;
- canonical docs listed in `docs/README.md` exist;
- code paths in a structured code map exist;
- current docs contain no stale release-candidate wording for a published release;
- archived files are labeled historical;
- README and docs index agree on the canonical entry point.

Avoid brittle tests that assert every historical filename must appear in README.

---

### DOC-013 — Documentation index contains a broken release-history link

**Severity:** P2 — documentation navigation defect  
**Confidence:** Confirmed

**Evidence**

The redesigned tree moves `docs/RELEASE_HISTORY.md` to `docs/archive/RELEASE_HISTORY.md`, but `docs/README.md` still links to `RELEASE_HISTORY.md` in the current directory.

**Impact**

The documentation index contains a dead local link. This is a direct regression caused by the archive reorganization.

**Required action**

Point the link to `archive/RELEASE_HISTORY.md`, or remove it and state that the root `CHANGELOG.md` and GitHub Releases are the only maintained release-history references. Add a local Markdown-link integrity check so this class of defect is caught automatically.

---

### DOC-012 — Test documentation is accurate at command level but lacks evidence granularity

**Severity:** P3 — verification clarity  
**Confidence:** Confirmed

**Evidence**

`docs/TESTING.md` correctly lists test commands and suites and warns that test filenames do not guarantee coverage. It does not identify key scenario boundaries or the last verified commit/run for the current PR.

**Impact**

Readers know which suite to run but cannot distinguish source-level mocks from real browser integration, real network tests, or cross-profile tests without inspecting each test file.

**Required action**

For high-risk subsystems, add a compact matrix:
`Scenario / Test file / Mock vs browser / External network / What is not proven`.
Keep run IDs and commit SHAs in dated audit/release evidence, not in evergreen test instructions.

## 4. Design evolution and implementation traceability

The repository's 3.x design history is not just a sequence of version numbers. It was an ordered quality program:

| Stage | Intended objective | Main PR | Current implementation evidence | Documentation status |
|---|---|---:|---|---|
| 3.0 | Security and infrastructure hardening | #24 | Manifest permissions, URL validation, CSP, storage validation | Historical report exists; current security guide needs accurate data-flow and CSP detail |
| 3.1 | Reliability and behavioral testing | #25 | `DataTransaction`, validation, failure-path tests | Current storage guide explains part of it; no ADR for guarantees/limits |
| 3.2 | Browser integration | #26 | Playwright Chromium integration and user-flow tests | Current test guide maps suites, but scenario evidence is shallow |
| 3.3 | Performance/resource optimization | #27 | Icon fetch queue/concurrency and browser benchmark | Historical report only; no current performance budget/operational guide |
| 3.4 | Accessibility and UX reliability | #28 | axe-core tests, semantic calendar grid, keyboard navigation | Current guide mentions automation, but no current manual acceptance matrix |
| 3.5 | Final quality/release audit | #29 | release-integrity CI and audit records | Historical report; current release guide is process-oriented, not evidence-oriented |
| 3.x integration | Consolidation of docs and tests | #31 | architecture/release tests and documentation | The old test contract was not updated during the current redesign |
| 3.0 follow-up | Architecture/icon audit and hardening | #33/#34 | bounded icon loading and expanded regression coverage | Current architecture map omits some decision rationale |
| Production hardening | cross-profile Sync, network boundaries, governance, restore | #37 | generation checks, local Web Locks, lunar validation, CI checks | Risk register records residual work; cross-profile behavior still unverified |
| Weather startup | preserve in-flight initial request | #38 | request sequence invalidation only when effective settings change | Mentioned in changelog/release history, not in feature guide (acceptable unless troubleshooting guide is added) |
| Deletion UX | five-second independent Undo toasts | #39 | toast and compensating restore logic in `newtab.js` | Feature guide states behavior; no design decision record |
| 3.9.0 release | remove welcome hero, default Appearance settings | #40 | release tag `v3.9.0` | Release notes now correctly identify the published snapshot |
| Header spacing | visual separation between header and dashboard | #41 | `newtab.css` on current main | Correctly recorded as Unreleased in changelog after the 3.9.0 tag |

**Key conclusion:** the current documents mostly describe the *resulting system*, while the staged design intent, accepted trade-offs, and evidence chain are scattered across archived reports, changelog entries, PR descriptions, and test files. The missing layer is not more prose; it is structured decision and traceability records.

## 5. Cross-document consistency matrix

| Topic | Current canonical home | Assessment |
|---|---|---|
| Product overview and installation | `README.md` | Improved; current release link and broad permissions disclosed |
| Feature behavior | `docs/FEATURES.md` | Mostly aligned; add behavior boundaries for metadata and Undo expiry |
| Runtime structure/script order | `docs/ARCHITECTURE.md` | Script order is documented; persistence ownership is overstated |
| Storage/sync | `docs/DATA_STORAGE_AND_RECOVERY.md` | Good high-level model; transaction and restore failure semantics incomplete |
| Network/privacy | `docs/SECURITY_AND_PRIVACY.md` | CSP wording wrong; Google favicon endpoint omitted |
| Test commands/CI | `docs/TESTING.md` | Commands align with package/workflow; evidence granularity and doc integrity absent |
| Release process | `docs/RELEASING.md` | Good process outline; “immutable” guarantee must not be assumed |
| Extension identity | `docs/EXTENSION_ID.md` | Stable ID guidance useful; opening and key-file statement need correction |
| Release 3.9.0 | `docs/RELEASE_NOTES_3.9.0.md` | Correct published status and tag SHA; immutability wording should be softened |
| Design rationale | No current ADR set | Missing |
| Design-stage traceability | Archive + PR history | Missing consolidated matrix |
| Documentation quality gate | `tests/release-audit.test.js` | Currently stale and conflicts with redesign |

## 6. Prioritized remediation plan

### Gate 1 — Before merging PR #42

1. **DOC-001:** update release-integrity tests to the new canonical documentation architecture and published release status.
2. **DOC-002:** correct CSP wording.
3. **DOC-003:** disclose the Google favicon endpoint.
4. **DOC-007:** remove version-specific/private-key availability ambiguity.
5. **DOC-008:** remove unsupported “immutable” claims.
6. Run all three CI jobs on the final PR head and record the exact commit SHA.

### Gate 2 — Before treating docs as production engineering reference

1. **DOC-004/DOC-005:** align architecture/storage docs with actual persistence ownership and transaction semantics.
2. **DOC-006:** trace and test backup restore failure behavior before asserting recovery guarantees.
3. **DOC-009/DOC-010:** add ADRs and a stage-to-implementation traceability matrix.
4. **DOC-011:** add automated documentation integrity validation.

### Gate 3 — Ongoing maintenance

1. Expand scenario-level testing documentation for high-risk paths.
2. Keep historical audit snapshots immutable as historical evidence, but clearly label their baseline and status.
3. Update current docs in the same PR as source behavior changes.
4. Prefer links to canonical explanations over duplicated descriptions.

## 7. Overall assessment

| Dimension | Assessment |
|---|---|
| Information architecture | Improved substantially |
| User-facing feature accuracy | Mostly aligned; some behavior detail remains thin |
| Code-to-document mapping | Partial; important boundaries need correction |
| Storage/recovery semantics | Insufficiently precise for production maintenance |
| Security/privacy accuracy | Contains at least two material omissions/inaccuracies |
| Test and CI documentation | Commands align; integrity test contract is stale |
| Release documentation | Improved, but overstates immutability |
| Design rationale and evolution | Inadequate; ADRs and traceability matrix are missing |
| Historical record preservation | Good direction; needs explicit mapping to current state |

**Final verdict: CONDITIONAL — do not merge the documentation redesign until Gate 1 is complete.**

The redesign is a good structural foundation, but it is not yet an authoritative specification. The most important next step is to make the docs and the release-integrity tests agree, then correct the security and persistence descriptions, and finally add ADRs and a design-to-code evidence map. Do not respond to these gaps by recreating one large project-review document; keep the documentation modular and evidence-linked.


## Follow-up — 2026-12-26 documentation refresh

This dated audit remains an immutable record of the 2026-12-18 repository snapshot. The 5.0.8 documentation follow-up has since updated the current canonical guides and navigation:

- The root README and documentation index now distinguish the 5.0.8 source baseline from the latest published v4.2.2 release.
- The architecture guide reflects the current Application / DashboardController composition and controller ownership.
- Storage and restore semantics, broad host permissions, third-party favicon requests, and test/CI boundaries are described explicitly.
- Historical version-specific feature notes and dated audits remain historical records rather than being rewritten as current implementation truth.

This follow-up does not retroactively alter the findings or verdict in the original audit. It also does not establish that all engineering risks have been resolved. Any remaining discrepancy must be recorded with current source/test evidence in a new dated review.
