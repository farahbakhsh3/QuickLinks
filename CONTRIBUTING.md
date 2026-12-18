# Contributing to QuickLinks

> **Documentation baseline:** QuickLinks 4.0.0 release candidate. This guide describes the current candidate source, not a published release.

This guide defines the repository's change and review expectations. It does not replace the topic-specific documentation linked from [docs/README.md](docs/README.md).

## Before changing code

1. Read [Architecture](docs/ARCHITECTURE.md) and the guide for the affected subsystem.
2. Check the existing tests before adding new test infrastructure.
3. Keep the change limited to one coherent behavior or maintenance objective.
4. Confirm whether the change affects persisted data, Chrome permissions, extension identity, backup compatibility, or release metadata. These require explicit review.

## Local setup

Requirements:
- Google Chrome with Manifest V3 support for manual extension verification.
- Node.js 22 or newer.
- npm.

Install development dependencies and run checks:

```bash
npm ci
npm test
npm run test:browser
npm run test:release
npm run test:all
```

The extension itself is loaded unpacked from the repository root. No bundler or compilation step is used.

## Change requirements

- Preserve existing user data and backward compatibility unless a migration is explicitly designed and tested.
- Do not silently change the JSON backup format or Chrome Sync record shape.
- Do not add host permissions or network destinations without documenting purpose, data flow, and user impact.
- Keep network and file input bounded. Validate untrusted data at the boundary where it enters the application.
- Use safe DOM APIs for untrusted text. Do not introduce unsafe HTML interpolation.
- Keep widget settings within the shared settings lifecycle. Do not create a separate persistence path for a widget.
- Add or update regression tests for changed behavior. Prefer behavioral tests over source-text assertions.
- Do not claim Chrome Sync provides distributed transactions or conflict-free multi-device writes.
- Do not include private extension signing material, user data, exported backups, or secrets in commits.

## Pull requests

A pull request should state:
- The user-visible or maintenance problem.
- The implementation and affected modules.
- Persisted-data, permission, privacy, and compatibility impact.
- Tests run and their actual results.
- Manual verification not performed and remaining risks.
- Rollback or recovery considerations for data-affecting changes.

Keep unrelated formatting, refactoring, and feature work out of the change. Avoid large rewrites when a small, testable change is sufficient. The v4.0.0 release work prioritizes security, reliability, data integrity, and release correctness over new features. The v4.0.0 release work prioritizes security, reliability, data integrity, and release correctness over new features.

## Documentation updates

Update documentation in the same pull request when a change affects:
- User-visible behavior or limitations: `docs/FEATURES.md`.
- Module ownership, dependencies, or script order: `docs/ARCHITECTURE.md`.
- Storage, sync, backup, or migrations: `docs/DATA_STORAGE_AND_RECOVERY.md`.
- Permissions, external requests, or data handling: `docs/SECURITY_AND_PRIVACY.md`.
- Test commands or verification coverage: `docs/TESTING.md`.
- Version, tag, installation, or release procedure: `docs/RELEASING.md` and `CHANGELOG.md`.

Do not duplicate the full same explanation across several documents. Put the canonical explanation in one place and link to it elsewhere.

## Review checklist

- [ ] Scope is focused and behavior is preserved outside the stated change.
- [ ] Relevant automated tests pass.
- [ ] Browser-only checks are either completed or explicitly listed as not performed.
- [ ] Data and backup compatibility are considered.
- [ ] Permissions and network behavior are reviewed.
- [ ] Documentation and code references match the implementation.
- [ ] Changelog and version metadata are updated when required.
