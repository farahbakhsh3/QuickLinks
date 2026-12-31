# Shortcut card design — v5.2.1

> **Implementation status:** Included in the QuickLinks 5.3.0 source candidate (publication pending).  
> **Latest published release:** v5.1.0  
> **Depends on:** Visual design tokens introduced in 5.2.0.

## Design intent

Shortcut cards are the primary navigation surface. The design prioritizes scanning speed and information density over decoration: a consistent icon frame, a legible one-line title, and a quiet group label form a stable vertical hierarchy.

## Card dimensions and hierarchy

- Desktop cards use a 126px minimum height and a 44px icon frame.
- Small screens use a 118px minimum height and a 40px icon frame.
- The grid uses a 124px minimum column width on normal viewports and 112px on narrow screens.
- The icon frame has a subtle border and a theme-aware neutral surface so favicons do not sit on a harsh white tile in dark mode.
- Titles remain single-line, centered, and ellipsized rather than forcing inconsistent card heights.
- Group names use a compact accent-soft pill, visually subordinate to the website title.

## Interaction states

- Hover elevation stays restrained and is inherited from the 5.2.0 design tokens.
- The card action menu is a compact, bordered control; it remains visible on touch and keyboard interfaces.
- Pressed state provides a small scale response without changing the card's layout.
- Dragging reduces card emphasis; drag-over uses the accent surface and dashed outline.
- The add-link tile remains visually distinct through a dashed border, becoming more prominent on hover/focus.

## Responsive boundaries

- Keep the existing auto-fill grid and dashboard breakpoints.
- Do not force a fixed number of columns; available width determines the grid.
- Preserve the existing card DOM structure, context-menu controller, icon fallback/hydration flow, and link ordering.
- Do not change storage, link records, or backup formats.

## Verification

- Static tests check token usage and the compact hierarchy declarations.
- Chromium tests inspect computed card dimensions, group-label styling, and horizontal overflow at desktop and mobile widths.
- Manual visual review remains necessary for representative real favicons, long Persian/Latin titles, custom backgrounds, and both themes before publication.
