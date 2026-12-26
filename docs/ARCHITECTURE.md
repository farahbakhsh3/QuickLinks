# Architecture

> **Documentation baseline:** QuickLinks 5.0.7 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2).

## 1. Scope and runtime model

QuickLinks is a client-side Chrome Manifest V3 extension. Chrome replaces the New Tab page with `newtab.html`. The application is implemented with classic scripts, plain JavaScript, CSS, HTML, Chrome Storage, and IndexedDB. There is no bundler or runtime framework.

This document describes the current source layout. It is not a proposal for a future architecture.

## 2. Runtime composition

`manifest.json` declares:
- `chrome_url_overrides.newtab` → `newtab.html`;
- the `storage` permission;
- broad HTTP and HTTPS host permissions for user-entered website metadata retrieval;
- extension icons, CSP, and the public key used to stabilize the extension ID.

`newtab.html` owns the dashboard and dialog markup. It loads classic scripts in dependency order, including the application controllers, then loads `newtab.js` last. The nine-line `newtab.js` bootstrap creates `DashboardController` and `Application`; DashboardController composes the shared state and feature controllers, owns rendering and startup coordination, and supplies teardown to the Application lifecycle. The entry point itself contains no feature state or workflow.

### Script load order

The order in `newtab.html` is part of the runtime contract because these are classic scripts that expose shared global objects:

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
13. Calendar modules: `jalali-date.js`, `clock-manager.js`, `calendar-data-manager.js`, `calendar-widget.js`
14. Weather modules: `weather-api.js`, `weather-cache.js`, `weather-widget.js`
15. `js/app/application-state.js`
16. `js/app/dom.js`
17. `js/app/feedback-controller.js`
18. `js/app/application.js`
19. `js/app/views/links-view.js`
20. `js/app/controllers/link-form-controller.js`
21. `js/app/controllers/groups-controller.js`
22. `js/app/controllers/context-menu-controller.js`
23. `js/app/controllers/settings-controller.js`
24. `js/app/controllers/backup-controller.js`
25. `js/app/controllers/widget-lifecycle-controller.js`
26. `js/app/controllers/dashboard-controller.js`
27. `newtab.js`

Do not reorder or convert these scripts without updating their dependency contract and browser tests.

## 3. Component and code map

