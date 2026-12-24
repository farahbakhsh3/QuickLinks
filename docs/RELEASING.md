# Release process

This guide describes the repository's repeatable release workflow. The latest published release is [QuickLinks v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2), published on 2026-12-24. The preceding v4.0.0 release record remains available in [its immutable release notes](RELEASE_NOTES_4.0.0.md).

## 1. Version sources

The extension version is declared in:
- `manifest.json`;
- `package.json`;
- `package-lock.json`.

These values must agree for a release. The Git tag identifies the immutable source snapshot. The GitHub Release describes that tag; changes merged after the tag are not retroactively included.

## 2. Release preparation

For a new release:
1. Confirm the intended scope and target version.
2. Review merged changes since the previous release.
3. Update `CHANGELOG.md` with user-visible and maintenance changes under the appropriate version heading.
4. Update `README.md` and topic guides when behavior, requirements, permissions, or limitations change.
5. Align all version metadata files.
6. Run `npm ci`, `npm test`, `npm run test:browser`, and `npm run test:release`.
7. Review the exact release diff and confirm no private signing key, backup, or local artifact is included.
8. Complete required manual checks and document any checks not performed.
9. Keep unresolved risks explicit. A green CI workflow does not replace cross-profile, security, recovery, accessibility, or device testing.

## 3. Tag and publish

- Create the release tag on the exact validated commit.
- Verify that the tag resolves to the intended commit.
- Create the GitHub Release from that tag.
- Describe only changes present in the tagged commit.
- Verify the published release URL, tag, commit, version metadata, and generated source archives.

Do not publish from a moving branch name without recording the exact commit SHA.

## 4. Post-release verification

After publication:
- open the release page and verify its tag and notes;
- compare the release tag with the exact commit tested by CI;
- verify the README identifies the actual latest published release;
- verify that release notes and changelog state the actual publication date;
- confirm post-tag commits are described as unreleased changes, not as part of the published artifact;
- carry unresolved risks into an explicit post-release hardening record without rewriting historical release claims.

## 5. Installation and upgrade

QuickLinks is distributed as source for an unpacked Chrome extension. Users load the directory containing `manifest.json` through `chrome://extensions`. If extension identity changes, Chrome treats it as a different extension with a separate storage namespace; follow [Extension identity](EXTENSION_ID.md) and export data before migration.

## 6. Current release record

QuickLinks v4.2.2 is published. PRs #50, #51, and #52 were merged into `main` with merge commits. The merged `main` commit is `09277ca44d1b0f2dd3351d34a8dbe8e5c02594a1`; post-merge workflow [#51603597182](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51603597182) passed unit, browser, and release-integrity jobs. See [v4.2.2 release notes](RELEASE_NOTES_4.2.2.md) for scope and evidence. Do not infer the tag target SHA from the merge commit; verify the tag reference directly when recording tag-level evidence.

## 7. Release evidence

For every release, preserve:
- version and tag;
- exact source commit SHA;
- CI run for that commit;
- publication date and release URL;
- manual checks and environment;
- known limitations and unresolved risks.

The release history and published notes are historical records. Do not rewrite past release claims to match current `main`.
