# Dashboard image fit modes — QuickLinks 4.3.2

**Branch:** `feature/4.3.2-background-image-fit`  
**Published release:** v4.2.2 remains the latest published release.

## User-facing controls

Global Settings → Appearance → Dashboard background → Image exposes seven display modes:

| Option | CSS behavior | Result |
| --- | --- | --- |
| Cover | `background-size: cover` | Fills the dashboard area; parts outside the aspect ratio may be cropped. |
| Contain | `background-size: contain` | Shows the complete image; unused space may remain. |
| Stretch | `background-size: 100% 100%` | Fills the area exactly and may distort the image. |
| Original size | `background-size: auto` | Uses the image's intrinsic dimensions. |
| Fit width | `background-size: 100% auto` | Scales to the dashboard width while preserving aspect ratio. |
| Fit height | `background-size: auto 100%` | Scales to the dashboard height while preserving aspect ratio. |
| Tile | `background-size: auto` + `background-repeat: repeat` | Repeats the image at its intrinsic size. |

All modes remain centered. The settings preview updates immediately when the user changes the option.

## Persistence and compatibility

The fit choice is stored as `settings.background.fit` alongside the existing image ID. It uses the existing SettingsManager and version 3 JSON backup path; image bytes remain in the existing local IndexedDB database and are included in backups as before.

Existing profiles and older backups without a fit value safely default to `cover`. Invalid fit values are rejected by an allowlist and also normalize to `cover`. No additional permissions, remote image services, or new storage database are introduced.

## Implementation and tests

- Fit allowlist, normalization, and CSS style mapping: `js/background-manager.js`.
- Appearance control, live preview, and change binding: `newtab.html`, `newtab.js`, and `newtab.css`.
- Unit coverage: `tests/background.test.js`.
- Chromium flow: `tests/browser/user-flows.test.js` verifies all seven modes, preview behavior, saved preference, and reload persistence.

Run `npm test`, `npm run test:browser`, and `npm run test:release`.
