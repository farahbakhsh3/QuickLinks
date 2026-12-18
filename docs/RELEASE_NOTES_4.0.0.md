# QuickLinks 4.0.0

**Status:** Release candidate — not published  
**Target version:** `4.0.0`  
**Previous published release:** [v3.9.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v3.9.0)  
**Release tag:** Not created  
**Release commit:** Pending final validation and merge  
**Release date:** Not assigned

This document describes the proposed 4.0.0 release candidate. It is not a publication announcement. The GitHub Release and immutable tag must be created only after all blocking gates in [Release readiness](RELEASE_READINESS_4.0.0.md) are closed and the exact release commit passes CI.

## Changes since v3.9.0

- **Weather city search reliability:** Prevent unrelated Global Settings previews from invalidating an in-flight city lookup and leaving the result list empty with the Search button disabled.
- **Deterministic race regression:** Add a deferred-promise test proving that a pending city search survives unchanged settings reapplication and completes its UI cleanup.
- **Dashboard spacing:** Add 16px of vertical separation between the page header and dashboard content.
- **Release integrity:** Update the release metadata and replace obsolete documentation-path assertions with checks against the current documentation index.
- **Version visibility:** Show the installed extension version in the dashboard footer. The value is read from `chrome.runtime.getManifest().version`; the footer wraps cleanly on narrow screens.
- **Technical documentation:** Add the Weather city-search lifecycle postmortem and this version-specific release-readiness record.

This candidate does not add a major functional capability. It includes a small user-visible version indicator alongside reliability, release-integrity, and documentation work.

## Version metadata

The following values must all equal `4.0.0` in the candidate commit:
- `manifest.json` → `version`
- `package.json` → `version`
- `package-lock.json` → `version`
- `package-lock.json` → `packages[""].version`

## Installation for candidate testing

1. Check out the exact candidate branch/commit.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Select **Load unpacked** and choose the repository directory containing `manifest.json`.
4. Reload QuickLinks and open a new tab.
5. Export a JSON backup before testing against an existing profile.

The stable extension public key is unchanged. The extension identity and migration constraints remain documented in [Extension identity](EXTENSION_ID.md).

## Automated validation

The pre-candidate baseline workflow had:
- Unit tests: passed.
- Chromium browser tests: passed.
- Release-integrity tests: failed because the test still required removed v3-era document paths and incorrectly expected the already-published v3.9.0 release notes to say “Release candidate”.

On candidate commit `fbce05c83a88717d3ac03835f5ba1c938eb72636`, GitHub Actions workflow [#50292832581](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50292832581) completed successfully on 2026-12-18: the unit, Chromium browser-integration, and release-integrity jobs all passed. This run validates that exact commit only. The documentation synchronization in this update changes the candidate head, so CI must pass again on the final updated commit before merge.

Required local command: `npm run test:all` (runs unit, browser, and release-integrity suites).

## Known release gates

The following checks are not claimed complete:
- Cross-profile Chrome Sync conflict/recovery testing.
- Network redirect and private/local destination security tests.
- Backup restore interruption/failure-atomicity tests.
- Effective GitHub branch-protection and required-check verification.
- Manual keyboard-only, screen-reader, and representative-device performance checks.

See [Release readiness](RELEASE_READINESS_4.0.0.md). Do not publish the tag while a blocking gate remains open.
