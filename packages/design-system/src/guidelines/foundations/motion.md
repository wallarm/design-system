---
title: Motion
description: Use when choosing transition durations and easing, adding feedback, or adapting movement for reduced motion.
components: [Button, Popover, Dialog, Drawer, Tabs, Checkbox, Switch, Accordion, Skeleton, Tooltip, Toaster]
keywords: [motion, animation, transition, duration, easing, enter, exit, popup, press, reduced motion, prefers-reduced-motion]
order: 70
---

# Motion

Motion explains a change of state. Use the component's built-in response first; choose role tokens only for elements your app owns.

## What you use

Use `duration-<role>` for timing. Paired roles have a shorter `duration-<role>-exit`.

| Role | Duration | Use |
| --- | --- | --- |
| `press` | 100ms | Press feedback |
| `hover` | 150ms | Hover color and opacity |
| `fade` / `fade-exit` | 150 / 90ms | Small content and label fades |
| `popup` / `popup-exit` | 150 / 120ms | Anchored menus, popovers and tooltips |
| `overlay` / `overlay-exit` | 200 / 150ms | Dialogs and backdrops |
| `panel` | 260ms | Inline disclosure opening and closing |
| `indicator` | 200ms | Selection marks and moving indicators |
| `sheet` / `sheet-exit` | 300 / 150ms | Edge-attached drawers |
| `toast` / `toast-exit` | 300 / 150ms | Notifications |
| `reveal` / `reveal-exit` | 400 / 250ms | Larger staged reveals |

| Easing | Use |
| --- | --- |
| `ease-panel` | Popup, overlay, sheet, toast and indicator enters; disclosures in both directions |
| `ease-out` | Hovers, presses, fades and exits |
| `ease-out-strong` | Existing switch thumbs and compact control responses |
| `ease-in-out-strong` | Specialized symmetric motion; not a default for UI feedback |

## Rules

- Loading may loop: use `Skeleton`, `Loader` or `shimmer-text`, never shimmer on overlay roots. Keep it static under reduced motion.

- Use `scroll-fade` for scroll-linked edge fading; it may remain under reduced motion. Never replace it with a gradient overlay.
- Make exits shorter than enters and use `ease-out`: removing a surface should not delay the next action. Inline disclosures are the exception: both directions use `duration-panel ease-panel`.
- Popups fade and scale from .96 to 1 around their anchor. They never slide. Dialogs grow from their center; drawers move from their attached edge. Use `Popover`, `Dialog` and `Drawer` without adding motion classes.
- Prefer `transform` and `opacity`. Avoid animating width, height, padding, margins or position offsets. For an expanding inline region, use a disclosure component; it owns the necessary layout change.
- Keep repeated actions immediate: menu-row highlights, typing, caret movement and keyboard focus. Do not delay content or input to finish an animation.
- Press feedback is a brief compression, not a bounce. Ordinary enabled buttons scale to .97 with `duration-press ease-out`. Full-width, joined, loading and disabled buttons keep their geometry; tab triggers do too. Use `Button` rather than recreating its response.
- Keep transitions interruptible: closing or reopening should continue from the current visual state. Never lock a control until motion finishes.
- Under `prefers-reduced-motion: reduce`, drop translation, scaling, rotation and layout motion. Keep a short opacity fade where it explains a surface appearing; controls and disclosures may switch immediately. Never restore movement on a component that already removes it.
- Never use `transition-all`, literal duration utilities such as `duration-200`, or arbitrary easing curves. List the properties and select role tokens.
- Never add tw-animate enter/exit classes (`animate-in`, `animate-out`, `fade-in-*`, `zoom-in-*`, `slide-in-from-*`) to overlays. They do not customize the shared transition recipes.

## Examples

A custom decoration fades without movement, including under reduced motion.

```tsx
<span className='opacity-0 transition-opacity duration-fade-exit ease-out group-hover:opacity-100 group-hover:duration-fade'>
  Updated
</span>
```

Let the popup supply its anchor, timing and reduced-motion behavior.

```tsx
import { Button, Popover, PopoverTrigger, PopoverContent } from '@wallarm-org/design-system';

export const Details = () => (
  <Popover>
    <PopoverTrigger asChild><Button>Details</Button></PopoverTrigger>
    <PopoverContent>Request details</PopoverContent>
  </Popover>
);
```

## Reference

CSS variables use `--transition-duration-<role>` and `--ease-<name>`. Import the design-system theme before using their utilities. `duration-fast` (120ms), `duration-base` (180ms) and `duration-slow` (280ms) remain compatibility tokens; choose a role for new work.

Reduced motion is a browser preference, not an app-only toggle. Verify it alongside rapid open/close reversals. See [Focus](./focus.md) for immediate keyboard feedback and [Layering](./layering.md) for overlay placement.
