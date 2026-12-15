# Release History

This file records release scope and implementation commits. The complete chronological feature and fix list is maintained in CHANGELOG.md.

## 2.2.0 — In development

**Scope:** Settings lifecycle hardening and widget contract completion.

- Fix Weather unit overwrite by making the shared settings draft the save source of truth.
- Restore full Weather module state on Cancel.
- Make Clock and Calendar previews read active draft settings and refresh immediately.
- Add a registry lifecycle contract for defaults, normalization, rendering, control binding, settings entry, apply, and restore.
- Delegate widget lifecycle orchestration from `newtab.js` to the registry.
- Make `settings.weather.enabled` canonical and normalize the legacy `settings.widgets.weather.enabled` mirror from it.
- Preserve the existing persisted settings shape and backup format.

**Implementation commits:**
- `86b8b3a85b1a3f46011d306954d6076ccbac25e3` — preserve Weather draft and restore state on Cancel.
- `20d580da4d7136a496104d32dc106a7d8900019c` — collect Weather settings from the active draft.
- `00fb6e7ef3f5a1a67e64b76be9c76d18c107bc4c` — preview Clock and Calendar draft settings.
- `e80b360d29a45e71574c6fc801ccf0e3c77e75e6` — refresh Clock during settings preview.
- `03a79f2c9a698bcba269914358d5fbdaf095de50` — expose immediate Clock refresh.
- `5125f193e0c42bff6ee5463ec699527a897124da` — define the widget lifecycle contract.
- `76d60b41dac68a11e29d3d23fa2f0e5f682afee6` — delegate widget lifecycle to the registry.
- `0a60c9d66e7e41348d1b00f94cf919446d89c4ab` — delegate widget normalization to the registry.
- `6a1de61bcf337bcb18522e43f38545858894e96a` — use the registry restore contract on Cancel.

**Regression-test commits:** `514a5e13a83daffed4c97595c0a96d32d4b3f90e`, `a07a52569e8f23b5bd140fe676a1f9d788e31cb9`, `764c0d6efdf119d5d385c7f3a13c0d14f9e277c4`, `35760788b641a520231d1e14f79b9b6b47c8c9b3`, `998b952aea5a39ad242113552c09df0fa6064668`.

**Validation:** GitHub Actions run [#350](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49576148589) passed all 90 tests. Manual Chrome verification is still pending.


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
