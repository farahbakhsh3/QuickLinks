# Architecture

> **Source baseline:** QuickLinks 5.0.8  
> **Latest published release:** v4.2.2  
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

Scripts are classic scripts that expose shared global constructors/services. Their order in `newtab.html` is a runtime dependency:

1. Widget settings registry and Google Search widget.
2. Background and settings managers.
3. Storage and data transaction services.
4. Icon, link, group, drag, backup, and site-title services.
5. Calendar modules.
6. Weather modules.
7. Application state, DOM helpers, feedback controller, and Application lifecycle.
8. LinksView.
9. Link-form, groups, context-menu, settings, backup, and widget-lifecycle controllers.
10. DashboardController.
11. `newtab.js` bootstrap.

The exact sequence of script tags in `newtab.html` is authoritative. Architecture tests guard key ordering/wiring. Do not reorder scripts, convert them to ES modules, or add a build pipeline without an explicit design and regression plan.

## 4. Module ownership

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
| Settings draft, preview, save/cancel, widgets/theme/background | `js/app/controllers/settings-controller.js` |
| Backup UI and restore orchestration | `js/app/controllers/backup-controller.js` |
| Google Search/Calendar/Weather startup order | `js/app/controllers/widget-lifecycle-controller.js` |
| Persistent data and sync mechanics | `js/storage.js` |
| Mutation coordination | `js/data-transaction.js` |
| Backup schema and transformations | `js/backup-manager.js` |
| Background image validation and IndexedDB | `js/background-manager.js` |
| Widget setting normalization/lifecycle registry | `js/widget-settings-registry.js` |

Calendar and weather domain logic remains under `js/calendar/` and `js/weather/`; Google Search query construction remains in `js/google-search-widget.js`.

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
