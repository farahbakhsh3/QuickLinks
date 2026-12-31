# Documentation index

> **Current source baseline:** QuickLinks 5.4.0  
> **Latest published release:** [v5.1.0](https://github.com/farahbakhsh3/QuickLinks/releases/tag/v5.1.0)  
> **Publication status:** v5.4.0 is a release candidate for intended tag `v5.4.0`; its tag and GitHub Release are pending. v5.1.0 remains the latest verified stable release.

This is the documentation entry point. Current operating guidance is separated from version-specific implementation notes, published release records, release candidates, and dated audits.

## Start here

| Need | Canonical document |
| --- | --- |
| Runtime design, ownership, and script dependencies | [Architecture](ARCHITECTURE.md) |
| User-visible behavior and limitations | [Feature guide](FEATURES.md) |
| Persistence, synchronization, backup, and recovery | [Data, storage, and recovery](DATA_STORAGE_AND_RECOVERY.md) |
| Permissions, external requests, and privacy | [Security and privacy](SECURITY_AND_PRIVACY.md) |
| Test commands, CI, and evidence boundaries | [Testing and verification](TESTING.md) |
| Versioning, tagging, and publication | [Release process](RELEASING.md) |
| Current source/CI audit | [Documentation alignment audit — 2026-12-31](DOCUMENTATION_ALIGNMENT_AUDIT_2026-12-31.md) |
| Staged v5 architecture migration | [V5 refactoring execution log](V5_REFACTORING_EXECUTION.md) |
| Stable extension identity | [Extension identity](EXTENSION_ID.md) |

## Feature and implementation references

| Document | Scope |
| --- | --- |
| [Visual design system — v5.2.0](VISUAL_DESIGN_SYSTEM_5.2.0.md) | Shared tokens, component surfaces, focus, motion, and shortcut-card visual rules |
| [Shortcut card design — v5.2.1](SHORTCUT_CARD_DESIGN_5.2.1.md) | Compact card layout, icon frames, group labels, interaction and responsive rules |
| [Background settings and preset library — v5.3.0](BACKGROUND_SETTINGS_5.3.0.md) | Dedicated settings category, gallery behavior, storage, backup, and quality gates |
| [Expanded background library — v5.4.0](BACKGROUND_LIBRARY_5.4.0.md) | All 74 bundled JPG/SVG assets, catalog registration, validation, size budget, and provenance |
| [Background color presets — v4.3.1](BACKGROUND_COLOR_PRESETS_4.3.1.md) | Theme-specific solid palettes |
| [Background image fit — v4.3.2](BACKGROUND_IMAGE_FIT_4.3.2.md) | Seven image-fit modes and persistence |
| [Links-panel background visibility — v4.3.3](BACKGROUND_LINK_PANEL_4.3.3.md) | Optional background painting behind Links |
| [Dashboard layout — v4.2.1](DASHBOARD_LAYOUT_4.2.1.md) | Layout and responsive behavior |
| [Google Search widget — v4.2.0](GOOGLE_SEARCH_WIDGET_4.2.0.md) | Search submission, settings, navigation |
| [Google Search heading — v4.2.2](GOOGLE_SEARCH_HEADING_4.2.2.md) | Persian heading and brand-mark placement |
| [Shortcut context menu — v4.1.0](LINK_CONTEXT_MENU_4.1.0.md) | Context-menu behavior, keyboard model, lifecycle |
| [Weather city-search lifecycle](WEATHER_CITY_SEARCH_LIFECYCLE.md) | Search failure analysis and regression prevention |
| [Status footer — v5.1.0](STATUS_FOOTER_5.1.0.md) | Placement, theme surface, responsive behavior, and Sync semantics |

## Audits and release history

| Record | Interpretation |
| --- | --- |
| [v5.4.0 release candidate notes](RELEASE_NOTES_5.4.0.md) | Current candidate scope, version alignment, CI requirements, and intended tag `v5.4.0`; publication pending |
| [v5.3.10 release candidate notes](RELEASE_NOTES_5.3.10.md) | Superseded candidate history; not a published release |
| [v5.3.8 release candidate notes](RELEASE_NOTES_5.3.8.md) | Superseded candidate history; not a published release |
| [v5.3.0 release candidate notes](RELEASE_NOTES_5.3.0.md) | Superseded candidate history; not a published release |
| [v5.1.0 release notes](RELEASE_NOTES_5.1.0.md) | Latest verified published release |
| [v4.2.2 release notes](RELEASE_NOTES_4.2.2.md) | Previous published release record |
| [v4.0.0 release notes](RELEASE_NOTES_4.0.0.md) | Immutable earlier published release record |
| [v4.0.0 release readiness](RELEASE_READINESS_4.0.0.md) | Historical post-publication risk record |
| [v3.9.0 release notes](RELEASE_NOTES_3.9.0.md) | Immutable earlier release record |
| [Production hardening audit](PRODUCTION_HARDENING_AUDIT.md) | Dated risk register; findings are not automatically confirmed defects |
| [Documentation engineering audit](DOCUMENTATION_ENGINEERING_AUDIT_2026-12-18.md) | Historical audit of an earlier documentation baseline |
| [Archive](archive/README.md) | Superseded designs, audits, and historical workstream records |

## Documentation governance

1. Every current subject has one canonical home; other documents link to it.
2. Claims must be traceable to source paths, tests, or identified manual observations.
3. Distinguish implemented, automatically tested, manually verified, planned, and unverified.
4. Keep current source version separate from latest published release.
5. Keep historical release notes immutable. Later improvements belong in current guides and the changelog for the version in which they ship.
6. Keep dated audits as historical evidence; append dated follow-ups rather than silently rewriting their original findings.
7. Update this index when documents are added, renamed, archived, or removed.

Version fields in `manifest.json`, `package.json`, and `package-lock.json` top-level and root package metadata must agree. A source version is not a published release until the matching commit is tagged and the GitHub Release is verified.
