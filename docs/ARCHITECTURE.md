# Architecture

> **Source baseline:** QuickLinks 5.3.10 (release candidate; publication pending)  
> **Latest published release:** v5.1.0  
> **Runtime:** Chrome Manifest V3, plain JavaScript, classic scripts, no build step.

## 1. System overview

Chrome replaces the New Tab page with `newtab.html`. The page contains dashboard markup, dialogs, and the static context-menu element. `newtab.css` owns presentation. Ordered classic scripts provide domain services and application modules; `newtab.js` is the final bootstrap.

The architecture has three layers:
1. **Domain/infrastructure:** storage, transactions, links, groups, settings, backup, icons, backgrounds, calendar, weather, Google Search.
2. **Application composition:** shared state, DOM/feedback primitives, controllers, and LinksView.
3. **Browser presentation:** HTML, CSS, native dialogs, and Chrome APIs.

There is no remote application backend, framework, bundler, or runtime npm dependency.

## 2. Composition and lifecycle

`newtab.js` creates `DashboardController` and `Application`, wires initialization/error/shutdown callbacks, then calls `application.start()`. It contains no feature workflow.

- **Application** owns DOM-ready startup, idempotent initialization, the startup error boundary, and delegated shutdown.
- **DashboardController** is the composition root. It constructs shared state, injects domain services, coordinates rendering/events, and owns top-level initialization and teardown.
- **ApplicationState** encapsulates dashboard data, active group, normalized search term, and transaction coordination behind validated accessors.
- **LinksView** renders shortcut cards, empty/add states, and asynchronously hydrates icons with stale-render protection.
- **Feature controllers** own their local state/drafts, event handlers, and teardown.

## 3. Script loading contract

Scripts are classic scripts that expose shared global constructors/services. Their exact order in `newtab.html` is a runtime dependency:

1. `js/widget-settings-registry.js`
2. `js/google-search-widget.js`
3. `js/background-manager.js`
4. `js/settings-manager.js`
5. `js/storage.js`
6. `js/data-transaction.js`
7. `js/icon-manager.js`
8. `js/link-manager.js`
9. `js/group-manager.js`
10. `js/drag-manager.js`
11. `js/backup-manager.js`
12. `js/site-title.js`
13. `js/calendar/jalali-date.js`
14. `js/calendar/clock-manager.js`
15. `js/calendar/calendar-data-manager.js`
16. `js/calendar/calendar-widget.js`
17. `js/weather/weather-api.js`
18. `js/weather/weather-cache.js`
19. `js/weather/weather-widget.js`
20. `js/app/application-state.js`
21. `js/app/dom.js`
22. `js/app/feedback-controller.js`
23. `js/app/application.js`
24. `js/app/views/links-view.js`
25. `js/app/controllers/link-form-controller.js`
26. `js/app/controllers/groups-controller.js`
27. `js/app/controllers/context-menu-controller.js`
28. `js/app/controllers/settings-controller.js`
29. `js/app/controllers/backup-controller.js`
30. `js/app/controllers/widget-lifecycle-controller.js`
31. `js/app/controllers/dashboard-controller.js`
32. `newtab.js`

The sequence above was verified against `newtab.html` at the v5.3.0 candidate baseline (main commit `43e16d868f41e7634222968eb1196c1c2f5a9356`). Architecture tests guard key script-order and wiring contracts. Do not reorder scripts, convert them to ES modules, or add a build pipeline without an explicit design and regression plan.

## 4. Presentation system

newtab.css remains the single presentation layer. The 5.2.0 source line introduces shared CSS custom properties for spacing, radii, elevation, motion, focus treatment, and shortcut-card sizing. Components should consume these tokens instead of inventing one-off values. Keep visual behavior in CSS rather than adding inline styles or JavaScript-driven presentation. Honor reduced-motion preferences and preserve keyboard-visible focus.

## 5. Module ownership

