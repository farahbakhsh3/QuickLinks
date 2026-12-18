# Release process

> **Documentation baseline:** QuickLinks 4.0.0 release candidate. This guide describes the current candidate source, not a published release.

## 1. Version sources

The extension version is declared in:
- `manifest.json`;
- `package.json`;
- `package-lock.json`.

These values must agree for a release. The Git tag identifies the immutable source snapshot. The GitHub Release describes that tag; changes merged after the tag are not retroactively included.

## 2. Release preparation

For the current v4.0.0 candidate, use [Release readiness](RELEASE_READINESS_4.0.0.md) as the authoritative gate list and [Release notes](RELEASE_NOTES_4.0.0.md) as the candidate change summary. The candidate must not be tagged or published while a P0/P1 gate is open or any CI job is failing.


1. Confirm the intended scope and target version.
2. Review merged changes since the previous release.
3. Update `CHANGELOG.md` with user-visible and maintenance changes.
4. Update `README.md` and topic guides when behavior, requirements, permissions, or limitations changed.
5. Align all version metadata files.
6. Run `npm ci`, `npm test`, `npm run test:browser`, and `npm run test:release`.
7. Review the exact release diff and confirm no private signing key, backup, or local artifact is included.
8. Complete required manual checks and document any checks not performed.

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
- compare the release tag with the commit that was tested;
- verify the README identifies the actual latest published release;
- confirm post-tag commits are described as unreleased changes, not as part of the published artifact.

## 5. Installation and upgrade

QuickLinks is distributed as source for an unpacked Chrome extension. Users load the directory containing `manifest.json` through `chrome://extensions`. If extension identity changes, Chrome treats it as a different extension with a separate storage namespace; follow [Extension identity](EXTENSION_ID.md) and export data before migration.

## 6. Release evidence

For every release, preserve:
- version and tag;
- exact source commit SHA;
- CI run for that commit;
- manual checks and environment;
- known limitations;
- release URL.

The release history and published notes are historical records. Do not rewrite past release claims to match current `main`.
