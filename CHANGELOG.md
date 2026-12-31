# Changelog

All notable user-facing and engineering changes to QuickLinks are documented here.

This changelog follows the structure of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Entries describe changes delivered by the corresponding source line; they are not a substitute for release tags, CI evidence, or security review.

## [Unreleased]

No additional changes have been recorded after the v5.4.0 release candidate.

## [5.4.0] - 2026-12-31

> **Status:** Release candidate; publication pending. Intended tag: `v5.4.0`.

### Added
- Expand the built-in background gallery to all 74 packaged artworks: 62 JPG photographs and 12 SVG illustrations across Nature, Abstract, Architecture, and Minimal.
- Register every packaged image in the validated preset catalog with a stable unique ID, category, local source/thumbnail path, display defaults, and asset-appropriate license metadata.
- Keep all preset artwork local to the extension package so the gallery works offline and adds no CDN requests or extension permissions.

### Changed
- Extend BackgroundManager path and license validation to support safe JPG filenames, including spaces, parentheses, apostrophes, underscores, and periods, while retaining strict extension-local paths.
- Expand catalog tests to discover every packaged SVG/JPG, verify JPEG signatures, enforce unique IDs and safe paths, and apply an offline asset-size budget.
- Document the repository owner's free-license confirmation for the 62 JPG files without inventing missing license names, authors, or source URLs.
- Give all 62 JPG presets clear, sequential Persian display titles within their categories (for example, «طبیعت ۰۱»); retain the original SVG titles, asset filenames, and stable preset IDs.
- Align source version metadata and documentation at `5.4.0`; publication remains pending.

## [5.3.10] - 2026-12-31

> **Status:** Release candidate; publication pending. Intended tag: `v5.3.10`. This candidate supersedes the unpublished v5.3.8 candidate. It consolidates the dashboard visual-system, shortcut-card, and background-preset workstreams already present on `main`; the version increment itself adds no new runtime feature.

### Included
- Carry forward the shared dashboard visual system and refined, responsive shortcut cards.
- Include dedicated background settings with default, solid-color, local-image, and bundled-preset modes.
- Include twelve bundled SVG background illustrations across Nature, Abstract, Architecture, and Minimal categories.
- Preserve image-fit controls, optional background visibility behind the Links panel, and backup/restore support for custom background images.
- Align Manifest V3, npm package, and package-lock metadata at `5.3.10`.

### Verification
- Require Unit, Chromium Browser, and Release Integrity CI to pass on the exact release commit.
- Keep manual keyboard, screen-reader, visual, and cross-profile Sync verification distinct from automated CI evidence.

## [5.3.8] - 2026-12-31

> **Status:** Source candidate; not yet tagged or published. This version supersedes the unpublished v5.3.0 candidate. The 5.2.0 visual-system, 5.2.1 shortcut-card, and 5.3.0 background-preset workstreams are included in this release line; none was published as a standalone release.

### Release metadata
- Align the Manifest V3 extension version, npm package version, and both package-lock version fields at `5.3.8`.
- Carry forward the already-implemented dashboard visual system, shortcut-card refinements, dedicated background settings, twelve bundled SVG presets, and backup/restore integration. This version alignment does not claim additional user-facing features beyond the merged source.

### Verification
- Re-run unit, Chromium browser, and release-integrity CI against the exact v5.3.8 candidate commit before publication.
- Preserve the distinction between automated checks and manual keyboard, screen-reader, and visual review.

## [5.3.0] - 2026-12-31

> **Status:** Source candidate; not yet tagged or published. The 5.2.0 visual-system and 5.2.1 shortcut-card workstreams below are included in this 5.3.0 candidate; neither was published as a standalone 5.2.x release.

### Added
- Add a validated, versioned catalog of twelve original 1920×1080 SVG background illustrations: three each for Nature, Abstract, Architecture, and Minimal.
- Add a responsive preset gallery with category filters, lazy-loaded local artwork, keyboard-operable selection, accessible selected-state feedback, and shared image-fit controls.

### Changed
- Move dashboard background controls into a dedicated **پس‌زمینه** category in Global Settings, directly after **ظاهر برنامه**.
- Keep Appearance focused on theme and accent selection; preserve existing background values, preview, and persistence behavior during the settings navigation refactor.
- Adapt the settings category navigation to three items on narrow screens.
- Apply the shared spacing, radius, elevation, motion, focus, and shortcut-card design tokens across dashboard surfaces.
- Refine shortcut-card density, icon frames, title/group hierarchy, action controls, drag feedback, and narrow-screen sizing.

### Verification
- Add architecture and settings assertions for the dedicated background category and its navigation wiring.
- Add twelve original, offline SVG background artworks across four catalog categories, with explicit in-repository licensing metadata and catalog integrity tests.
- Extend BackgroundManager with cached, validated preset lookup and extension-local URL resolution; preserve custom-image metadata independently from the active mode.
- Validate preset IDs during backup restore, preserve the selected preset when custom image data is restored, and include available dormant custom images in backups.
- Add an accessible, responsive preset gallery with category filters, lazy-loaded local artwork, selected-state feedback, and shared image-fit controls.
- Add end-to-end v3 backup/restore coverage proving that a selected preset and its dormant custom image survive a round trip without embedding preset artwork.
- Add quality gates for duplicate catalog IDs, unsupported licenses, SVG safety, package-size budgets, permission stability, mobile layout, theme persistence, and Links-panel rendering.

