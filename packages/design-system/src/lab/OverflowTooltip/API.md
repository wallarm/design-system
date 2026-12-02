# Lab OverflowTooltip — API sketch

DS `OverflowTooltip` redrawn on the lab Tooltip (R75), with the same API. It opens only while its
trigger overflows. No Ark/Zag type or import; flat named exports only. The lab FileUpload rows use
it for long file names.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `OverflowTooltip` | none: the lab `Tooltip` root | — | — | — |
| `OverflowTooltipTrigger` | the child (`asChild`, default `true`), through the lab `TooltipTrigger`; the trigger `ref` and the child's own `ref` both get it | — | the child's own `data-slot` or none; `tooltip-trigger` with `asChild={false}` | the child's |
| `OverflowTooltipContent` | the lab `TooltipContent`, `max-width` inline (DS's) | `tooltip` | `tooltip-content` | — |

## Props

The DS's, unchanged:

```ts
interface OverflowTooltipProps {
  children: ReactNode;
  forceTooltip?: boolean;          // open without overflow
  positioning?: PositionOptions;   // behaviors type (DS: Ark's)
}
interface OverflowTooltipTriggerProps {
  children: ReactElement;
  asChild?: boolean;               // default true
  ref?: Ref<HTMLElement>;
}
interface OverflowTooltipContentProps {
  children: ReactNode;
  className?: string;
  maxWidth?: number;               // px, default 400
}
```

## Behavior

- The lab Tooltip's delays, keys and ARIA (see `../Tooltip/API.md`): the trigger is
  `aria-describedby` the `role="tooltip"` content while it is open.
- The overflow check runs as the tooltip opens (`onOpenChange`): when neither the trigger nor any
  element inside it has content wider or taller than its box, the open is canceled. With
  `forceTooltip` it always opens.
- No `ResizeObserver` or `MutationObserver`: nothing runs until a hover or focus opens it.

## DS bugs not copied, and other differences

| DS | Lab |
| --- | --- |
| It measures on `pointerenter`, after its tooltip has already ignored that enter: the first hover shows nothing (U7) | It measures as the tooltip opens; the first hover counts |
| It measures only the trigger, so a truncated element inside it (the `NestedElements` story's promise) never opens it | It measures the trigger and every element inside it. Cost: a scroll box or a tight line height inside the trigger also opens it |
| Observers keep the overflow state current while hovered | An open tooltip stays open if its text stops overflowing while hovered |
| `positioning` is Ark's `PositioningOptions` | the behaviors `PositionOptions` (the same names for what DS passes) |

## Migration (`MIGRATION.md` → `overflow-tooltip-api`)

| Today | Lab |
| --- | --- |
| `import { OverflowTooltip, OverflowTooltipTrigger, OverflowTooltipContent } from '@wallarm-org/design-system'` | the same names from the lab OverflowTooltip; props unchanged |
| the DS (Ark) Tooltip underneath | the lab Tooltip (it does not nest with Ark overlays, as the lab Popover) |
