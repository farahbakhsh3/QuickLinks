# QuickLinks 3.0.0 — Final Release Audit

## Release identity

| Item | Value |
|---|---|
| Target version | 3.0.0 |
| Repository state | Release candidate — production-hardening follow-up under review |
| Manifest version | 3.0.0 |
| Package version | 3.0.0 |
| Latest published release | 2.2.0 |
| Public 3.0.0 tag/release | Not published |
| Latest merged main audit | PR #36, merged 2026-12-17 |
| Production-hardening branch | `release/3.0.0-production-hardening` |
| Follow-up PR | [#37](https://github.com/farahbakhsh3/QuickLinks/pull/37) — open |
| Main commit after PR #36 | `e0a03cfb60347e1a238716a8c86e5f5f73deaff1` |

The 3.0.0 candidate includes the 3.0–3.5 quality-engineering workstreams and the post-merge architecture/data-integrity audit. No framework, runtime npm dependency, or persisted settings-schema migration was introduced.

## Integrated work

The security, reliability, browser-integration, performance, accessibility, release-integrity, documentation, and post-merge architecture work is integrated into `main`. PR #37 contains additional production-hardening changes and remains separate from `main`. PR #37 contains additional production-hardening changes and remains separate from `main`.

| PR | Scope | Status |
|---|---|---|
| #24–#29 | Security and quality workstreams 3.0–3.5 | Merged |
| #31 | Documentation and test audit | Merged |
| #32 | Version 3.0.0 release-candidate metadata | Merged |
| #34 | Architecture, data-integrity, bounded icon loading, and test coverage | Merged |
| #36 | Final 3.0.0 release audit after PR #34 | Merged |
| #37 | Production hardening: cross-page persistence, lunar validation, accessibility, lockfile, performance guardrail | Open — CI and manual release gates pending |
| #36 | Final 3.0.0 release audit after PR #34 | Merged |
| #37 | Production hardening: cross-page persistence, lunar validation, accessibility, lockfile, performance guardrail | Open — CI and manual release gates pending |
| #33 | Superseded audit attempt | Closed; replaced by #34 |

## Automated validation

The post-PR #36 `main` workflow [#50024844792](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50024844792) on commit `e0a03cfb60347e1a238716a8c86e5f5f73deaff1` passed all three jobs:

| CI job | Result |
|---|---|
| Unit | 119 passed, 0 failed |
| Browser | 13 passed |
| Release integrity | Passed |

Additional deterministic performance observations from that CI run:
- 500 / 1,000 / 2,000 shortcut cards rendered in 14.1 / 44.9 / 92.4 ms.
- The cold-cache icon queue completed 120 requests with maximum concurrency exactly 3.

These measurements are observations from one CI run, not device-independent performance guarantees. PR #37 adds a generous 1,000 ms regression guardrail for the 2,000-card case.

The complete local validation command is:

```bash
npm ci
npm run test:all
```

## Changes included in the post-merge audit

- Validate persisted Sync groups and shortcut records before exposing them to the UI.
- Normalize shortcut IDs and group references before uniqueness/relationship checks.
- Keep the seven-group creation limit separate from the 100-group compatibility limit for imported/synchronized data.
- Apply consistent URL validation to persisted and backup favicon-source metadata.
- Limit streamed Weather API responses to 1 MiB and test oversized, malformed JSON, and timeout cases.
- Resolve cached icons concurrently; limit automatic favicon acquisition to three concurrent jobs and deduplicate queued requests.
- PR #37 adds Web Locks across New Tab pages in one profile, stale-generation checks, lunar API/cache validation, serious/critical axe-core gates across six surfaces, a dependency lockfile, and a 2,000-card render guardrail.
- PR #37 adds Web Locks across New Tab pages in one profile, stale-generation checks, lunar API/cache validation, serious/critical axe-core gates across six surfaces, a dependency lockfile, and a 2,000-card render guardrail.
- Add architecture checks for script order, DOM IDs, manifest resources, and test command wiring.
- Add Chromium user-flow tests for shortcut CRUD, group lifecycle, backup restore confirmation, and widget visibility persistence.
- Restrict workflow permissions to `contents: read` and use checkout/setup-node v5.

## Security and architecture boundaries

- Broad HTTP/HTTPS host permissions are retained to support arbitrary website shortcuts and metadata retrieval.
- The product decision continues to permit private-network and intranet destinations. Automatic metadata/favicon requests can therefore reach private-network services; the SSRF exposure is documented and is not claimed to be solved by URL validation alone.
- Sync writes are serialized within one page instance. Conflicting writes from multiple open New Tab pages or independent profiles are not proven safe.
- The cold-cache queue benchmark verifies concurrency behavior, not end-to-end network/IndexedDB latency or memory use on real devices.
- Accessibility automation does not establish full WCAG conformance or screen-reader usability.

## Manual release blockers

The following checks are not evidenced as complete and must remain open:

- [ ] Verify Chrome Sync across two independent signed-in Chrome profiles. Web Locks coordinate pages only within one profile; generation checks are not a cross-profile atomic compare-and-swap. Web Locks coordinate pages only within one profile; generation checks are not a cross-profile atomic compare-and-swap.
- [ ] Verify recovery after a real network interruption and a real Sync quota failure.
- [ ] Verify conflict behavior with multiple New Tab pages open simultaneously.
- [ ] Verify host-permission prompts and metadata retrieval on representative external domains.
- [ ] Review and explicitly accept the private-network metadata/icon-fetch trust boundary.
- [ ] Capture real-device Chrome DevTools performance traces, heap snapshots, long-task data, and event-listener leak checks.
- [ ] Review performance trends across repeated runs and representative hardware.
- [ ] Complete keyboard-only traversal of all dialogs, widgets, calendar controls, and drag/drop alternatives.
- [ ] Complete screen-reader checks for dynamic content, weather results, calendar cells, and feedback announcements.
- [ ] Verify contrast across all accent presets and light/dark themes, plus 200%/400% zoom, reflow, reduced motion, and high-contrast settings.
- [ ] Review all axe-core findings and document accepted exceptions with rationale.
- [ ] Verify PR #37's complete CI matrix on its exact final head.
- [ ] Confirm `npm ci` succeeds from the committed lockfile on a clean runner.
- [ ] Verify PR #37's complete CI matrix on its exact final head.
- [ ] Confirm `npm ci` succeeds from the committed lockfile on a clean runner.

The previously reported 10/10 manual Chrome checklist does not close these separate checks.

## Release decision

**Status: 3.0.0 release candidate; not approved for public publication.**

The manifest and package metadata are already aligned to 3.0.0. Do not increment to 3.0.1 or publish a 3.0.0 tag until the current 3.0.0 release gates are closed: incrementing a patch version before the first public 3.0.0 release would misrepresent the release sequence. Once manual blockers are signed off, run the complete CI matrix on the exact release commit, create the `v3.0.0` tag, and publish release notes from CHANGELOG.md.
