# Release process

This document defines versioning, validation, tagging, and publication. A source version and a published release are separate states.

## 1. Current repository status

- **Current source metadata:** 5.1.0
- **Latest published release:** [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2), dated 2026-12-24
- **v5.1.0:** release candidate; tag and GitHub Release publication are pending.

Do not change the published-release pointer until the v5.1.0 tag and GitHub Release are verified.

## 2. Version sources

These values must agree:
- `manifest.json` → `version`
- `package.json` → `version`
- `package-lock.json` → top-level `version` and `packages[""].version`

The current source snapshot is aligned at 5.1.0. Historical release-note filenames and version references are not active version metadata and must remain unchanged.

## 3. Pre-release workflow

1. Confirm target version and scope.
2. Review all commits and changed files since the previous published tag.
3. Update `CHANGELOG.md` under the target release-candidate section.
4. Update README, documentation index, and affected canonical guides.
5. Verify all version fields and run release-integrity tests.
6. Run `npm ci` and `npm run test:all` on the exact candidate commit.
7. Run accessibility/performance suites where relevant; record whether passed or not run.
8. Inspect the complete diff for accidental source, generated, private, or user-data changes.
9. Complete required manual checks and document remaining risks.
10. Obtain review/approval and merge through the repository's agreed PR process.

Green CI does not replace cross-profile Sync, security, manual accessibility, or recovery testing.

## 4. Tag and publish

Create the version tag on the exact validated commit, verify its target SHA, create the GitHub Release from that tag, and publish notes describing only changes present in the tagged commit. Verify release URL, tag, commit, version metadata, and generated source archives.

Never publish from a moving branch name without recording the exact commit SHA.

## 5. Post-release

Verify tag target and CI for that exact SHA. Update the README's latest-published-release pointer, promote the matching changelog section to a dated release, add immutable release notes, and link them from `docs/README.md`. Carry unresolved risks forward without rewriting historical release claims.

## 6. Installation and upgrade

QuickLinks is distributed as source for an unpacked Chrome extension. Load the directory containing `manifest.json` through `chrome://extensions`. If extension identity changes, Chrome creates a separate storage namespace; export data and follow [Extension identity](EXTENSION_ID.md) before migration.

## 7. Release evidence

Preserve semantic version/tag, exact source commit SHA, CI run and job conclusions for that SHA, publication date/release URL, manual checks and environment, and known limitations. Published release notes are immutable historical records.
