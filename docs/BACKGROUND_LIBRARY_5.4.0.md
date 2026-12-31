# Expanded background library — v5.4.0

## Scope

QuickLinks v5.4.0 expands the built-in background gallery to include every packaged artwork in the four existing categories. The gallery contains **74 selectable assets**:

| Category | JPG | SVG | Total |
|---|---:|---:|---:|
| Nature | 19 | 3 | 22 |
| Abstract | 17 | 3 | 20 |
| Architecture | 10 | 3 | 13 |
| Minimal | 16 | 3 | 19 |
| **Total** | **62** | **12** | **74** |

All files remain in `assets/backgrounds/{category}/`. The catalog at `assets/backgrounds/presets.json` includes one unique preset record per packaged image. Existing SVG artwork and preset IDs are retained. All 62 JPG entries use sequential Persian display titles by category (for example, «طبیعت ۰۱», «انتزاعی ۰۱», «معماری ۰۱», and «مینیمال ۰۱»). The original JPG filenames and stable preset IDs are unchanged; the twelve SVG entries keep their descriptive titles.

## Catalog and runtime behavior

- Every preset has a stable category-prefixed ID, display title, category, local source path, local thumbnail path, fit mode, focal position, and license/provenance marker.
- JPG filenames are preserved as supplied, including spaces, parentheses, apostrophes, underscores, and periods.
- `BackgroundManager` accepts only safe paths under one of the four category directories and only SVG/JPG extensions. Remote URLs, path traversal, unsupported file extensions, duplicate IDs, and mismatched license markers are rejected.
- The gallery uses the packaged image as its thumbnail. Selecting an item resolves it through `chrome.runtime.getURL()`; it does not copy bundled artwork into IndexedDB or request it from a CDN.
- Existing category filters, keyboard selection, image-fit settings, preview, Save/Cancel, and selected-preset persistence continue to apply.

## Package-size and quality constraints

The 74 assets occupy approximately 27.5 MiB in the branch snapshot. Automated catalog tests enforce complete coverage, unique IDs, safe local paths, valid JPEG start markers, a 2 MiB per-raster-file ceiling, the existing SVG safety checks and 32 KiB per-SVG ceiling, and a 35 MiB aggregate artwork budget.

The tests do not visually assess composition, image quality, contrast, or suitability as dashboard backgrounds. Those require manual review in Chrome at desktop and narrow viewport sizes.

## Licensing and provenance

The twelve original SVG illustrations remain licensed under `GPL-3.0-only`. The repository owner confirms that all 62 JPG files are available under free licenses. The upload did not include exact license names/versions, creators, or original source-page URLs. The catalog therefore records `user-confirmed-free-license` as a provenance marker, not as a legal license identifier. The details are recorded in `assets/backgrounds/ATTRIBUTION.md`. This is an explicit provenance limitation: the repository does not independently verify the owner's statement or infer a license from the repository's GPL license.

## Verification

Run `npm ci`, `npm test`, `npm run test:browser`, and `npm run test:release`. Catalog unit tests verify completeness and metadata. Browser tests are required to verify the gallery visually and interactively with the complete image set. CI success does not replace manual review of contrast and crop behavior.