# QuickLinks 4.0.0 — release record and post-release readiness

**Publication status:** Published  
**Release date:** 2026-12-18  
**GitHub Release:** [v4.0.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.0.0)  
**Tag:** `v4.0.0`  
**Release commit:** `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e`  
**Tag workflow:** [#50294900052](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50294900052) — all jobs succeeded.

> This document is a post-publication engineering record. It does not retroactively claim that every hardening gate was completed before publication. The release is published; the unresolved findings below remain visible follow-up work.

## 1. Version and publication identity

| Item | Verified value |
| --- | --- |
| `manifest.json` | `4.0.0` |
| `package.json` | `4.0.0` |
| `package-lock.json` | `4.0.0` |
| `package-lock.json` root package | `4.0.0` |
| Git tag | `v4.0.0` |
| Tag target / release commit | `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e` |
| Published at | `2026-12-18T12:25:49Z` |
| Previous release | `v3.9.0` |

The GitHub tag reference was verified to resolve directly to the release commit. The GitHub Release is published and is marked as the latest release.

## 2. Automated validation evidence

GitHub Actions workflow [#50294900052](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50294900052) ran on the exact release SHA `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e` and completed with conclusion **success**.

| CI job | Result |
| --- | --- |
| Unit tests | Passed |
| Chromium browser tests | Passed |
| Release-integrity checks | Passed |
| Overall workflow | **Passed** |

This is evidence for the automated checks configured in that workflow. It is not evidence that the manual or operational checks below were completed.

## 3. Outstanding post-release hardening

The findings below remain open or unverified. Their severity and confidence must not be silently downgraded because the release has been published.

| Finding | Severity | Required follow-up evidence | Status |
| --- | --- | --- | --- |
| PH-001 — Cross-profile Chrome Sync consistency | P0 | Exercise two independent Chrome profiles with concurrent writes, delayed/out-of-order propagation, stale-generation conflicts, and recovery. | Open / not fully verified |
| PH-002 — Network destination policy and broad host permissions | P1 | Test redirect chains, loopback, private, link-local and IPv6 destinations; document the product policy while preserving the explicit intranet-support decision. | Open / not fully verified |
| PH-003 — Branch protection and merge gates | P1 | Use authorized repository settings access to verify PR-only changes, required unit/browser/release checks, force-push restrictions, and bypass policy. | Unverified |
| PH-005 — Backup restore failure atomicity | P1 | Inject failures across Chrome Storage and IndexedDB mutations; demonstrate reliable recovery of the previous dataset and icon state. | Open / not fully verified |
| PH-010 — Network fetcher security regression coverage | P1 | Add redirect-chain, unusual-IP, malformed-response, streaming-timeout, and response-size regression tests. | Open / not fully verified |

These are post-release hardening priorities, not claims that the release tag or CI result is invalid. Passing CI does not close findings for which the required evidence is absent.

## 4. Additional quality checks

| Check | Status |
| --- | --- |
| IndexedDB connection lifecycle and version-change handling (PH-006) | Not verified |
| Classic-script dependency contracts and module boundaries (PH-007/PH-008) | Needs continued review |
| Lint, formatting, and coverage thresholds (PH-009) | No enforced baseline confirmed |
| Weather/calendar external-service timeout, cache TTL, and stale-data behavior (PH-011) | Needs continued review |
| Keyboard-only and screen-reader workflows (PH-012) | Manual verification incomplete |
| Representative low-powered-device performance | Not verified |

## 5. Follow-up policy

1. Track each open finding as a separately reviewable engineering change or issue.
2. Record reproduction steps, environment, exact commit, test output, and residual risk.
3. Do not mark a finding resolved solely because a code change was merged; require the evidence listed above.
4. Keep release v4.0.0 notes immutable. Any changes after the tag belong under `[Unreleased]` or in a subsequent version.
5. For future releases, complete the applicable manual and operational gates before publication and record the exact tested commit.

## 6. Historical decision context

The pre-publication candidate checklist contained a **DO NOT PUBLISH** recommendation because several P0/P1 findings had not been verified. The GitHub Release was subsequently published on 2026-12-18. This record preserves both facts: the earlier recommendation is historical context, while the current publication state is **Published** and the engineering findings remain open.