| Component / concern | Main implementation | Related tests |
| --- | --- | --- |
| Dashboard composition, rendering, application initialization and teardown | `js/app/controllers/dashboard-controller.js`, `js/app/application.js` | `tests/core.test.js`, `tests/architecture.test.js`, browser tests |
| Shared application state | `js/app/application-state.js` | `tests/core.test.js`, `tests/architecture.test.js` |
| DOM lookup and HTML escaping | `js/app/dom.js` | `tests/core.test.js`, `tests/architecture.test.js` |
| Toast, undo feedback, and inline status lifecycle | `js/app/feedback-controller.js` | `tests/core.test.js`, `tests/settings.test.js`, browser tests |
| DOM-ready application startup and error boundary | `js/app/application.js` | `tests/core.test.js`, `tests/architecture.test.js` |
| Shortcut card rendering, empty/add states, icon hydration, and stale-render protection | `js/app/views/links-view.js` | `tests/core.test.js`, `tests/browser/user-flows.test.js`, performance tests |
| Link form lifecycle, validation, metadata acquisition, icon drafts, save/delete/undo | `js/app/controllers/link-form-controller.js` | `tests/core.test.js`, `tests/browser/user-flows.test.js` |
| Group filter rendering, editor lifecycle, group CRUD and delete/undo | `js/app/controllers/groups-controller.js` | `tests/core.test.js`, `tests/browser/user-flows.test.js` |
| Shortcut context menu actions, positioning, clipboard, keyboard and focus lifecycle | `js/app/controllers/context-menu-controller.js` | `tests/architecture.test.js`, `tests/browser/user-flows.test.js` |
| Settings draft, preview/cancel/save, widget settings, theme and background lifecycle | `js/app/controllers/settings-controller.js` | `tests/settings.test.js`, `tests/background.test.js`, `tests/calendar.test.js`, `tests/browser/user-flows.test.js` |
| Backup export/import/restore UI and transaction coordination | `js/app/controllers/backup-controller.js` | `tests/core.test.js`, `tests/architecture.test.js`, browser tests |
| Google Search, Calendar and Weather initialization lifecycle | `js/app/controllers/widget-lifecycle-controller.js` | `tests/core.test.js`, `tests/calendar.test.js`, `tests/weather.test.js`, browser tests |
| Google Search form and safe query navigation | `js/google-search-widget.js`, `newtab.html`, `newtab.css` | `tests/google-search.test.js`, architecture tests |
| Link and group operations | `js/link-manager.js`, `js/group-manager.js`, coordinated by `DashboardController` | `tests/core.test.js`, `tests/browser/user-flows.test.js` |
| Drag and drop | `js/drag-manager.js` and dashboard handlers | `tests/browser/user-flows.test.js` |
| Settings normalization and widget lifecycle | `js/settings-manager.js`, `js/widget-settings-registry.js` |
| Custom dashboard background and local image persistence | `js/background-manager.js`, `js/app/controllers/settings-controller.js` | `tests/settings.test.js`, `tests/browser/user-flows.test.js` |
| Chrome Sync and IndexedDB | `js/storage.js` | `tests/core.test.js`, `tests/reliability.test.js` |
| Shared update coordination | `js/data-transaction.js` | `tests/core.test.js`, `tests/reliability.test.js` |
| JSON backup export, validation, restore | `js/backup-manager.js`, with storage/icon/background services | `tests/core.test.js`, `tests/release-audit.test.js` |
| Title metadata retrieval | `js/site-title.js` | `tests/core.test.js`, `tests/reliability.test.js` |
| Favicon resolution and local icon records | `js/icon-manager.js`, `js/storage.js` | `tests/core.test.js`, `tests/browser/user-flows.test.js` |
| Jalali date conversion and clock | `js/calendar/jalali-date.js`, `js/calendar/clock-manager.js` | `tests/calendar.test.js` |
| Calendar dataset and rendering | `js/calendar/calendar-data-manager.js`, `js/calendar/calendar-widget.js`, `data/calendar/` | `tests/calendar.test.js`, browser tests |
| Weather API, cache, and widget | `js/weather/weather-api.js`, `js/weather/weather-cache.js`, `js/weather/weather-widget.js` | `tests/weather.test.js`, browser tests |
| Widget settings integration | `js/widget-settings-registry.js`, widget modules, settings markup | `tests/settings.test.js`, browser tests |

Tests are evidence for the cases they execute; the presence of a test file does not imply every edge case or every browser/device has been verified. See [Testing](TESTING.md).

### Shortcut context-menu lifecycle

The shortcut context menu is a single static menu element in `newtab.html`; it is not duplicated for every card. `ContextMenuController` delegates the `contextmenu` and keyboard events from `#linksArea`, resolves the shortcut by its stable ID, and positions the menu using viewport coordinates. The selected action reuses existing application workflows for editing and deletion. Navigation uses `location.assign` for the current tab and a user-initiated `window.open` call for a new tab; the opened window's `opener` reference is immediately severed to prevent reverse-tabnabbing. No additional manifest permission is required. Clipboard access prefers the Clipboard API and has a local document-command fallback.

Menu visibility and focus are managed centrally. The menu is closed on outside pointer interaction, Escape, and window blur. It does not intercept the add-link tile or unrelated controls. See [Shortcut context menu design and implementation](LINK_CONTEXT_MENU_4.1.0.md) for behavior and test boundaries.

## 4. Data flow and ownership

