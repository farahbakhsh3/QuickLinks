# Release History

This file records release scope and implementation commits. The complete chronological feature and fix list is maintained in CHANGELOG.md.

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
