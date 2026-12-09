# Contributing

Thank you for considering a contribution to QuickLinks.

## Development setup

1. Fork or clone the repository.
2. Use Node.js 18 or newer.
3. Load the project as an unpacked extension from `chrome://extensions`.
4. Run the automated tests:

   ```bash
   npm test
   ```

No build step or third-party package installation is currently required.

## Before submitting a change

- Keep the extension compatible with Chrome Manifest V3.
- Keep application logic separated into focused modules under `js/`.
- Do not add a dependency unless it provides clear value.
- Validate external input, especially URLs and imported backup data.
- Add or update unit tests for behavior changes.
- Manually test affected UI behavior in Chrome.
- Update `README.md` and `CHANGELOG.md` when user-facing behavior changes.

## Pull requests

Describe the problem, the proposed solution, and how it was tested. Include screenshots for significant UI changes where practical.

## License

By contributing, you agree that your contributions are licensed under the repository's GNU GPL v3 license.
