# QuickLinks 3.0.0 — Final Release Audit

## Release identity

| Item | Value |
|---|---|
| Target version | 3.0.0 |
| Repository state | Release candidate — production-hardening branch in progress |
| Manifest version | 3.0.0 |
| Package version | 3.0.0 |
| Latest published release | 2.2.0 |
| Public 3.0.0 tag/release | Not published |
| Baseline main commit | `70b8efd1705ce97c0bd6ec7f6d8aafded971c365` |
| Production-hardening branch | `release/3.0.0-production-hardening` |
| Latest release-candidate merge on main | `8e7110be0436c713d8c3e41a87150244ee9c04a3` |

The 3.0.0 candidate consolidates the 3.0–3.5 quality-engineering workstreams. It does not introduce a new application framework, runtime npm dependency, or persisted settings-schema migration.

## Integrated work

The foundational release work below is merged into `main`. PR #33 was closed without merging and its relevant changes were carried into PR #34. PR #34 has since merged as `2562e0107e435e54768d062f1d5403fff0bc6801`; the production-hardening branch adds further fixes on top of that baseline. Do not treat the branch changes as part of `main` until its follow-up PR is merged:

| PR | Scope | Status |
|---|---|---|
| [#24](https://github.com/farahbakhsh3/QuickLinks/pull/24) | 3.0 security hardening | Merged |
| [#25](https://github.com/farahbakhsh3/QuickLinks/pull/25) | 3.1 reliability and behavioral tests | Merged |
| [#26](https://github.com/farahbakhsh3/QuickLinks/pull/26) | 3.2 browser integration | Merged |
| [#27](https://github.com/farahbakhsh3/QuickLinks/pull/27) | 3.3 performance measurements | Merged |
| [#28](https://github.com/farahbakhsh3/QuickLinks/pull/28) | 3.4 accessibility automation | Merged |
| [#29](https://github.com/farahbakhsh3/QuickLinks/pull/29) | 3.5 release-integrity audit | Merged |
| [#31](https://github.com/farahbakhsh3/QuickLinks/pull/31) | Documentation and test audit | Merged |
| [#32](https://github.com/farahbakhsh3/QuickLinks/pull/32) | Prepare 3.0.0 release candidate | Merged |
| [#33](https://github.com/farahbakhsh3/QuickLinks/pull/33) | Architecture/test audit | Closed — changes carried into #34 |
| [#34](https://github.com/farahbakhsh3/QuickLinks/pull/34) | Icon loading concurrency and architecture regression coverage | Merged |

## Automated release gates

The complete local command is:

```bash
npm ci
npm run test:all
```

The post-PR #34 `main` workflow [#50021148114](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50021148114) completed successfully:

| CI job | Result |
|---|---|
| `unit` | Passed |
| `browser` | Passed |
| `release` | Passed |

The release-integrity suite verifies Manifest V3, matching manifest/package versions, local packaged scripts, CSP restrictions, host-permission scope, absence of runtime npm dependencies, required documentation links, test-command consistency, and package-lock alignment. The production-hardening branch also adds tests for cross-page write locking, stale-generation rejection, lunar cache/API failures, and serious/critical axe-core findings. CI results must be recorded from the exact final branch head; earlier successful runs do not validate later commits.

## Manual verification evidence

The repository owner reported 10/10 manual Chrome checks successful on 2026-12-16. The reported checks covered shortcut creation and metadata retrieval, editing/deletion, group management, Global Settings, widget settings, Save/Cancel, live previews, Weather city/unit controls, drag-and-drop, resizing, keyboard navigation, and responsive window sizes.

This is owner-reported evidence. It is not an independently executed CI test and does not establish full WCAG conformance.

## Remaining release blockers

The following checks are not evidenced as complete and must remain open:

- [ ] Verify Chrome Sync across two independent signed-in Chrome profiles. Web Locks coordinate pages only within one profile; the generation checks are not a cross-profile atomic compare-and-swap.
- [ ] Verify recovery after a real network interruption and a real Sync quota failure.
- [ ] Verify host-permission prompts and metadata retrieval across representative external domains.
- [ ] Capture Chrome DevTools performance traces, heap snapshots, long-task data, and event-listener leak checks on representative devices.
- [ ] Review performance trends across repeated runs and representative hardware.
- [ ] Complete full keyboard-only traversal of all dialogs, widgets, calendar controls, and drag/drop alternatives.
- [ ] Complete screen-reader checks for dynamic content, weather results, calendar cells, and feedback announcements.
- [ ] Verify contrast across all accent presets and light/dark themes, plus 200%/400% zoom, reflow, reduced motion, and high-contrast settings.
- [ ] Review all axe-core findings and document accepted exceptions with rationale.
- [ ] Verify the production-hardening branch's full unit, browser, and release CI matrix on its exact final commit.
- [ ] Confirm `npm ci` succeeds from the committed lockfile on a clean runner.

The reported 10/10 Chrome checklist does not close these separate checks.

## Release decision

**Status: release candidate under production hardening; not approved for public publication yet.**

The source metadata is set to 3.0.0. The baseline `main` CI passed, but the newer production-hardening branch must pass its own complete CI matrix on the exact final commit. Do not create the public `v3.0.0` tag or GitHub Release until automated gates and the remaining manual blockers above are completed and recorded. Once signed off, run the full CI matrix on the exact release commit, create the tag, and publish release notes from CHANGELOG.md.
