# QuickLinks 4.0.0

**Status:** Published  
**Release date:** 2026-12-18  
**GitHub Release:** [QuickLinks v4.0.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.0.0)  
**Release tag:** `v4.0.0`  
**Release commit:** `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e`  
**Previous release:** [v3.9.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v3.9.0)

This document records the release that was actually published. The tag resolves to the release commit shown above. The release was published on GitHub at 2026-12-18T12:25:49Z.

## Changes since v3.9.0

- **Weather city search reliability:** Prevent unrelated Global Settings previews from invalidating an in-flight city lookup and leaving the result list empty with the Search button disabled.
- **Deterministic race regression:** Add a deferred-promise test proving that a pending city search survives unchanged settings reapplication and completes its UI cleanup.
- **Dashboard spacing:** Add 16px of vertical separation between the page header and dashboard content.
- **Release integrity:** Update the release metadata and replace obsolete documentation-path assertions with checks against the current documentation index.
- **Version visibility:** Show the installed extension version in the dashboard footer. The value is read from `chrome.runtime.getManifest().version`; the footer wraps cleanly on narrow screens.
- **Technical documentation:** Add the Weather city-search lifecycle postmortem and version-specific release-readiness record.

This release does not add a major functional capability. It includes a small user-visible version indicator alongside reliability, release-integrity, and documentation work.

## Version metadata

The release source declares `4.0.0` consistently in:
- `manifest.json` → `version`
- `package.json` → `version`
- `package-lock.json` → `version`
- `package-lock.json` → `packages[""].version`

## Release verification

- Tag `v4.0.0` resolves to `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e`.
- GitHub Actions [run #50294900052](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50294900052) completed successfully on that exact SHA.
- The workflow's unit, Chromium browser-integration, and release-integrity jobs all succeeded.
- The GitHub Release has no separately attached binary assets. GitHub provides source ZIP and TAR archives from the release page.

## Known limitations and post-release hardening

Publication and CI success do not establish that every operational and security risk has been eliminated. The following items remain open or unverified and must be tracked as post-release hardening work:

- Cross-profile Chrome Sync conflict and recovery behavior has not been fully verified with independent live Chrome profiles.
- Network-fetch redirect handling and the security policy for private/local destinations require further regression testing. Broad HTTP/HTTPS host permissions remain a deliberate compatibility trade-off for arbitrary-site metadata retrieval.
- Backup restore spans Chrome Storage and IndexedDB and does not have a shared atomic transaction; failure-injection and recovery coverage remains necessary.
- Effective branch-protection and required-check enforcement has not been conclusively verified.
- Keyboard-only, screen-reader, and representative low-powered-device checks remain incomplete.

The detailed findings, confidence labels, and follow-up evidence requirements are maintained in [Release readiness](RELEASE_READINESS_4.0.0.md). Do not interpret this published status as closure of those findings.