## [5.2.1] - Unreleased

> **Publication status:** This workstream was folded into the v5.3.0 source candidate. No standalone `v5.2.1` tag or GitHub Release was published.

### Changed
- Refine shortcut cards into a denser, more consistent visual hierarchy with compact sizing, aligned icon frames, readable titles, and subtle group pills.
- Improve the add-link tile, action-menu affordance, drag feedback, and small-screen card sizing.

### Verification
- Add shortcut-card CSS contract coverage and Chromium responsive-layout checks.

## [5.2.0] - Unreleased

> **Publication status:** This workstream was folded into the v5.3.0 source candidate. No standalone `v5.2.0` tag or GitHub Release was published.

### Changed
- Establish shared design tokens for spacing, radii, elevation, motion, focus treatment, and shortcut-card dimensions.
- Normalize key dashboard surfaces and controls around the shared visual system without changing the no-build runtime or user data formats.
- Refine shortcut-card hover elevation and ensure the card action menu remains reachable on touch and keyboard interfaces.
- Respect `prefers-reduced-motion` by suppressing non-essential transitions and hover movement.

### Verification
- Add static design-system contract tests; run the existing unit, browser, accessibility, and release-integrity suites before merge.

## [5.1.0] - 2026-12-26

> **Publication status:** Officially published on 2026-12-26. Tag `v5.1.0` and the corresponding stable GitHub Release are verified.

### Added

- **Custom dashboard backgrounds:** Add default, solid-color, and local-image background modes, independently configurable from the Light/Dark/System application theme.
- **Theme-aware color presets:** Provide eight curated solid-background presets for each light and dark theme while preserving the selected color when the effective theme changes.
- **Image presentation controls:** Add seven image-fit modes — Cover, Contain, Stretch, Original size, Fit width, Fit height, and Tile — with immediate preview and persisted selection.
- **Links-panel background visibility:** Add a separate Appearance preference to show or hide the selected dashboard background behind the Links panel.
- **Background-aware backups:** Extend JSON backup format v3 to include optional custom dashboard background image data.
- **Links-panel status footer:** Display the visible shortcut count, Chrome Sync information, and manifest-derived extension version in a compact footer inside the Links panel.

### Changed

- **Modular application composition:** Establish `DashboardController` as the runtime composition root for application state, feature controllers, rendering, startup, and teardown.
- **Explicit application state:** Encapsulate dashboard data, active group, search term, and transaction coordination in `ApplicationState`.
- **Dedicated view and controller boundaries:** Extract shortcut rendering and icon hydration into `LinksView`; isolate link forms, group management, shortcut context menus, settings, backup workflows, and widget startup coordination in dedicated controllers.
- **Minimal bootstrap:** Reduce `newtab.js` to a small bootstrap while retaining the existing ordered classic-script runtime. The architecture does not introduce a bundler, framework, ES-module migration, or runtime dependency.
- **Lifecycle ownership:** Add explicit teardown for owned event handlers and feedback timers, and delegate application shutdown through the application lifecycle.
- **Status-footer presentation:** Place the footer immediately after the shortcut grid in normal document flow. Use an opaque theme surface, responsive wrapping, and styling independent of custom dashboard backgrounds.
- **Settings event scoping:** Restrict accent-selection click handling to actual accent controls so unrelated interactions do not reapply stale settings or reset the Links-panel background visibility control.

### Fixed

- Correct the settings interaction in which the document-wide accent selector could also match the root HTML element. The scoped handler prevents unrelated clicks from triggering stale accent settings; the background visibility control's draft update and persistence are covered by regression tests.
- Align the dashboard composition and LinksView integration with the existing classic-script service contracts and transaction factory.

### Compatibility

- Preserve import compatibility for JSON backup formats v1 and v2 while making v3 the current export format.
- Validate supported custom background image types (PNG, JPEG, and WebP), enforce the 5 MiB input limit, and store image bytes in profile-local IndexedDB.
- Keep shortcut and supported settings metadata in Chrome Sync; custom icon and background image blobs remain profile-local rather than synchronizing as image bytes.
- Preserve the existing Manifest V3, stable extension identity, and no-build/no-runtime-dependency model.

### Verification

- Add and update architecture, unit, release-integrity, and Chromium browser regression coverage for application composition, lifecycle behavior, background settings, backup compatibility, and status-footer behavior.
- The release-integrity suite checks alignment among `manifest.json`, `package.json`, and both version fields in `package-lock.json`.
- Automated checks do not claim cross-profile Sync conflict freedom, complete assistive-technology verification, real-device performance validation, penetration-test completion, or security certification. See [Testing and verification](docs/TESTING.md).

### Documentation

- Rework the current README and technical documentation baseline to describe the 5.1.0 source architecture, features, storage model, security boundaries, and release process.
- Add dedicated [v5.1.0 release notes](docs/RELEASE_NOTES_5.1.0.md) and preserve earlier published release records as historical documentation.

---

## [4.2.2] - 2026-12-24

### Added
- Add an independent Google Search widget with its own enable/disable setting; submit by Enter or button to open Google results in the current tab.
- Add a shortcut-card context menu with current-tab/new-tab navigation, edit, copy URL, delete, keyboard invocation, arrow navigation, and focus restoration.

