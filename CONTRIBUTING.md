# Contributing

Thank you for considering a contribution to QuickLinks.

## Development setup

1. Fork or clone the repository.
2. Use Node.js 22 or newer.
3. Load the project as an unpacked extension from `chrome://extensions`.
4. Install the exact development dependency graph from the committed lockfile and run the full automated suite:

   ```bash
   npm ci
   npm run test:all
   ```

For a faster unit-only run, use `npm test`. The project has no build step or runtime npm dependencies. Playwright and axe-core are development-only dependencies for browser and accessibility tests. Keep `package-lock.json` synchronized with `package.json` and use `npm ci` in CI.

## Before submitting a change

- Keep the extension compatible with Chrome Manifest V3.
- Keep application logic separated into focused modules under `js/`.
- Do not add a dependency unless it provides clear value.
- Validate external input, especially URLs and imported backup data.
- Add or update unit, architecture, and browser regression tests for behavior changes.
- Keep script dependencies and DOM element references synchronized; architecture tests enforce the packaged script graph and static ID references.
- Keep README, CHANGELOG, release history, and affected technical documents synchronized.
- Preserve the committed dependency lockfile and use `npm ci`; do not update development dependencies without regenerating and reviewing `package-lock.json`.
- Run `npm run test:all` before requesting review; this includes unit/architecture, Chromium integration, performance/accessibility, and release-integrity tests.
- Review `docs/ARCHITECTURE_REVIEW_3_0.md` before proposing broad structural changes; report manual checks separately from CI results.
- Manually test affected UI behavior in Chrome.
- Update `README.md` and `CHANGELOG.md` when user-facing behavior changes.

## Pull requests

Describe the problem, the proposed solution, and how it was tested. Include screenshots for significant UI changes where practical.

## License

By contributing, you agree that your contributions are licensed under the repository's GNU GPL v3 license.
