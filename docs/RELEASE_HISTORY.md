# Release History

## 3.9.0 release candidate — 2026-12-17

**Status:** Candidate prepared; not yet published or merged to `main`.

**Release scope:**
- Remove the introductory welcome hero from the New Tab dashboard and its unused CSS.
- Make **Appearance** the default Global Settings view.
- Fix the settings-button click handler so the browser click event is not mistaken for a widget identifier.
- Retain the five-second independent Undo flow for shortcut and custom-group deletion.
- Align `manifest.json`, `package.json`, and `package-lock.json` to version 3.9.0.
- Add architecture, settings, and Chromium regression coverage for the updated dashboard and settings entry behavior.

The release remains subject to the manual production gates in the [repository audit](GITHUB_REPOSITORY_AUDIT_2026-12-17.md). See the [3.9.0 release notes](RELEASE_NOTES_3.9.0.md).

## 3.0.0 release candidate — 2026-12-17

Version 3.0.0 consolidates the security and quality-engineering workstreams. PRs #24–#29 were merged into `main` in dependency order, followed by PR #31, PR #32, PR #34, PR #36, and production-hardening PR #37:

| PR | Workstream | Merge commit |
|---|---|---|
| [#24](https://github.com/farahbakhsh3/QuickLinks/pull/24) | 3.0 Security hardening | `705703e7a4ffc28c4ecf1bed06a05c3e541d6793` |
| [#25](https://github.com/farahbakhsh3/QuickLinks/pull/25) | 3.1 Reliability testing | `ef5b1abc648eb947fde13c398ad8f69f26245cb8` |
| [#26](https://github.com/farahbakhsh3/QuickLinks/pull/26) | 3.2 Browser integration | `d0f930272a846f200560509aa146770c3fee699f` |
| [#27](https://github.com/farahbakhsh3/QuickLinks/pull/27) | 3.3 Performance benchmark | `86721600a1248390e5ba7e5f91f19634dc096a1b` |
| [#28](https://github.com/farahbakhsh3/QuickLinks/pull/28) | 3.4 Accessibility and UX | `403b182af94e86a23fd58cb561eaf70e760dda0d` |
| [#29](https://github.com/farahbakhsh3/QuickLinks/pull/29) | 3.5 Final release audit | `197d886709f6909518a5e8e7cb0b040d3caebdde` |
| [#31](https://github.com/farahbakhsh3/QuickLinks/pull/31) | Documentation and test audit | `8e7110be0436c713d8c3e41a87150244ee9c04a3` |
| [#32](https://github.com/farahbakhsh3/QuickLinks/pull/32) | Version 3.0.0 release-candidate metadata | `70b8efd1705ce97c0bd6ec7f6d8aafded971c365` |
| [#34](https://github.com/farahbakhsh3/QuickLinks/pull/34) | Architecture, icon-loading performance, and test-suite follow-up | `2562e0107e435e54768d062f1d5403fff0bc6801` |
| [#36](https://github.com/farahbakhsh3/QuickLinks/pull/36) | Final release audit after PR #34 | `e0a03cfb60347e1a238716a8c86e5f5f73deaff1` |
| [#37](https://github.com/farahbakhsh3/QuickLinks/pull/37) | Production hardening for 3.0.0 | `7ec334e0a56486c141f4f3e49165b9dd4b0436ff` |

The documentation/test audit PR #31 was merged as commit `8e7110be0436c713d8c3e41a87150244ee9c04a3`. Architecture/test follow-up PR #34 was squash-merged as commit `2562e0107e435e54768d062f1d5403fff0bc6801`. The post-PR #36 `main` workflow [#50024844792](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50024844792) passed unit, browser, and release-integrity jobs. PR #37 was squash-merged as `7ec334e0a56486c141f4f3e49165b9dd4b0436ff`. Its exact-head CI [#50033103235](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033103235) passed 126 unit tests, 17 browser tests, and 7 release-integrity tests. The post-merge main workflow [#50033283418](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033283418) also passed after retrying one transient keyboard-navigation timeout. The manifest and package metadata are now aligned to 3.0.0. The latest published release remains 2.2.0; no v3.0.0 tag or public release has been created. Publication remains gated on the manual checks in `docs/FINAL_RELEASE_AUDIT_3_5.md`.


This file records release scope and implementation commits. The complete chronological feature and fix list is maintained in CHANGELOG.md.

## 3.0.0 scope

- Security hardening for shortcut URLs, title retrieval, calendar responses, and backup imports.\n- Behavioral reliability tests for settings and asynchronous Weather search.\n- Playwright/Chromium integration coverage for core extension flows.\n- Repeatable rendering benchmarks for 500, 1,000, and 2,000 shortcuts.\n- axe-core WCAG 2.1 A/AA automation and calendar keyboard-navigation regressions.\n- Release-integrity checks and synchronized release metadata.\n- PRs #24–#29, #31, #32, #34, #36, and #37 are merged. PR #33 was superseded by #34; PR #7 is a closed historical formatting attempt.\n- Candidate only: cross-profile Sync, DevTools, and complete assistive-technology checks remain open.

## 2.2.0 — 2026-12-15

**Scope:** Settings lifecycle hardening and widget contract completion.

- Fix Weather unit overwrite by making the shared settings draft the save source of truth.
- Restore full Weather module state on Cancel.
- Make Clock and Calendar previews read active draft settings and refresh immediately.
- Add a registry lifecycle contract for defaults, normalization, rendering, control binding, settings entry, apply, and restore.
- Delegate widget lifecycle orchestration from `newtab.js` to the registry.
- Make `settings.weather.enabled` canonical and normalize the legacy `settings.widgets.weather.enabled` mirror from it.
- Add a shared-draft lock during asynchronous Save.
- Prevent stale Weather city-search responses from replacing newer results.
- Bound favicon memory use through streamed reads and early Content-Length checks.
- Enforce total Chrome Sync quota/item limits and clean partial failed generations.
- Validate Jalali dates against actual month lengths and normalize Weather coordinates.
- Correct widget enabled-state labels and align Weather gear dimensions.
- Preserve the existing persisted settings shape and backup format.

**Additional implementation commits:**
- `3aad8b26c682037e3e397868dae5db6c5fca7094` — lock settings interaction during asynchronous Save.
- `633391950f49642d827fa528b13129ce94d03712` — ignore stale Weather city-search responses.
- `a294b3164316ff4ed84681bcaf31ea8d06616d53` — enforce favicon size limits while streaming.
- `1063b076cc14de0d867c0cb29cbb82ab150b24be` — enforce total Sync quota and clean failed generations.
- `3407a92ccccb62c3b6af47d44e954643c165093c` — validate Jalali dates against month lengths.
- `75f4cce35e2ad4eb2cc33e78112916f775c5a7ab` — normalize Weather location coordinates.
- `d0223a286404ca014fcd2d7607504eec5c1d3b24` — reflect widget enabled state in the settings list.
- `04f085c206e28e7b1231c05c449ec6104a01f0f0` — align Weather gear dimensions.

**Earlier implementation commits:**
- `86b8b3a85b1a3f46011d306954d6076ccbac25e3` — preserve Weather draft and restore state on Cancel.
- `20d580da4d7136a496104d32dc106a7d8900019c` — collect Weather settings from the active draft.
- `00fb6e7ef3f5a1a67e64b76be9c76d18c107bc4c` — preview Clock and Calendar draft settings.
- `e80b360d29a45e71574c6fc801ccf0e3c77e75e6` — refresh Clock during settings preview.
- `03a79f2c9a698bcba269914358d5fbdaf095de50` — expose immediate Clock refresh.
- `5125f193e0c42bff6ee5463ec699527a897124da` — define the widget lifecycle contract.
- `76d60b41dac68a11e29d3d23fa2f0e5f682afee6` — delegate widget lifecycle to the registry.
- `0a60c9d66e7e41348d1b00f94cf919446d89c4ab` — delegate widget normalization to the registry.
- `6a1de61bcf337bcb18522e43f38545858894e96a` — use the registry restore contract on Cancel.

**Regression-test commits:** `514a5e13a83daffed4c97595c0a96d32d4b3f90e`, `a07a52569e8f23b5bd140fe676a1f9d788e31cb9`, `764c0d6efdf119d5d385c7f3a13c0d14f9e277c4`, `35760788b641a520231d1e14f79b9b6b47c8c9b3`, `998b952aea5a39ad242113552c09df0fa6064668`, `89a434969ee554f11df446d342bef1d509309b96`, `1f60f511a4d7fe30b34233a1cb8b2026d6e768d0`, `b5c327922f8efedbd8948cee2898a9de0bbc6ae3`, `96d680af8f89eaeec7245d12ed9461e4c727aeda`, `3f722a1bd01d0bb21af112fc699ef4c534944d23`, `cc1adeeccc96648428b7509d242986889d5bfa7f`, `f9036390e9b58beb8d71899d19298cbd03d01b45`.

**Automated validation:** GitHub Actions run [#385](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49584295215) passed all 101 tests. The merged `main` branch workflow run [#389](https://github.com/farahbakhsh3/QuickLinks/actions/runs/495786 ) completed successfully.\n\n**Manual Chrome verification (2026-12-16):** The repository owner reported 10/10 checks passed. Coverage included shortcut create/edit/delete and metadata retrieval; group management; Global Settings and widget settings; Save/Cancel; live Clock/Calendar previews; Weather city search and units; drag-and-drop; resizing; keyboard navigation; and responsive window sizes. This is owner-reported evidence. It does not claim an independent test execution, cross-profile Sync verification, screen-reader testing, or a full WCAG audit.


## 2.1.0 — 2026-12-15

**Scope:** Unified Widget Settings architecture.

- Shared registry for clock, calendar, and weather.
- Consistent gear buttons on dashboard widgets and Global Settings rows.
- Dedicated settings views inside the existing Global Settings dialog.
- One draft and one save/cancel lifecycle for appearance and widget preferences.
- Weather settings moved from a separate dialog into the shared draft flow.
- Compatibility retained for existing weather settings fields.

**Feature implementation commit:** 1172c236c92a9072a1fead903678eca292d27366.

**Release metadata, tests, and documentation:** Recorded in the follow-up commit on PR #21.

## 2.0.2 — 2026-12-15

**Scope:** Correct checkbox interaction in Global Settings.

- Read checkbox values from native input events.
- Avoid rebuilding all settings controls during preview.
- Add behavioral coverage for checkbox and select binding.

**Implementation commit:** bcf1d44a9b3d4aa5482c7a78a7489b54dcc75cdb (PR #20).

## 2.0.1 — 2026-12-15

**Scope:** Non-modal contextual feedback.

- Replace blocking browser alerts, prompts, and confirmations with contextual feedback and inline editors.
- Keep settings surfaces open after successful saves.

## 2.0.0 — 2026-12-14

**Scope:** Global Settings center.

- Add theme modes, accent presets, and independent widget visibility controls.
- Add the initial weather settings entry point from Global Settings.
