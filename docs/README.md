# Documentation index

> **Documentation baseline:** QuickLinks 4.3.3 feature branch; latest published release: [v4.2.2](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v4.2.2) (2026-12-24).

This directory separates **current implementation guidance** from **historical evidence**. Start here; do not treat an old version-specific review as a description of today's code.

## Current reference documents

| Document | Authoritative subject |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Runtime design, module ownership, script order, code-to-component map |
| [Feature guide](FEATURES.md) | Current user-facing behavior and product limitations |
| [Background color presets — v4.3.1](BACKGROUND_COLOR_PRESETS_4.3.1.md) | Light/dark solid-color palettes, selection behavior, and verification |
| [Background image fit — v4.3.2](BACKGROUND_IMAGE_FIT_4.3.2.md) | Seven image-fit modes, live preview, persistence, and verification |
| [Links-panel background visibility — v4.3.3](BACKGROUND_LINK_PANEL_4.3.3.md) | Optional transparent Links-panel surface, all background modes, settings persistence, and tests |
| [Google Search widget — v4.2.0](GOOGLE_SEARCH_WIDGET_4.2.0.md) | Independent Google Search form, settings, navigation, and tests |
| [Dashboard layout — v4.2.1](DASHBOARD_LAYOUT_4.2.1.md) | Two-column dashboard, equal-width main panels, Google field branding, and responsive behavior |
| [Google Search heading — v4.2.2](GOOGLE_SEARCH_HEADING_4.2.2.md) | Persian widget title and Google mark placement beside the heading |
| [v4.2.2 release notes](RELEASE_NOTES_4.2.2.md) | Published release scope, merge/CI evidence, and known limitations |
| [Shortcut context menu design and implementation](LINK_CONTEXT_MENU_4.1.0.md) | 4.1.0 context-menu behavior, event handling, accessibility, and verification |
| [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md) | Persisted data, Chrome Sync, IndexedDB, backup format, restore behavior |
| [Security and privacy](SECURITY_AND_PRIVACY.md) | Permissions, network requests, trust boundaries, data exposure |
| [Testing and verification](TESTING.md) | Test suites, commands, CI, and manual verification boundaries |
| [Weather city-search lifecycle postmortem](WEATHER_CITY_SEARCH_LIFECYCLE.md) | Root cause, asynchronous lifecycle ownership, corrective change, regression evidence, and prevention checklist |
| [Release process](RELEASING.md) | Versioning, tags, release checklist, release artifacts |
| [v4.0.0 release notes](RELEASE_NOTES_4.0.0.md) | Published release scope and known limitations |
| [v4.0.0 release readiness](RELEASE_READINESS_4.0.0.md) | Post-publication engineering risks and follow-up evidence |
| [Extension identity](EXTENSION_ID.md) | Stable extension ID and migration procedure |
| [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md) | Dated risk register; findings requiring validation are not confirmed defects |
| [Documentation engineering audit](DOCUMENTATION_ENGINEERING_AUDIT_2026-12-18.md) | Source-to-documentation accuracy, design traceability, and prioritized corrections |

## Historical records

`RELEASE_NOTES_3.9.0.md`, dated audit reports, and files under `archive/` describe earlier snapshots. Keep those records intact; do not reinterpret them as v4.0.0 behavior.

The files under [archive/](archive/README.md) preserve earlier version-specific architecture reviews, audits, and workstream reports. They are retained for traceability, not as current operational instructions.

Release history is recorded in the root [CHANGELOG](../CHANGELOG.md) and [GitHub Releases](https://github.com/farahbakhsh3/QuickLinks/releases). The detailed [release history](archive/RELEASE_HISTORY.md) is a historical companion, not a second source of current implementation truth.

## Documentation ownership rules

1. Every current behavior has one canonical home in the table above.
2. Other documents link to that home instead of repeating its full contents.
3. Code paths and tests are named where they provide evidence.
4. Claims are labeled as implemented, tested, manual-only, planned, or unverified.
5. Version-specific audit findings retain their date and baseline.
6. A code change that changes behavior must update the corresponding current guide in the same pull request.
