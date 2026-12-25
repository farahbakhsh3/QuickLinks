# Solid background color presets — QuickLinks 4.3.1

**Status:** Implemented on `feature/4.3.1-ready-background-colors`.  
**Published release:** v4.2.2 remains the latest published release.

## User experience

In Global Settings → Appearance → Dashboard background, selecting **Solid color** reveals eight curated presets for the effective theme:

- Dark theme: charcoal, navy, deep teal, forest green, dark violet, brown, slate, and burgundy.
- Light theme: warm white, mist blue, soft green, cream, lilac, soft pink, light gray, and turquoise.

Each preset is a solid background color. The existing color picker and HEX field remain available for custom colors.

## Theme-switching behavior

The palette follows the effective theme, including System mode. Changing Light/Dark/System changes the available preset choices only; it does not replace the currently selected background color. If a dark preset remains selected after switching to Light, it remains active as a custom solid color and no light preset is marked selected until the user chooses one.

Preset selection uses the existing `background.mode = "color"` and `background.color` settings. It does not introduce a second persistence format or change Backup v3. The dashboard panels retain their existing surfaces and text colors for readability.

## Implementation

- Preset definitions and theme lookup: `js/background-manager.js`.
- Palette rendering and selection: `newtab.js`.
- Appearance controls: `newtab.html` and `newtab.css`.
- Unit coverage: `tests/background.test.js`.
- Browser coverage: `tests/browser/user-flows.test.js`.

## Verification

Run `npm test`, `npm run test:browser`, and `npm run test:release`. Manual visual review should also check both themes, System mode, a custom HEX color, and an existing image background.
