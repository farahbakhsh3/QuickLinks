# QuickLinks 3.0.0 — Final Release Audit

## Release identity

| Item | Value |
|---|---|
| Target version | 3.0.0 |
| Repository state | Release candidate |
| Manifest version | 3.0.0 |
| Package version | 3.0.0 |
| Latest published release | 2.2.0 |
| Public 3.0.0 tag/release | Not published |
| Main commit at finalization | `2562e0107e435e54768d062f1d5403fff0bc6801` |

The 3.0.0 candidate consolidates the 3.0–3.5 quality-engineering workstreams. It does not introduce a new application framework, runtime npm dependency, or persisted settings-schema migration.

## Integrated work

All implementation and documentation PRs are merged into `main`:

| PR | Scope | Status |
|---|---|---|
| [#24](https://github.com/farahbakhsh3/QuickLinks/pull/24) | 3.0 security hardening | Merged |
| [#25](https://github.com/farahbakhsh3/QuickLinks/pull/25) | 3.1 reliability and behavioral tests | Merged |
| [#26](https://github.com/farahbakhsh3/QuickLinks/pull/26) | 3.2 browser integration | Merged |
| [#27](https://github.com/farahbakhsh3/QuickLinks/pull/27) | 3.3 performance measurements | Merged |
| [#28](https://github.com/farahbakhsh3/QuickLinks/pull/28) | 3.4 accessibility automation | Merged |
| [#29](https://github.com/farahbakhsh3/QuickLinks/pull/29) | 3.5 release-integrity audit | Merged |
| [#31](https://github.com/farahbakhsh3/QuickLinks/pull/31) | Documentation and test audit | Merged |
| [#34](https://github.com/farahbakhsh3/QuickLinks/pull/34) | 3.0 architecture, icon-loading performance, and test-suite follow-up | Merged |

## Automated release gates

The complete local command is:

```bash
npm install
npm run test:all
```

The post-merge `main` workflow [#50021148114](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50021148114) on commit `2562e0107e435e54768d062f1d5403fff0bc6801` completed successfully:

| CI job | Result |
|---|---|
| `unit` | Passed |
| `browser` | Passed |
| `release` | Passed |

The release-integrity suite verifies Manifest V3, matching manifest/package versions, local packaged scripts, CSP restrictions, host-permission scope, absence of runtime npm dependencies, required documentation links, and test-command consistency. The unit command now excludes the separately executed release suite, avoiding duplicate release-test execution.

## Manual verification evidence

The repository owner reported 10/10 manual Chrome checks successful on 2026-12-16. The reported checks covered shortcut creation and metadata retrieval, editing/deletion, group management, Global Settings, widget settings, Save/Cancel, live previews, Weather city/unit controls, drag-and-drop, resizing, keyboard navigation, and responsive window sizes.

This is owner-reported evidence. It is not an independently executed CI test and does not establish full WCAG conformance.

## Remaining release blockers

The following checks are not evidenced as complete and must remain open:

- [ ] Verify Chrome Sync across two independent signed-in Chrome profiles.
- [ ] Verify recovery after a real network interruption and a real Sync quota failure.
- [ ] Verify host-permission prompts and metadata retrieval across representative external domains.
- [ ] Review and explicitly accept the existing private-network metadata/icon-fetch trust boundary; intranet shortcuts remain supported and URL validation is not an SSRF mitigation.
- [ ] Capture Chrome DevTools performance traces, heap snapshots, long-task data, and event-listener leak checks on representative devices.
- [ ] Review performance trends across repeated runs and representative hardware.
- [ ] Complete full keyboard-only traversal of all dialogs, widgets, calendar controls, and drag/drop alternatives.
- [ ] Complete screen-reader checks for dynamic content, weather results, calendar cells, and feedback announcements.
- [ ] Verify contrast across all accent presets and light/dark themes, plus 200%/400% zoom, reflow, reduced motion, and high-contrast settings.
- [ ] Review all axe-core findings and document accepted exceptions with rationale.

The reported 10/10 Chrome checklist does not close these separate checks.

## Release decision

**Status: release candidate prepared; not approved for public publication yet.**

The source metadata is set to 3.0.0 and all automated CI jobs pass. Do not create the public `v3.0.0` tag or GitHub Release until the remaining manual blockers above are completed and recorded. Once signed off, run the full CI matrix on the exact release commit, create the tag, and publish release notes from CHANGELOG.md.