### Changed
- Redesign the dashboard into a utility rail and a main content column: clock, Jalali calendar, and weather sit to the left; Google Search and Links sit to the right.
- Make the Google Search and Links panels equal width, preserve a 16px separation below the header and between the main panels, and stack the layout responsively on narrow viewports.
- Localize the Google Search heading and explanatory hint in Persian; place the multicolor Google mark beside the heading rather than inside the input.
- Keep the Links-panel search independent as a local shortcut filter.

### Security and compatibility
- Keep Google navigation fixed to `https://www.google.com/search`; query text is trimmed and URL-encoded, empty queries are ignored, and no new manifest permissions are introduced.
- Keep the shortcut context menu scoped to actual shortcut cards; preserve the existing deletion Undo workflow and sever the opener reference for new-tab navigation.

### Tests and documentation
- Add unit, architecture, release-integrity, and Chromium browser coverage for Google Search, widget enablement, layout, and shortcut context-menu flows.
- Update the current documentation baseline and add version-specific guides and release notes for the Google Search widget, dashboard layout, and Persian heading.
- Merge PRs #50, #51, and #52 into `main` using merge commits.
- Post-merge workflow [#51603597182](https://github.com/farahbakhsh3/QuickLinks/actions/runs/51603597182) passed Unit, Browser/Chromium, and Release Integrity jobs on the merged `main` commit `09277ca44d1b0f2dd3351d34a8dbe8e5c02594a1`.
- Publish QuickLinks v4.2.2 on 2026-12-24. See [GitHub Release v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

## [4.0.0] - 2026-12-18

### Fixed
- Fix the Weather city-search lifecycle race: Global Settings previews no longer invalidate an in-flight geocoding request. The pending response is rendered and its loading state is cleared correctly.
- Add deterministic regression coverage for settings-preview reapplication during a pending city search.

### Improved
- Add 16px of vertical spacing between the page header and dashboard content.
- Display the installed extension version in the dashboard footer, reading the value directly from the Chrome manifest and keeping the footer responsive on narrow screens.

### Release integrity
- Align Manifest, npm package, and lockfile metadata at `4.0.0`.
- Repair release-integrity checks that referenced removed v3-era documents and incorrectly treated the published v3.9.0 release as a release candidate.

### Documentation
- Add the Weather city-search lifecycle postmortem with root cause, event sequence, lifecycle invariants, regression matrix, and review checklist.
- Publish QuickLinks v4.0.0 as GitHub Release [v4.0.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.0.0) on 2026-12-18.
- Tag `v4.0.0` points to commit `75da50bc7d06f8c07415ac9f94f1bbdc43c8273e`; the tag workflow passed unit, browser, and release-integrity jobs ([run #50294900052](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50294900052)).
- Publish the release with no attached binary assets; GitHub-generated source archives are available from the release page.
- Carry unresolved post-release hardening findings into the follow-up plan; see `docs/RELEASE_READINESS_4.0.0.md`.

## [3.9.0] - 2026-12-17

### Changed
- Remove the introductory welcome hero from the New Tab dashboard and its unused styles.
- Open Global Settings on **Appearance** by default; preserve direct navigation to widget-specific settings.
- Replace shortcut and custom-group deletion confirmation panels with immediate deletion and independent five-second Undo toasts.
- Restore a deleted shortcut's cached local icon and its original group when available; restore a deleted group's affected shortcut assignments without overwriting later user changes.
- Keep explicit confirmation for full-dashboard replacement during backup restore.

### Fixed
- Prevent the initial Weather forecast request from being invalidated when the widget settings are reapplied unchanged during New Tab startup.
- Add a regression test for the startup lifecycle race so the forecast renders without a manual refresh click.
- Add browser coverage for shortcut/group Undo and multiple pending deletion toasts.

## [3.0.0] - 2026-12-17

### Reliability and data integrity
- Validate persisted Chrome Sync groups and shortcut records before exposing them to the UI.
- Align group-name limits across the editor, domain rules, and backup import validation.
- Preserve the seven-custom-group creation rule while applying a separate 100-group compatibility cap to Chrome Sync and backup imports.
- Reject duplicate shortcut IDs after whitespace normalization and normalize backup group references before import.
- Align backup favicon-source URL validation with the persisted-data validation contract.
- Bound Weather API response streaming to 1 MiB and cover oversized, invalid-JSON, and timeout responses.
- Resolve cached shortcut icons concurrently; cap automatic favicon acquisition at three concurrent jobs and deduplicate requests for the same URL.

### Architecture and browser tests
- Add architecture checks for script packaging/order, DOM ID integrity, manifest resources, and test-command wiring.
- Add Chromium user-flow coverage for shortcut CRUD, group lifecycle/reassignment, backup restore confirmation, and widget visibility persistence.
- Add regression tests for invalid persisted URLs, duplicate shortcut IDs, invalid group references, and group-name boundaries.
- Add bounded/deduplicated icon-acquisition tests and a deterministic Chromium cold-cache queue benchmark.
- Avoid running release-integrity tests twice by separating the unit test list from the release suite.

### CI and documentation
- Upgrade checkout/setup-node actions to v5 and restrict workflow permissions to contents read.
- Update README, CHANGELOG, project review, and architecture review to reflect the post-merge audit.

### Validation
- PR #34 passed all three GitHub Actions jobs: 119 unit tests, 13 browser tests, and release-integrity checks.
- The deterministic cold-cache queue completed 120 requests with maximum concurrency exactly 3.
- The reported 500/1,000/2,000-card rendering measurements were 14.1/44.9/92.4 ms in one CI run; these are observations, not performance thresholds.
- Cross-profile Sync, real-device cold-cache profiling, and complete accessibility review remain manual release gates.

### Security
- Validate shortcut and site-title fetch URLs at their input and network boundaries.
- Accept only HTTP and HTTPS URLs; reject embedded credentials, malformed hosts, and URLs longer than 2,048 characters.
- Enforce streamed calendar response limits and reject oversized backup imports before reading their full contents.
- Retain broad HTTP/HTTPS host permissions (Option A) to preserve automatic title and favicon retrieval for arbitrary domains.

### Reliability
- Add behavioral regression coverage for widget settings draft callbacks and out-of-order Weather city-search responses.
- Strengthen Chrome Sync generation-failure coverage to verify cleanup of incomplete writes while preserving the previous active generation.

### Browser integration
- Add Playwright/Chromium coverage for extension startup, Global Settings Save/Cancel, reload persistence, keyboard dialog behavior, and focus restoration.
- Run the browser suite in a dedicated CI job.

### Performance and accessibility
- Add repeatable Chromium rendering measurements for 500, 1,000, and 2,000 shortcuts.
- Add axe-core WCAG 2.1 A/AA scans for the dashboard and Global Settings dialog.
- Add semantic calendar-grid and arrow-key navigation regressions.

### Release integrity and documentation
- Add release-integrity tests for Manifest V3, CSP, packaged local scripts, host permission scope, runtime dependencies, and synchronized version metadata.
- Add `npm run test:all` for unit, browser, and release-integrity suites.
- Synchronize README, CONTRIBUTING, release history, project review, and technical workstream documentation.
- Merge PRs #24–#29 and documentation/test audit PR #31 into `main`.

### Validation
- GitHub Actions run [#49872142841](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49872142841) passed the unit, browser, and release jobs on the merged `main` commit.
- Repository owner reported 10/10 manual Chrome checks successful on 2026-12-16. This owner-reported checklist does not cover cross-profile Sync, DevTools heap/listener profiling, or a complete screen-reader/WCAG audit.
- **Release status:** 3.0.0 candidate metadata is prepared; publication remains gated on the outstanding manual sign-off items in `docs/FINAL_RELEASE_AUDIT_3_5.md`.

All notable changes to QuickLinks from the first stable release through version 3.0.0 are documented here.

The entries describe user-visible changes, reliability improvements, compatibility changes, and important implementation details. Dates use ISO 8601 format.

### Production hardening follow-up — PR #37 (merged)

- Serialize data transactions across New Tab pages in the same Chrome profile with Web Locks and reload the latest persisted state after acquiring the lock.
- Detect stale Chrome Sync generations before switching the active metadata pointer; reject detected conflicts and clean up uncommitted chunks.
- Validate lunar API payloads and cached solar/Hijri date relationships; use valid stale cache when refresh fails.
- Add lunar regressions for valid data, fresh cache, stale-cache fallback, malformed dates, and timeout.
- Fail axe-core CI checks on serious and critical findings across the dashboard, Global Settings, shortcut editor, backup dialog, group editor, and Weather widget settings.
- Add a committed lockfile for Playwright and axe-core and verify package/lockfile alignment in Release Integrity tests.
- Add a 1,000 ms CI regression guardrail for rendering 2,000 shortcut cards.
- Preserve the existing product decision to support private and intranet HTTP(S) shortcut destinations; cross-profile Chrome Sync conflict handling remains a documented limitation.
- Merge PR #37 as squash commit `7ec334e0a56486c141f4f3e49165b9dd4b0436ff`.
- Verify the exact PR head in workflow [#50033103235](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033103235): 126 unit tests, 17 Chromium browser tests, and 7 release-integrity tests passed.
- The six axe-core surfaces reported no serious or critical violations. The 2,000-card benchmark rendered in 49.7 ms in that CI run; 120 cold icon requests respected the concurrency cap of 3.
- Post-merge `main` workflow [#50033283418](https://github.com/farahbakhsh3/QuickLinks/actions/runs/50033283418) passed all three jobs after retrying one transient keyboard-navigation browser-test failure.

## [2.2.0] - 2026-12-15

### Fixed
- Preserve saved Weather temperature and wind-speed units when users save Global Settings without opening the Weather settings view.
- Restore the complete Weather module state on Cancel, including the selected city and measurement units.
- Apply Clock and Calendar settings previews from the active draft instead of reading only committed settings.
- Refresh clock formatting immediately when preview settings change, without waiting for the next timer tick.
- Prevent concurrent edits while the asynchronous settings save is running; restore the dialog interaction state in a `finally` path.
- Ignore out-of-order Weather city-search responses after the query changes.
- Stop favicon downloads while streaming when the 1 MiB byte limit is exceeded, and reject oversized Content-Length responses before reading.
- Reject impossible Jalali calendar dates using the actual month length and normalize malformed Weather coordinates to no selected location.
- Check the total Chrome Sync payload and item count before writing; remove partial new-generation chunks after a failed write while retaining the previous active generation.
- Keep widget enabled/disabled status text synchronized with the checkbox and align Weather gear dimensions with the other widgets.

### Changed
- Extend Widget Settings Registry from metadata-only definitions to a shared lifecycle contract for defaults, normalization, form rendering, control binding, settings entry points, application, and restoration.
- Delegate widget enablement, settings rendering, event binding, application, and restoration from the settings coordinator to the registry.
- Delegate widget-specific normalization from SettingsManager to the registry while retaining the existing settings storage shape and Weather compatibility mirror.
- Make `settings.weather.enabled` canonical; normalize the legacy `settings.widgets.weather.enabled` mirror from that value.
- Update extension and package metadata to version 2.2.0.

### Validation
- Add regression tests for Weather draft preservation, Cancel restoration, immediate Clock preview, Calendar preview, registry lifecycle methods, and coordinator delegation.
- GitHub Actions run [#380](https://github.com/farahbakhsh3/QuickLinks/actions/runs/49578228411): 101 tests passed, 0 failed.
- Manual Chrome verification: repository owner reported 10/10 checks passed on 2026-12-16. Checks covered shortcut metadata, shortcut editing/deletion, group management, Global Settings, widget settings, Save/Cancel, live previews, Weather city/unit controls, drag-and-drop, resizing, keyboard navigation, and responsive window sizes. This is owner-reported manual testing, not CI evidence or a complete WCAG audit.

## [2.1.0] - 2026-12-15

### Added
- Introduce a shared Widget Settings Registry describing each widget's stable ID, display metadata, settings panel, and enabled-state path.
- Add a consistent, accessible settings gear to the clock, Jalali calendar, and weather dashboard widgets.
- Add independent enable/disable controls and settings entry points for every registered widget in Global Settings.
- Add dedicated in-dialog settings views for clock, calendar, and weather, with an explicit Back action to return to the widget list.
- Add a shared settings navigation flow so dashboard gear buttons and Global Settings gear buttons open the same widget settings view.
- Add regression tests for registry definitions, widget settings entry points, inline navigation, and weather draft behavior.

### Changed
- Replace the separate Weather Settings dialog with an inline view inside Global Settings. Opening or editing widget settings no longer closes or replaces the parent dialog.
- Move clock, calendar, and weather preferences into their own dedicated settings views.
- Keep appearance and widget preferences in one settings draft and persist them together through the existing transactional storage path.
- Keep widget visibility independent from its saved preferences; disabling a widget hides it without deleting its settings.
- Keep the existing weather settings data fields and legacy weather enabled-state compatibility.
- Update the settings layout and responsive styles for consistent gear controls and mobile-friendly in-dialog navigation.
- Upgrade the extension and package versions to 2.1.0.

### Compatibility
- Existing clock, calendar, and weather preferences are retained.
- Existing installations continue to use the current settings storage shape; no destructive storage migration or backup format change is required.
- The separate weather dialog is removed from the UI; weather preferences are now edited through the shared Global Settings draft.

### Validation
- Add tests for registry metadata, all widget settings panels, gear buttons, the single-dialog navigation flow, and weather draft collection.
- GitHub Actions runs the complete Node.js test suite for this pull request. Results are recorded after CI completes.

## [2.0.2] - 2026-12-15

### Fixed
- Correct the Global Settings control update flow so checkbox state is read from the native input event and retained without re-rendering the entire settings form after every change.
- Keep checkbox values and the settings draft synchronized for clock, calendar, and weather options.
- Keep accent swatch selection updates independent from checkbox rendering.

### Validation
- Add behavioral unit tests for checkbox input and select change event binding.
- Add regression coverage to ensure settings preview does not overwrite checkbox state during interaction.
- Upgrade the extension and package versions to 2.0.2.

## [2.0.1] - 2026-12-15

### Changed
- Replace blocking browser alert messages with an accessible, non-modal feedback banner.
- Keep validation and save feedback next to the relevant settings and form controls.
- Replace native prompts for group creation and renaming with an inline editor.
- Replace native confirmations for deleting shortcuts/groups and restoring backups with contextual inline confirmations.
- Keep Global Settings and Weather Settings open after saving so feedback remains visible in the relevant form.

### Validation
- Add regression tests against native alert, confirm, and prompt calls.
- Retain dedicated dialogs for workflows that need a separate workspace, including shortcut editing, settings, and backup/restore.

## [2.0.0] - 2026-12-14

### Added
- Add a Global Settings center with Appearance and Widgets sections, accessible from the top bar.
- Add Light, Dark, and System theme modes, including live response to operating-system color-scheme changes.
- Add eight accent-color presets backed by semantic CSS custom properties and theme-aware foreground colors.
- Add independent visibility controls for the clock, Jalali calendar, and weather widgets.
- Add clock options for date visibility, seconds, and 12/24-hour format; add a calendar option for selected-day details.
- Add direct access to the existing weather-specific settings from the Global Settings center.
- Add live preview with Save and Cancel; save the settings draft through the existing transactional storage path.

### Changed
- Normalize legacy settings with safe defaults while preserving existing theme and weather preferences.
- Preserve all supported settings fields in JSON backup and restore, and accept the System theme in backup validation.
- Upgrade the extension and package versions to 2.0.0.

### Validation
- Add settings normalization, theme resolution, accent token, widget integration, and Global Settings UI regression tests.
- GitHub Actions validation is triggered by the version 2.0.0 branch commit.

## [1.8.0] - 2026-12-14

### Added
- Add a compact weather widget to the existing dashboard side rail without changing the central shortcut panel.
- Show current conditions, apparent temperature, humidity, precipitation probability, wind speed, and a compact hourly forecast.
- Add an expandable five-day forecast.
- Allow users to search for and select a city manually, enable or disable the widget, and configure temperature and wind-speed units.
- Persist weather preferences and the selected city in Chrome Sync settings; keep forecast cache local to each device.
- Add request timeouts, stale-cache fallback, manual refresh, and safe handling for unavailable or invalid weather data.
- Retrieve weather and geocoding data from Open-Meteo without embedding an API key or requesting browser geolocation.
- Add weather API, cache, settings-normalization, and UI integration regression tests.

### Changed
- Upgrade the extension and package versions to 1.8.0.
- Update README feature, configuration, privacy, and version-history documentation.

### Validation
- GitHub Actions validation is triggered by commits to this branch.

## [1.7.1] - 2026-12-13

### Added
- Add an explicit metadata-loading state to the add-link form.
- Disable **Save link** while website title and favicon retrieval are pending.
- Add a hover tooltip to the disabled save-button wrapper. The tooltip explains that the user must wait until metadata retrieval succeeds or fails.
- Add regression coverage for the loading state, disabled save button, tooltip, and recovery after asynchronous requests settle.

### Changed
- Run title and favicon retrieval concurrently and wait for both operations to settle before allowing the link to be saved.
- Keep the existing loading indicator and status message visible while metadata is being retrieved.
- Keep the save button's state synchronized with the current metadata request.

### Fixed
- Re-enable saving after both metadata requests finish, whether both succeed, one fails, or both fail. A retrieval error must not leave the form permanently locked.
- Prevent an older asynchronous request from changing the current form or save-button state after the URL changes or the dialog is reset.
- When automatic title retrieval fails, leave the title empty so the user can enter it manually.
- When automatic favicon retrieval fails, use the bundled default icon and avoid repeating the failed retrieval during the same save operation.
- Preserve user-selected custom icons and manually edited titles.

### Validation
- GitHub Actions: **58 tests passed, 0 failed**.

## [1.7.0] - 2026-12-12

### Added
- Add a three-dot action menu to every custom group (the built-in General group is excluded).
- Add inline **Rename** and **Delete** actions to each custom group's menu.
- Add a **＋** control after the group filters to create a new group.
- Enforce a maximum of seven custom groups. The built-in General group does not count toward the limit.
- Reject empty and duplicate group names.
- Disable the create-group control when the seven-custom-group limit has been reached.
- Add regression tests for group creation limits, name validation, rename behavior, deletion behavior, and the new controls.

### Changed
- Remove the standalone **Manage Groups** button and its separate management dialog.
- Move group management actions next to the relevant group filter, reducing navigation between the dashboard and a separate dialog.
- Preserve the internal group ID when renaming a group so existing shortcuts remain assigned to it.
- Keep the existing deletion behavior: shortcuts assigned to a deleted custom group are moved to General.
- Upgrade the extension and package versions to 1.7.0.

## [1.6.0] - 2026-12-12

### Added
- Pin the Chrome Extension ID by adding a generated RSA public key to `manifest.json`.
- Establish the stable Extension ID `hlemnomoachckgioealmjnlejpinebmb` for unpacked installations using the repository manifest.
- Add documentation for installing the same extension identity on multiple devices.
- Add migration instructions for installations that used an earlier, different Extension ID.
- Add a regression test that derives the Chrome Extension ID from the manifest public key and verifies the expected value.

### Changed
- Upgrade the extension and package versions to 1.6.0.
- Ignore local PEM files so a private signing key is not accidentally added to the public repository.

### Security
- Keep the matching private PEM key outside the public repository.
- Publish only the public key in `manifest.json`. The private key must be stored securely and retained for future CRX signing.
- Document that a public manifest key is sufficient to preserve the ID for **Load unpacked**, while CRX signing requires the corresponding private key.

### Migration
- Chrome maintains separate storage namespaces for installations with different Extension IDs.
- Existing Sync data does not move automatically when switching IDs.
- Export JSON backups from old installations and import the selected backup into the fixed-ID installation. Import replaces current dashboard data; it does not merge separate backups.

## [1.5.1] - 2026-12-12

### Changed
- Reorganize the dashboard into a central links panel and a separate widget rail.
- Move the clock and Jalali calendar into separate compact widget cards in the left-hand rail.
- Keep search, group filters, and shortcut cards together inside the central links panel.
- Add reusable `.widget-box` styling for dashboard widget cards and future widgets.
- Preserve existing clock, calendar, search, group-filter, shortcut, storage, and calendar-data behavior.
- Upgrade the extension and package versions to 1.5.1.

### Validation
- GitHub Actions test workflow completed successfully.
- No changes were made to storage format, permissions, or calendar logic in this layout-only update.

## [1.5.0] - 2026-12-12

### Added
- Add a live local clock and an integrated monthly Jalali calendar to the New Tab dashboard.
- Add a Saturday-first calendar grid, month navigation, day selection, current-day highlighting, official holiday markers, and event details.
- Display Jalali dates and Persian numerals in the calendar.
- Bundle the 1405 holiday and observance dataset so the calendar remains usable offline.
- Refresh supported annual holiday and event data from FarsiUI when updated data is available.
- Validate remote calendar data before accepting it and cache valid data locally.
- Preserve the last valid bundled or cached dataset if remote data is unavailable or invalid.
- Add calendar-specific modules, bundled data, attribution, and the upstream MIT license notice.
- Add unit tests for Jalali date calculations, calendar grids, cached event records, and data validation/fallback.

### Changed
- Show Jalali dates only; do not request or display Gregorian or Hijri date labels in the widget.
- Initially place the compact clock/calendar beside the shortcut-card grid in a right-hand rail. The rail's final left-hand placement and central-panel layout are documented under version 1.5.1.
- Remove redundant standalone date rendering once the calendar widget provides the date display.
- Stop requesting lunar-calendar data that is not displayed.
- Upgrade the extension and package versions to 1.5.0.

### Data source and attribution
- The bundled 1405 calendar dataset is adapted from FarsiUI, which identifies the University of Tehran Calendar Center as its source.
- See `data/calendar/ATTRIBUTION.md` and `data/calendar/LICENSE-MIT.txt`.
- Future-year event markers are shown only when upstream data is published; future observances are not fabricated.

## [1.4.0] - 2026-12-12

### Added
- Synchronize each shortcut's automatic/custom icon type and discovered automatic favicon source URL through Chrome Sync.
- Load shortcut cards local-first: display cached IndexedDB icons immediately and retrieve missing automatic icons asynchronously without blocking New Tab rendering.
- Cache successfully downloaded icon images in the local IndexedDB of each Chrome profile/device.
- Prefer a synchronized automatic favicon source URL on another device when that device needs to retrieve the image.
- Store failed automatic-icon retrieval timestamps in `chrome.storage.local`.
- Enforce a minimum six-hour retry interval for failed automatic-icon requests to avoid repeating the same network request on every New Tab opening.
- Add regression tests for lazy retrieval, retry throttling, synchronized source preference, custom/default icon request suppression, and backup metadata preservation.

### Changed
- Do not fetch a missing icon merely because the user opens the edit dialog. The edit dialog uses the local cache and bundled default icon.
- Keep custom icon image bytes local to each device. Transfer custom images with JSON backup/restore.
- Preserve automatic/custom icon metadata through backup validation and restore.
- Update the icon-related UI hint and document the per-device cache behavior.
- Upgrade the extension and package versions to 1.4.0.

### Compatibility
- Existing 1.3.x shortcut records without icon metadata remain valid.
- When no local image is available, legacy records are treated as automatic icons where applicable.
- Backup format versions 1 and 2 remain supported.

## [1.3.1] - 2026-12-11

### Fixed
- Show the bundled default icon immediately when the add-link form opens. The initial preview no longer depends on a successful network request.
- Automatically add `https://` to a bare website address when it does not already start with `http://` or `https://`.
- Preserve an existing HTTP(S) prefix and avoid adding a duplicate scheme.
- Fix asynchronous favicon preview behavior in the add-link form.
- Keep the default icon when automatic preview retrieval fails.
- Ignore stale favicon preview results when the URL has changed or a newer request has started.
- Guard custom icon preview behavior against pending automatic-fetch failures.
- Add regression tests for URL normalization, scheme/port handling, default preview behavior, and stale asynchronous results.

### Changed
- Upgrade the extension and package versions to 1.3.1.

## [1.3.0] - 2026-12-11

### Added
- Replace the top-bar **Add link** action with a dedicated dashed **＋ Add new link** tile appended after the visible shortcut cards.
- Keep the add-link tile visible even when the current group or search filter has no matching shortcuts.
- Preselect the active group in the add-link form when a specific group filter is selected.
- Leave the group selector empty under **All groups** and require an explicit group choice before saving.

### Changed
- Update the add/edit form and usage instructions to reflect active-group preselection and explicit group selection under All groups.
- Add regression tests for the add-link tile and group-filter behavior.
- Upgrade the extension and package versions to 1.3.0.

## [1.2.1] - 2026-12-10

### Fixed
- Replace brittle exact-source-string assertions in regression tests with whitespace-tolerant checks.
- Keep the tests focused on the same behavior while allowing Prettier to change indentation and line wrapping.
- Fix five source-inspection tests that failed after formatting even though the production behavior was unchanged.

### Changed
- Keep this release focused on test reliability; no production feature behavior was intentionally changed.
- Upgrade the extension and package versions to 1.2.1.

## [1.2.0] - 2026-12-10

### Added
- Store downloaded favicon images as Blob records in IndexedDB.
- Acquire an icon when a shortcut is created, when its URL changes, or when an uncached shortcut is opened for editing.
- Reuse cached icon images in shortcut cards and edit previews.
- Preserve separate automatic, custom, and default icon types. Automatic retrieval does not overwrite a custom icon.
- Include automatic and custom cached icon images in version 2 JSON backups.
- Continue importing version 1 JSON backups for backward compatibility.
- Add regression tests for IndexedDB persistence, legacy custom-icon migration, one-time icon acquisition, local-only rendering, transactional rollback, and backup compatibility.

### Changed
- Remove remote favicon retrieval from ordinary New Tab rendering. Cached images are displayed locally instead of being downloaded repeatedly.
- Keep icon mutations transactional with shortcut metadata.
- Clean up icon records when the corresponding shortcut is deleted.
- Roll back local icon changes if the corresponding Chrome Sync write fails.
- Upgrade `manifest.json`, `package.json`, README, and CHANGELOG to version 1.2.0.

### Storage and compatibility
- Icon image blobs remain local to each Chrome profile and are not synchronized through Chrome Sync.
- Existing links without a cached image acquire an icon when opened for editing or when the relevant acquisition path is triggered.
- If remote retrieval fails, the bundled default icon is used.

### Validation
- GitHub Actions: **39 tests passed, 0 failed**.

## [1.0.3] - 2026-12-09

### Added
- Discover favicon URLs declared by the website's HTML, including standard `link rel="icon"` and Apple touch icon links.
- Resolve relative favicon paths against the final page URL.
- Respect an HTML `base` URL when resolving relative icon paths.

### Fixed
- Prefer the website-declared favicon over guessed `/favicon.ico` and external favicon services.
- Request Google's `alt=404` behavior where supported to reduce the chance of treating its generic missing-icon globe as a real website favicon.
- Preserve uploaded custom icons and the bundled QuickLinks default fallback.
- Add regression tests for HTML favicon discovery and URL resolution.

### Compatibility and limitation
- Some sites require authentication or block extension-origin requests. If the declared icon cannot be accessed, QuickLinks falls back to the next available source and ultimately the bundled default icon.
- A site-specific icon cannot be guaranteed when the website does not expose an accessible icon URL.

## [1.0.2] - 2026-12-09

### Added
- Add a layered favicon fallback chain for shortcut cards and the add/edit icon preview.

### Changed
- Preserve uploaded custom icons as the highest-priority icon source.
- Keep the fallback order consistent across shortcut cards and form previews.

### Fixed
- If an automatic icon fails, try the website's `/favicon.ico`, then Google's favicon service, and finally the bundled QuickLinks default icon.
- Handle invalid URLs and unavailable favicon providers without breaking the shortcut UI.
- Update the extension image Content Security Policy to allow the required favicon image sources.
- Add regression tests for fallback order, invalid URLs, and UI integration.

### Limitation
- A website-specific icon cannot be guaranteed if the site does not publish an accessible icon or blocks requests. QuickLinks then displays its bundled default icon.

## [1.0.1] - 2026-12-09

### Added
- Add an **All groups** filter button before the individual group filter buttons.
- Replace the group-selection dropdown in the toolbar with group filter buttons.
- Move **Manage groups** beside **Add link** in the top action bar.

### Improved
- Allow up to 12 seconds to establish the website-title request connection and up to 8 seconds to read the response body.
- Parse streamed HTML chunks and stop reading as soon as a usable title is found instead of waiting for the whole document head or response to finish.
- Keep manual title entry available when automatic retrieval fails.
- Add regression tests for early title extraction and the separate timeout phases.

### Changed
- Update README and CHANGELOG to describe the filter-button interface and automatic title retrieval.
- Upgrade the extension and package versions from 1.0.0 to 1.0.1.

## [1.0.0] - 2026-12-09

First stable release of QuickLinks.

### Added
- Create a Chrome Manifest V3 extension that replaces the default New Tab page with a Persian, right-to-left dashboard.
- Add, edit, and delete website shortcuts.
- Retrieve website favicons automatically and allow custom icon uploads.
- Retrieve website titles automatically from Open Graph, Twitter, or HTML document title metadata.
- Trigger title retrieval when the URL field loses focus and keep the result editable.
- Provide manual title entry when automatic title retrieval fails.
- Organize shortcuts into groups and filter the visible shortcuts.
- Search shortcuts and reorder them with drag and drop.
- Provide light and dark themes.
- Export and import dashboard data as JSON.
- Synchronize shortcut metadata, groups, and settings with Chrome Sync.
- Add a GitHub Actions workflow and automated unit tests.

### Reliability and data integrity
- Discard stale asynchronous icon-loading results when a newer search/filter render has started.
- Use generation-based Chrome Sync writes: write new chunks first, switch the active metadata pointer only after the new data is stored, then clean up obsolete records.
- Validate imported backups, including format version, size, groups, unique IDs, link fields, group references, HTTP(S) URL schemes, order values, and theme settings.
- Serialize link, group, theme, import, and drag/drop mutations through transactional state updates.
- Build updates from the latest committed state and publish them to the UI only after storage succeeds.
- Preserve the last committed in-memory state when a Sync write fails.
- Roll back local custom-icon changes when the corresponding Sync write fails.
- Preserve compatibility with legacy `quicklinksData` and `quicklinks_links_N` storage records.
- Add regression tests for interrupted storage writes, missing chunks, invalid backups, stale render results, failed saves, icon rollback, and concurrent updates.

### Permissions and privacy
- Declare HTTP/HTTPS host permissions so title retrieval does not require a separate per-site permission prompt.
- Fetch website HTML without cookies or credentials and extract titles locally in the extension.
- Do not send fetched page content to a third-party title service.
- Allow the external favicon image sources required by the fallback behavior through the extension's image Content Security Policy.

### Known limitations at initial release
- Custom icon images were stored locally and were not synchronized or included in the original JSON backup format.
- Automatic favicon retrieval depended on external favicon services and network availability.
- Automatic title retrieval could fail for blocked websites, inaccessible redirects, or pages whose title was generated only by JavaScript. Users could enter or edit titles manually.
- Chrome storage quotas and write-rate limits applied.
- Manual browser and cross-device Chrome Sync testing was still required.