- `ApplicationState` in `js/app/application-state.js` encapsulates shared dashboard data, active group, search term, and the transaction coordinator behind validated accessors. `DashboardController` creates the state and injects it into feature controllers; feature-local drafts remain private to their owning controllers.
- `FeedbackController` owns toast creation/dismissal, undo feedback, inline status updates, and toast-timer teardown. DashboardController injects its feedback functions into feature controllers.
- `LinksView` owns shortcut-card DOM construction, empty and add-link states, icon hydration, and stale-render protection. It receives data and action callbacks instead of directly owning application state or persistence.
- `LinkFormController` owns link-form state and lifecycle: title/favicon request sequencing, metadata loading, validation, icon draft state, create/edit/delete/undo operations, and form event bindings. It uses injected LinkManager, IconManager, StorageService, state, transaction, rendering, and feedback dependencies.
- `GroupsController` owns group filter rendering, group-menu interactions, group editor state, group CRUD, group deletion/undo, and group event lifecycle. It delegates persistence and domain rules to GroupManager and the shared transaction coordinator.
- `ContextMenuController` owns shortcut context-menu positioning, action dispatch, clipboard fallback, keyboard navigation, focus restoration, and listener lifecycle. It delegates edit/delete operations to LinkFormController and navigation to injected browser globals.
- `SettingsController` owns the settings draft, appearance/theme preview, accent selection, widget enablement/configuration, save/cancel, dialog locking, background-image resources, and settings event wiring. It uses SettingsManager, BackgroundManager, and WidgetSettingsRegistry; Calendar and Weather receive the active draft through a read-only getter.
- `BackupController` owns backup export, file parsing, restore confirmation, icon/background restore coordination, and post-restore application updates. BackupManager remains the owner of backup format validation and data transformation.
- `WidgetLifecycleController` coordinates Google Search, Calendar, and Weather startup. Google Search is initialized before storage loading to preserve its previous startup timing; Calendar and Weather are initialized after settings are loaded and receive the live SettingsController draft getter.
- `QuickLinksDOM` centralizes element-ID lookup and HTML escaping.
- `DashboardController` is the composition root for application state, domain services, feature controllers, rendering, and event coordination. It uses classic-script lexical bindings for services such as StorageService and DataTransaction, and tears down owned listeners, timers, previews, and widgets.
- `Application` owns DOM-ready startup, idempotent initialization, the startup error boundary, and delegates shutdown through its injected destroy callback.
- `newtab.js` only instantiates DashboardController and Application, wires initialize/error/destroy callbacks, and calls `application.start()`.
- `StorageService` in `js/storage.js` owns persistence mechanics. Feature modules should not invent independent storage formats.
- `DataTransaction` provides the shared update coordination used by application mutations.
- `BackgroundManager` owns the immutable light/dark solid-color preset catalogs, the allowlisted image-fit modes, and validation/storage of local background image blobs in its own IndexedDB database; it applies the selected fit through CSS custom properties and exposes the `showOnLinksPanel` preference as a root data attribute; the Links panel uses that attribute to paint the selected color or image directly on its own surface. `SettingsManager` performs common settings normalization. `WidgetSettingsRegistry` delegates widget-specific defaults, normalization, rendering, binding, apply, and restore behavior.
- `BackupManager` validates backup input and coordinates export/restore with persisted data and icon handling.
- Weather and calendar modules own their respective API/data normalization and widget behavior.

`newtab.js` is a nine-line bootstrap compared with 1,028 lines at the v5.0.0 baseline. DashboardController is the runtime composition root; feature state and workflows live in dedicated controllers and views. Stages 5.0.2–5.0.7 have extracted shared state, DOM primitives, feedback, startup, links, groups, context-menu behavior, settings, backup, widget lifecycle, and dashboard composition. Remaining work is final validation of architecture, packaging, security boundaries, accessibility, and performance.

## 5. Widget settings lifecycle

The registry in `js/widget-settings-registry.js` is a small internal lifecycle registry, not a general plugin framework.

The Global Settings dialog maintains one shared draft:
1. Load and normalize committed settings.
2. Populate controls and bind changes to the draft.
3. Apply preview behavior without persisting the draft.
4. Save the normalized settings through the common transaction/storage path.
5. On Cancel, restore the committed snapshot.

Widget modules do not own an independent settings persistence path. Canonical settings paths and widget-specific fields are documented in [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md).

## 6. Extension boundaries

QuickLinks runs as an extension page with Chrome APIs and broad host access. It does not use a remote backend. External network integrations are limited to website metadata/icon retrieval, weather/geocoding, and calendar data refresh. See [Security and privacy](SECURITY_AND_PRIVACY.md) for the exact trust and permission implications.

## 7. Architectural constraints

- Classic-script globals and explicit HTML script order are runtime dependencies.
- `newtab.js` is a minimal bootstrap; `DashboardController` in `js/app/controllers/dashboard-controller.js` owns composition and runtime coordination.
- Chrome Sync is not a distributed transaction coordinator.
- Icon image blobs are local IndexedDB data; metadata synchronization does not synchronize the image bytes.
- No build pipeline or runtime package installation is required.

These are current constraints. A change to any of them requires an architecture and testing documentation update.