| Responsibility | Owner |
| --- | --- |
| Runtime composition, dashboard rendering | `js/app/controllers/dashboard-controller.js` |
| DOM-ready startup and error boundary | `js/app/application.js` |
| Shared dashboard state | `js/app/application-state.js` |
| DOM lookup and HTML escaping | `js/app/dom.js` |
| Toast, undo, inline feedback, timer teardown | `js/app/feedback-controller.js` |
| Shortcut rendering and icon hydration | `js/app/views/links-view.js` |
| Link form, metadata loading, icon draft, CRUD/undo | `js/app/controllers/link-form-controller.js` |
| Group filters, editor, CRUD/undo | `js/app/controllers/groups-controller.js` |
| Shortcut context menu, keyboard/focus, clipboard | `js/app/controllers/context-menu-controller.js` |
| Settings draft, preview, save/cancel, widgets, theme, dedicated background navigation, and preset gallery interaction | `js/app/controllers/settings-controller.js` |
| Backup UI and restore orchestration | `js/app/controllers/backup-controller.js` |
| Google Search/Calendar/Weather startup order | `js/app/controllers/widget-lifecycle-controller.js` |
| Persistent data and sync mechanics | `js/storage.js` |
| Mutation coordination | `js/data-transaction.js` |
| Backup schema and transformations | `js/backup-manager.js` |
| Background validation, local custom-image IndexedDB storage, cached preset catalog validation/resolution, and background application | `js/background-manager.js` |
| Widget setting normalization/lifecycle registry | `js/widget-settings-registry.js` |

Calendar and weather domain logic remains under `js/calendar/` and `js/weather/`; Google Search query construction remains in `js/google-search-widget.js`.

## Status footer

The status footer is a child of the Links panel and follows the shortcut grid in normal document flow. It is not fixed or sticky. Its link count is updated by the dashboard render path, and its displayed version is read from the Chrome extension manifest at startup. The footer uses the theme's opaque `--surface2` token, so custom dashboard colors and images painted behind the Links panel do not reduce its text contrast. Responsive flex wrapping keeps the three status items usable on narrow screens.

## 5. Startup sequence

1. Initialize Google Search before storage loading to preserve established startup timing.
2. Load dashboard data through StorageService.
3. Normalize settings and create the shared DataTransaction coordinator.
4. Initialize SettingsController and dashboard widgets. Calendar and Weather receive getters for the live settings draft.
5. Initialize backup, groups, context-menu, and link-form controllers.
6. Bind dashboard-level search/dialog events.
7. Apply committed theme/widget settings and render groups and links.
8. On shutdown, invalidate pending renders and tear down controller listeners, widget timers, feedback timers, and transient preview resources.

Controllers should make initialization idempotent and remove only resources they own.

## 6. Important workflows

- **Link metadata:** validate HTTP(S), fetch title/icon asynchronously, sequence-guard requests, preserve user-edited titles/custom icon drafts, and disable Save while metadata is pending.
- **Context menu:** reuse one static menu; support pointer/keyboard invocation, viewport positioning, current/new-tab navigation, edit, copy, delete, Escape/outside close, and focus restoration. New-tab navigation severs opener.
- **Settings:** maintain one draft; preview is transient; Save normalizes and persists through the shared transaction path; Cancel restores committed settings.
- **Backup:** BackupController coordinates file selection/confirmation and UI updates; BackupManager owns schema validation/transformation. Restore replaces rather than merges data.

## 7. Persistence and trust boundaries

StorageService owns Chrome Storage and IndexedDB mechanics. DataTransaction coordinates application mutations but does not make Chrome Sync a distributed transaction. Custom icon and background image bytes remain local to the profile unless exported in a backup.

The extension has broad HTTP/HTTPS host permissions for metadata retrieval. See [Security and privacy](SECURITY_AND_PRIVACY.md) and [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md).

## 8. Architectural constraints

- Classic-script globals and script order are deliberate compatibility constraints.
- No build pipeline or runtime package installation is required.
- Chrome Sync is asynchronous and does not provide application-level compare-and-swap across devices.
- Controllers coordinate UI workflows; domain services retain validation and persistence transformations.
- Automated tests cover defined contracts, not every Chrome version, device, assistive technology, or network environment.

See [Testing](TESTING.md) for verification boundaries and [V5 refactoring execution log](V5_REFACTORING_EXECUTION.md) for the staged extraction history.
