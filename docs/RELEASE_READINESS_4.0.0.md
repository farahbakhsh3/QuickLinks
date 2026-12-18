# QuickLinks 4.0.0 release readiness

**Status:** Release candidate prepared; final post-documentation CI rerun required  
**Publication:** Blocked — no tag or GitHub Release has been created  
**Baseline:** `main` after PR #45 and PR #46  
**Release objective:** Reliability, security assurance, and release integrity; no unrelated feature additions.

## 1. Version identity

| Source | Required value |
| --- | --- |
| `manifest.json` | `4.0.0` |
| `package.json` | `4.0.0` |
| `package-lock.json` | `4.0.0` |
| `package-lock.json` root package | `4.0.0` |
| Release notes | `docs/RELEASE_NOTES_4.0.0.md` |
| Proposed tag | `v4.0.0` — not created |
| Latest published version | `v3.9.0` |

## 2. Automated gates

- [ ] `npm ci` succeeds on the candidate commit.
- [ ] `npm test` passes on the final updated candidate commit.
- [ ] `npm run test:browser` passes on the final updated candidate commit.
- [ ] `npm run test:release` passes on the final updated candidate commit.
- [ ] GitHub Actions is green for all required jobs on the exact commit to be merged/tagged.
- [x] Manifest, package, lockfile, README, changelog, and v4.0.0 release notes are aligned.

**Latest completed CI evidence (before this documentation-only synchronization):** workflow [#50292832581](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50292832581) passed `unit`, `browser`, and `release` on commit `fbce05c83a88717d3ac03835f5ba1c938eb72636`. The documentation update changes the PR head; rerun all required jobs and record the new SHA before merging. The earlier baseline release-integrity failures were corrected by this candidate.

## 3. Blocking engineering and manual gates

The following items were carried forward from the dated [Production Hardening Audit](PRODUCTION_HARDENING_AUDIT.md). Their confidence labels must be preserved; risks are not confirmed defects until reproduced.

| Finding | Severity | Required evidence before publication | Current status |
| --- | --- | --- | --- |
| PH-001 — Cross-profile Chrome Sync consistency | P0 | Two independent Chrome profiles, concurrent writes, delayed/out-of-order propagation, stale-generation and recovery tests | Open / not verified |
| PH-002 — Network destination policy and broad host permissions | P1 | Redirect, loopback, private, link-local, IPv6 and user-consent policy tests; product decision preserving intranet support | Open / not verified |
| PH-003 — Branch protection and merge gates | P1 | Authorized inspection proving PR-only changes and required unit/browser/release checks | Unverified |
| PH-005 — Backup restore failure atomicity | P1 | Failure injection across Chrome Storage and IndexedDB; old dataset remains recoverable | Open / not verified |
| PH-010 — Network fetcher security regression coverage | P1 | Redirect-chain, unusual IP, malformed response, streaming timeout and size-limit regression suite | Open / not verified |

These gates are not cleared by changing documentation or passing the current unit tests. Do not mark them complete without the listed evidence.

## 4. Additional quality checks

- [ ] IndexedDB connection lifecycle and version-change handling validated (PH-006).
- [ ] Module boundaries and classic-script dependency contracts reviewed (PH-007/PH-008).
- [ ] Lint/format/coverage strategy baselined without mass reformatting (PH-009).
- [ ] Weather/calendar external-service timeout, cache TTL, and stale-data behavior documented and tested (PH-011).
- [ ] Keyboard-only and screen-reader workflows manually verified; axe results triaged (PH-012).
- [ ] Performance measured on a documented representative device.

## 5. Release procedure after gates pass

1. Complete all blocking checks and record environment, exact steps, and results.
2. Merge the reviewed release-preparation PR.
3. Run the complete workflow on the resulting `main` commit.
4. Finalize the changelog and release notes with the actual date and exact source SHA.
5. Create tag `v4.0.0` on that exact validated commit.
6. Verify the tag SHA and metadata.
7. Publish the GitHub Release from that tag.
8. Update README to identify v4.0.0 as the latest published release.
9. Preserve post-tag changes under `[Unreleased]`.

## 6. Release decision

**Current decision: DO NOT PUBLISH.** Merge of the preparation PR is separate from publication. The remaining P0/P1 engineering and manual gates below still block creation of `v4.0.0` tag and GitHub Release.

The candidate metadata and documentation can be reviewed, but publication remains blocked until all P0/P1 gates above are closed with evidence and the exact release commit passes all CI jobs. This is intentional: a release checklist must expose unresolved risk rather than turn an unverified item into a green status.
