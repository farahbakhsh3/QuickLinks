# QuickLinks 5.0.8 — Release-candidate record

> **Status:** Development candidate; not published.  
> **Implementation branch:** `feature/5.0.8-final-validation`  
> **Documentation branch:** `docs/5.0.8-documentation-refresh`  
> **Latest published release at this baseline:** v4.2.2 (2026-12-24).

This record describes the 5.0.8 source scope and the evidence required before publication. It is not a GitHub Release and does not claim that the release gate has passed.

## 1. Release intent

The 5.0 series completes a staged refactor of the New Tab application from a monolithic `newtab.js` into an explicit composition root, shared application state, feature controllers, and a dedicated Links view. The objective is better separation of concerns, lifecycle ownership, testability, and maintainability while preserving the existing classic-script runtime and user-facing behavior.

## 2. Included architecture changes

- Encapsulate shared dashboard data, active group, search term, and transaction coordination in ApplicationState.
- Extract DOM lookup/escaping, feedback/toast lifecycle, and DOM-ready Application startup.
- Extract shortcut rendering and icon hydration into LinksView.
- Extract link form, metadata acquisition, icon drafts, and CRUD lifecycle into LinkFormController.
- Extract group filtering/editor/CRUD and undo lifecycle into GroupsController.
- Extract shortcut context-menu positioning, actions, keyboard navigation, focus restoration, and teardown into ContextMenuController.
- Extract settings draft, preview, save/cancel, widget settings, theme, and background lifecycle into SettingsController.
- Extract backup import/export/restore UI orchestration into BackupController.
- Extract Google Search, Calendar, and Weather startup coordination into WidgetLifecycleController.
- Establish DashboardController as the runtime composition root; reduce `newtab.js` to a minimal bootstrap.
- Add explicit teardown for owned event handlers and feedback timers.
- Update architecture and browser tests to validate composition and public behavior rather than private controller state.

## 3. Compatibility constraints

The refactor retains Manifest V3, the stable extension identity key, plain HTML/CSS/JavaScript, classic script loading, the no-build/no-runtime-dependency model, existing storage and backup formats, and existing domain services. No user-data migration is intended by the architecture extraction.

## 4. Version metadata

The source metadata must agree at 5.0.8:
- `manifest.json`;
- `package.json`;
- `package-lock.json` top-level version;
- `package-lock.json` `packages[""]` version.

Keep the changelog under an unreleased heading until publication.

## 5. Required release evidence

Before tagging or publishing, record the exact commit SHA and:
- `npm ci`;
- `npm run test:all`;
- `npm run test:accessibility` where required;
- `npm run test:performance` where relevant;
- GitHub Actions unit, browser, and release job conclusions for that same commit;
- manual Chrome verification and its environment;
- known limitations, including Chrome Sync cross-profile consistency and network/security validation boundaries.

Automated tests do not establish manual accessibility, cross-device synchronization correctness, penetration-test completion, or every real-world browser environment.

## 6. Publication checklist

- [ ] All source version fields agree at 5.0.8.
- [ ] Changelog and current guides match the exact candidate diff.
- [ ] Release-integrity tests pass.
- [ ] Unit and Chromium browser CI jobs pass on the exact candidate commit.
- [ ] Manual checks and unverified areas are explicitly recorded.
- [ ] PR review and merge are completed according to repository policy.
- [ ] Tag points to the exact validated commit.
- [ ] GitHub Release is created from that tag.
- [ ] README and documentation index identify v5.0.8 as published only after publication.

## 7. Evidence ledger

No CI result or manual verification result is asserted by this document. Populate this ledger from actual test output before release.

| Evidence | Result | Reference |
| --- | --- | --- |
| Candidate commit SHA | Pending | — |
| Unit job | Pending | — |
| Browser job | Pending | — |
| Release-integrity job | Pending | — |
| Accessibility suite | Pending / not run | — |
| Performance suite | Pending / not run | — |
| Manual Chrome verification | Pending | — |
| Two-profile Sync test | Not established | — |
| Security/penetration review | Not established | — |
