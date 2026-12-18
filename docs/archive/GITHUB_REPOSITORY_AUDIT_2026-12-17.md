# QuickLinks 3.0.0 — Final Release and Repository Audit

**Audit date:** 2026-12-17  
**Repository:** [farahbakhsh3/QuickLinks](https://github.com/farahbakhsh3/QuickLinks)  
**PR #37 merge commit:** `7ec334e0a56486c141f4f3e49165b9dd4b0436ff`

## Release identity

| Item | Value |
|---|---|
| Target version | 3.0.0 |
| Repository state | Release candidate — production hardening merged |
| Manifest version | 3.0.0 |
| Package version | 3.0.0 |
| Lockfile version | 3.0.0 |
| Latest published release | 2.2.0 |
| Public 3.0.0 tag/release | Not published |
| Latest merged PR | [#37](https://github.com/farahbakhsh3/QuickLinks/pull/37) |
| PR #37 merge commit | `7ec334e0a56486c141f4f3e49165b9dd4b0436ff` |

## GitHub repository status

| Metric | Snapshot |
|---|---:|
| Visibility | Public |
| Default branch | `main` |
| Language | JavaScript |
| License | GPL-3.0 |
| Stars / forks | 1 / 0 |
| Branches | 40 (including main) |
| Open pull requests | 0 |
| Closed pull requests | 37 |
| Merged pull requests | 35 |
| Closed without merge | 2 |
| Open issues | 0 |
| Protected branches | 0 |

### Pull-request reconciliation

There are no open pull requests and no outstanding unmerged implementation requests.

| PR | State | Explanation |
|---|---|---|
| #37 | Merged | Production hardening; squash-merged as `7ec334e`. |
| #36 | Merged | Final release audit after PR #34. |
| #35 | Merged | Post-merge documentation audit. |
| #34 | Merged | Icon-loading concurrency and architecture/test coverage. |
| #33 | Closed, not merged | Superseded by #34; no pending work. |
| #7 | Closed, not merged | Historical formatting-only request; branch is substantially stale and must not be reopened. |
| Other closed PRs | Merged | Included in the 35 merged PR count. |

PR #37 was reopened after its earlier closure, revalidated, and merged only after its exact head was confirmed mergeable and CI passed. The source branch `release/3.0.0-production-hardening` was then aligned to the new main commit; its comparison with main is now identical (0 ahead / 0 behind).

### Branch inventory

The repository has 40 branch refs. The inventory includes the default branch and historical feature/release/maintenance branches:

```text
archive/3.0.0-production-hardening-pre-sync
docs/v2.2.0-manual-verification
docs/3.0-post-merge-audit
feature/add-link-tile-group-context-v1.3.0
feature/auto-fetch-site-title
feature/cached-favicons-v1.2.0
feature/dashboard-widget-rail-v1.5.1
feature/fixed-extension-id-v1.6.0
feature/global-settings-v2.0.0
feature/group-inline-management-v1.7.0
feature/link-metadata-loading
feature/link-metadata-loading-v1.7.1
feature/persian-calendar-clock-widget-v1.5.0
feature/sync-auto-icon-sources-v1.4.0
feature/weather-widget-v1.8.0
feature/widget-settings-architecture-v2.1.0
fix/add-link-icon-preview-url-normalization-v1.3.1
fix/data-integrity-render-races
fix/discover-declared-favicons
fix/favicon-fallback-chain
fix/prettier-regression-tests-v1.2.1
fix/remove-topbar-weather-settings-button
fix/settings-checkboxes-2.0.2
fix/3.0-icon-loading-concurrency
hardening/v2.2.0
main
maintenance/3x-docs-test-audit
maintenance/3.0-architecture-test-audit
maintenance/3.0-release-audit-final
maintenance/3.0.1-post-merge-hardening
release/3.0-infrastructure-stability-security
release/3.0.0-finalization
release/3.0.0-production-hardening
release/3.1-reliability-behavioral-testing
release/3.2-browser-integration-testing
release/3.3-performance-resource-optimization
release/3.4-accessibility-ux-reliability
release/3.5-final-quality-release-audit
ui/group-filter-buttons
ux/non-modal-feedback
```

Many branches are historical and are not associated with an open PR. They do not represent active merge conflicts, but the branch list is cluttered. They were not mass-deleted because some may be useful for recovery or audit. The production-hardening branch was aligned to main after merge to prevent accidental reintroduction of its already merged commits.

**Branch protection finding:** GitHub reported `protected=false` for every listed branch, including `main`. CI and review requirements are therefore not enforced by branch protection. Configure a main-branch ruleset requiring successful `unit`, `browser`, and `release` checks, and disallow direct pushes/force pushes.

## PR #37 — production hardening merged

The PR changed 18 files (613 additions, 78 deletions) across persistence, calendar validation, accessibility, tests, CI, and documentation.

- Use Web Locks to serialize transactions across New Tab pages in one Chrome profile and reload persisted state after acquiring the lock.
- Check Chrome Sync generations before and after commit; reject detected stale writes and clean uncommitted chunks.
- Validate lunar API payloads and cached solar/Hijri date relationships; use valid stale cache when refresh fails.
- Make axe-core fail on serious/critical violations across six UI surfaces.
- Commit `package-lock.json`, use `npm ci` in browser CI, and test package/lockfile alignment.
- Add a 1,000 ms regression guardrail for rendering 2,000 shortcut cards.

## Automated validation

The exact PR-head workflow [#50033103235](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033103235) passed all three jobs:

| CI layer | Result |
|---|---:|
| Unit | 126 passed, 0 failed |
| Chromium browser | 17 passed, 0 failed |
| Release integrity | 7 passed, 0 failed |
| Total | 150 passed, 0 failed |

Additional observations from that CI run:
- axe-core reported no serious or critical violations on the dashboard, Global Settings, shortcut editor, backup dialog, group editor, and Weather settings.
- 500 / 1,000 / 2,000 cards rendered in 14.9 / 23.5 / 49.7 ms. These are one-run CI measurements, not device guarantees.
- 120 cold icon requests completed with maximum concurrency exactly 3.
- Browser CI installed dependencies using `npm ci`.

The post-merge main workflow [#50033283418](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033283418) passed all three jobs after retrying one transient keyboard-navigation timeout. The first attempt failed only that browser test; the retry passed without code changes. Monitor this test for future flakiness.

## Remaining risks and release gates

- **Cross-profile Sync:** Web Locks coordinate pages only within one Chrome profile. Chrome Sync does not provide an atomic compare-and-swap across independent profiles/devices. Real two-profile conflict and recovery testing remains required.
- **Network recovery:** Verify behavior after actual network interruption and Chrome Sync quota failure.
- **Private-network destinations:** HTTP(S) shortcuts to private/intranet services remain intentionally supported. Automatic metadata/favicon retrieval can therefore reach local-network services; this is an accepted product risk, not an SSRF mitigation.
- **Accessibility:** Automated axe-core scans are green, but full keyboard traversal, screen-reader behavior, contrast, zoom/reflow, and reduced-motion checks require manual sign-off.
- **Performance:** Run cold-cache, heap, long-task, and event-listener profiling on representative real devices.
- **Governance:** Enable branch protection/rulesets on main and require all CI checks before merge.
- **Branch hygiene:** Review and prune historical branches individually; do not mass-delete without confirming recovery/audit needs.

## Release decision

**3.0.0 remains a release candidate; do not publish yet.**

The manifest, package, and lockfile all report 3.0.0. The latest public release is still v2.2.0 and there is no public v3.0.0 tag or GitHub Release. Do not increment to 3.0.1 before the first public 3.0.0 release. Publish only after the remaining manual gates above are signed off and the final main CI run is green on the exact release commit.


## 3.9.0 release-candidate follow-up — 2026-12-17

The `release/3.9.0-finalization` workstream prepares the next release candidate from the post-Undo-toast `main` commit.

- Requested release version: **3.9.0**.
- `manifest.json`, `package.json`, and `package-lock.json` are updated together.
- The New Tab welcome hero and its unused CSS are removed.
- Global Settings now opens on **Appearance**. The settings-button handler explicitly discards the browser click event instead of passing it as a widget identifier.
- Architecture, settings, and Chromium tests cover the updated entry behavior.
- Draft release notes: [RELEASE_NOTES_3.9.0.md](RELEASE_NOTES_3.9.0.md).

**Release gate:** This is a prepared release candidate, not a published release. The manual checks listed above remain open: cross-profile Sync conflict/recovery, network interruption and Sync-quota recovery, private-network metadata-fetch risk acceptance, manual accessibility verification, real-device performance profiling, and main-branch protection. Do not publish until these checks are signed off and CI is green on the exact release commit.
