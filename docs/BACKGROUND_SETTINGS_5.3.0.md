# Background settings and preset library — v5.3.0

## Purpose

QuickLinks keeps dashboard theme and background configuration as separate concerns. The **ظاهر برنامه** category owns the Light/Dark/System theme and accent color. The dedicated **پس‌زمینه** category immediately follows it and owns every dashboard-background option.

## Current settings behavior

The settings refactor preserves the existing background data model and workflows: The **پس‌زمینه** category now exposes a lazy-loaded, keyboard-accessible preset gallery with four category filters.

- `default`: use the theme's default dashboard surface.
- `color`: use a validated solid color and the existing theme-aware color palette.
- `image`: use a user-selected local image stored in IndexedDB.
- `preset`: use one validated, extension-packaged SVG identified by `presetId`; the preset bytes are never copied to browser storage.
- `fit`: one of the existing seven allowlisted image-fit modes.
- `showOnLinksPanel`: independently control whether the dashboard background is painted behind the Links panel.

The settings controller remains the single owner of the draft, preview, Save, Cancel, and cleanup lifecycle. `BackgroundManager` remains the domain service for validation, local image persistence, and background application. The UI refactor must not create a parallel background manager or move persistence logic into the view layer.

## Preset-library target architecture

The built-in image library is being introduced as extension-packaged, version-controlled assets with a validated catalog at `assets/backgrounds/presets.json`. The initial catalog contains twelve original SVG vector artworks: three per category (Nature, Abstract, Architecture, Minimal). Each entry has a stable unique ID, Persian display title, category, packaged source and thumbnail paths, safe display defaults, and a license identifier. The lightweight SVG is reused as its thumbnail; separate raster thumbnails would add unnecessary duplicate bytes for these small vector files.

Initial categories:

- Nature
- Abstract
- Architecture
- Minimal

The initial artwork is authored specifically for QuickLinks as 1920×1080 SVG vector illustrations. This avoids third-party image licensing ambiguity, remote requests, and large binary payloads while providing a consistent visual language across the four categories. Asset provenance and licensing are recorded in `assets/backgrounds/ATTRIBUTION.md`.

Preset artwork bytes remain in the extension package; selecting a preset persists only its stable preset ID and presentation settings. It must not copy packaged images into IndexedDB or Chrome Storage. User-uploaded image bytes remain a separate local IndexedDB asset and are retained when the active mode changes to a preset, color, or default. A backup includes the custom image when its local bytes are available, even if a preset is currently active; restoring it must not replace the selected preset.

## Runtime resolution and fallback

`BackgroundManager` is the single owner of catalog loading, schema/path validation, preset lookup, background application, and custom-image persistence. It loads the catalog from the extension package through `chrome.runtime.getURL()`, caches the validated catalog, and resolves artwork URLs only through the extension runtime. Unknown or unavailable preset IDs safely fall back to the default background. Applying a newer background selection supersedes any older asynchronous application so stale lookups cannot overwrite the latest preview.

## Security and compatibility constraints

- Do not add a network/CDN dependency or a new extension permission.
- Resolve packaged assets with `chrome.runtime.getURL()` and validate catalog IDs and paths against the bundled catalog.
- Reject malformed, duplicate, unknown, or unavailable preset references and fall back safely to the default background.
- Preserve the existing user-image validation and size limits.
- Keep backup/restore backward-compatible; validate imported preset IDs before applying them.
- Keep image loading lazy where possible: thumbnails in the gallery first, full-size image only after selection.
- Include clear attribution and license evidence for every bundled image. Do not bundle assets with unclear redistribution rights.

## Quality gates

The completed feature must cover catalog schema and duplicate IDs, safe path validation, unknown/missing preset fallback, selection and preview, theme independence, fit and focal position, Links-panel visibility, Save/Cancel cleanup, custom-image preservation, backup/restore, and browser-level settings navigation. Manual verification must include keyboard operation, focus visibility, Light and Dark themes, narrow viewports, and text/widget contrast over representative images.

Automated checks do not replace manual visual review. Do not claim accessibility or readability success based solely on static CSS assertions. Automated quality gates also enforce safe SVG markup, approved license metadata, per-asset and total-library size budgets, no permission creep, keyboard selection, mobile layout, theme persistence, and Links-panel rendering.

## Staged delivery

The work is split into sequential engineering stages. Stage branch names identify work packages; they are not independent release versions. The source version remains unchanged until the final release-preparation stage, when manifest/package metadata and release records are updated together for v5.3.0.
