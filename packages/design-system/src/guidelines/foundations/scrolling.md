---
title: Scrolling
description: Use when containing long content, choosing overflow behavior, or indicating hidden content at a scroll edge.
components: [ScrollArea, Drawer, Dialog, Table, CodeSnippetRoot]
keywords: [scroll, overflow, overscroll, scroll-fade, mask, sticky, viewport]
order: 75
---

# Scrolling

Use a native scroller for content that exceeds its available space. Keep the page itself free to scroll; constrain only the region that needs a fixed size.

## What you use

Use `overflow-y-auto`, `overflow-x-auto` or `overflow-auto` on the viewport. The theme supplies a thin native scrollbar. `ScrollArea` remains available when you need its custom scrollbar; put fade classes on `ScrollAreaViewport`.

| Utility | Purpose |
| --- | --- |
| `scroll-fade` | Top and bottom edges |
| `scroll-fade-x` | Inline start and end; follows text direction |
| `scroll-fade-xy` | Both axes |
| `scroll-fade-<n>` | Size on the spacing scale; default 24px |
| `scroll-fade-{t,b,s,e}-<n>` | Override one edge; zero disables it |
| `scroll-fade-inset-{t,b,s,e}-<n>` | Opaque space for a sticky header or column |
| `scroll-fade-clear-<n>` | Transparent space for controls outside the viewport |
| `scroll-fade-always` | Static fade for clipped decorations or disclosures |

Set one size per edge: `cn()` keeps competing fade classes, so CSS order decides which wins. Public variables are `--scroll-fade-size`, `--scroll-fade-{t,b,s,e}-size`, `--scroll-fade-inset-{t,b,s,e}` and `--scroll-fade-clear`. All take lengths and stay local to their element.

## Rules

- Put the fade on an inner viewport. Keep borders, shadows, backgrounds and `motion-*` recipes on its outer frame: a mask also clips those decorations.
- Use 8px in dense lists and menus; use 24px for larger reading regions. Avoid fades in app frames, text fields and editable chip fields.
- Use `overscroll-contain` inside overlays. Use `overscroll-x-contain` for inline horizontal regions so vertical scrolling can continue to the page.
- Give flex-column content `*:shrink-0` when rows must overflow instead of compressing. A flex child viewport usually needs `min-h-0`.
- When children own focus, use `tabIndex={-1}` on their viewport. Text-only scroll regions need a keyboard focus target and an inset focus ring or a ring on the wrapper.
- Fade utilities reserve scroll padding for keyboard reveal and `scrollIntoView`. Keep floating controls outside the mask. Sticky children require a matching inset.
- A scroll-linked fade remains under reduced motion; increased contrast removes the mask. A static fade changes immediately unless its consumer supplies timing, such as `duration-panel ease-panel` for a disclosure.

## Examples

```tsx
<div className='rounded-8 border border-border-primary bg-bg-surface-1'>
  <div className='scroll-fade max-h-320 overflow-y-auto overscroll-contain'>
    {children}
  </div>
</div>
```

## Reference

Native scroll timelines reveal only edges with hidden content; a fitting box has no fade. In browsers without timelines, plain viewports remain usable without fading. For a single-axis fallback, set `data-overflow` when content overflows and `data-at-start` / `data-at-end` when those edges are reached; omit false attributes. `ScrollAreaViewport` supplies measured distances automatically. Two-axis attribute fallback is not supported.
