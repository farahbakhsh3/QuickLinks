# Visual design system — v5.2.0

> **Implementation status:** Included in the QuickLinks 5.3.0 source candidate (publication pending).  
> **Latest published release:** v5.1.0  
> **Scope:** CSS-only visual foundations; no runtime dependency or build step.

## Goals

The design system makes the existing dashboard feel like one product without replacing its information architecture or increasing visual density. It is intentionally incremental: existing settings, layouts, themes, and data formats remain unchanged.

## Shared tokens

```css
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-7: 32px;
  --radius-xs: 6px;
  --radius-sm: 9px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-pill: 999px;
}
```

The stylesheet also defines semantic tokens for panel/card elevation, motion duration, focus outlines, control height, shortcut-card minimum height, icon size, and card spacing. Light theme overrides the elevation values so shadows remain subtle against a light surface.

## Component rules

- Dashboard panels and utility widgets use the shared panel radius and elevation.
- Shortcut cards use a shared card radius, base elevation, icon dimensions, and interaction gap.
- Hover feedback is restrained: a 2px lift and a low-contrast shadow rather than a large global shadow.
- Controls share transition behavior and a consistent minimum height.
- Keyboard focus remains visible. The shortcut action menu is revealed on hover, keyboard focus, and touch-capable interfaces; hover-only hiding is limited to fine pointers.
- prefers-reduced-motion suppresses non-essential transitions and card movement.

## Responsive and compatibility boundaries

- Preserve the existing two-column dashboard and mobile stacking breakpoints.
- Preserve theme, accent, custom-background, and Links-panel background settings.
- Do not introduce external fonts, icon services, CSS frameworks, build tooling, or runtime packages.
- Do not use JavaScript to calculate presentation or inject inline styles for these visual rules.

## Verification

```bash
npm test
npm run test:browser
npm run test:accessibility
npm run test:release
```

Automated CSS contract tests verify token presence and adoption by core surfaces. Browser and axe tests remain the authority for actual DOM behavior and automated accessibility findings. Manual visual checks at desktop and mobile widths, in both Light and Dark themes, are still required before a stable release.
