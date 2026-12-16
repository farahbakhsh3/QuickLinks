# QuickLinks 3.2 — Browser Integration Testing

## Purpose

Add real Chromium execution for the highest-risk New Tab and settings flows. The suite complements, but does not replace, the existing Node.js VM tests.

## Automated browser coverage

`tests/browser/extension.integration.test.js` launches the unpacked Manifest V3 extension in an isolated persistent Chromium profile and verifies:

- Extension page startup and dashboard rendering.
- Global Settings preview followed by Cancel restoration.
- Settings Save persistence across a full page reload.
- Keyboard activation and Escape dismissal of the settings dialog, including focus restoration.

Each test receives a temporary browser profile. Chrome Sync and local extension storage are cleared before assertions so tests do not depend on a developer's personal profile.

## CI execution

The GitHub Actions workflow installs the pinned Playwright package and its Chromium browser, then runs the integration suite under Xvfb. The ordinary `npm test` suite remains unchanged and runs first.

## Verification boundaries

- This suite runs Chromium with the extension loaded. It is not a test in a user's signed-in Google Chrome profile.
- Cross-profile Chrome Sync, Google account propagation, quota behavior under real account/network conditions, and permission prompts remain manual checks.
- Browser tests do not prove compatibility with every Chrome release or operating system.
- The extension's broad HTTP/HTTPS host permissions are retained; permission prompts and real external-site metadata retrieval require a separate manual verification record.

## Acceptance criteria

- Existing unit tests continue to pass.
- Browser tests cover startup, settings Save/Cancel, reload persistence, and keyboard dialog behavior.
- CI executes both test layers.
- No application runtime code or persisted data schema is changed in this step.


## Integration and CI status

PR #26 was merged after PR #25. The final PR workflow [#49833803907](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49833803907) passed both the unit and browser jobs. The current `main` workflow [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841) also passed all jobs. Cross-profile Sync and real signed-in Chrome behavior remain outside this automated suite.
