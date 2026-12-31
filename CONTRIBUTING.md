# Contributing to QuickLinks

This guide defines engineering and review requirements for the current 5.3.10 source candidate. The latest published release remains v5.1.0; the intended `v5.3.10` tag is pending. Do not describe the candidate as published.

## Before changing code

1. Read [Architecture](docs/ARCHITECTURE.md) and the canonical guide for the affected subsystem.
2. Inspect existing tests and preserve the classic-script, no-build runtime unless a separately reviewed design authorizes otherwise.
3. Keep each change focused on one coherent behavior or maintenance objective.
4. Identify effects on persisted data, Chrome permissions, network destinations, extension identity, backup compatibility, and release metadata.

## Local setup

Requirements: Chrome with Manifest V3 support, Node.js 22+, npm, and Playwright-managed Chromium for browser tests.

```bash
npm ci
npm test
npm run test:browser
npm run test:release
npm run test:all
```

Optional focused checks: `npm run test:accessibility` and `npm run test:performance`. The extension is loaded unpacked from the repository root; it has no build or runtime npm dependency.

## Engineering requirements

- Preserve user data and backward compatibility unless a migration is explicitly designed, tested, and documented.
- Do not silently change Chrome Sync record shapes or JSON backup schemas.
- Do not claim Chrome Sync provides distributed transactions or conflict-free multi-device writes.
- Do not add host permissions, external destinations, or data collection without documenting purpose, data flow, and user impact.
- Validate untrusted URLs, imported files, remote metadata, and image inputs at their trust boundaries.
- Render untrusted text with safe DOM APIs; avoid unsafe HTML interpolation.
- Keep widget settings in the shared settings lifecycle and shared draft.
- Guard asynchronous work against stale requests/renders.
- Give every controller explicit ownership of listeners, timers, previews, and teardown.
- Add behavioral regression tests; do not weaken meaningful assertions merely to obtain a green build.
- Never commit private signing material, exported user backups, secrets, or local artifacts.

## Pull request requirements

State the problem, scope, design, affected modules, compatibility impact, storage/backup implications, permissions/network/privacy implications, exact tests and results, CI evidence, manual checks not performed, remaining risks, and recovery considerations.

## Documentation requirements

Update the canonical guide in the same PR:
- User-facing behavior: `docs/FEATURES.md`.
- Runtime ownership/dependencies/script order: `docs/ARCHITECTURE.md`.
- Persistence/sync/backup/migrations: `docs/DATA_STORAGE_AND_RECOVERY.md`.
- Permissions/network/data handling: `docs/SECURITY_AND_PRIVACY.md`.
- Test inventory/verification boundaries: `docs/TESTING.md`.
- Version/tag/release procedure: `docs/RELEASING.md` and `CHANGELOG.md`.
- Navigation/status changes: root `README.md` and `docs/README.md`.

Keep one canonical explanation per subject and link to it elsewhere. Historical release notes and dated audits are evidence records; do not rewrite them to imply later changes shipped in an earlier release.

## Review checklist

- [ ] Scope is focused and behavior outside it is preserved.
- [ ] Relevant unit, browser, and release-integrity tests pass.
- [ ] Manual-only checks are completed or explicitly listed as not performed.
- [ ] Data and backup compatibility are verified.
- [ ] Permissions, network destinations, and privacy disclosures are reviewed.
- [ ] Controller lifecycle and teardown are covered.
- [ ] Documentation, code paths, and tests agree.
- [ ] Version metadata is aligned when a version change is intended.
- [ ] No publication or CI-success claim is made without evidence.
