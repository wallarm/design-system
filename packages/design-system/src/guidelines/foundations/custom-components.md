---
title: Custom components
description: Use when building a component DS doesn't ship, to style it like DS: setup, recipes by role, sizes, state attributes and contrast.
components: []
keywords: [custom component, recipe, recipes, classes, cva, headless, behaviors, styles, setup, source, tailwind, data-state, state attributes, contrast, size]
order: 80
---

# Custom components

When DS has no component for the job, build it on `@wallarm-org/behaviors` and style it with the DS recipes.
Recipes are the DS look as class strings: no Ark, no markup.

## What you use

Setup:

- The app stylesheet imports `tailwindcss`, then `@wallarm-org/design-system/theme`. Import `@wallarm-org/behaviors/layer.css` before them.
- The theme scans the DS dist with `@source`, so recipe classes are generated. Your classes need your files scanned.
- A library package ships its own `styles.css` with `@source "./"`, and the app imports it.
- A Module Federation remote takes its classes from the host's stylesheet. A class the host never saw needs `@source inline(...)` in the host.
- **Never** build a class name from parts (`` `h-${size}` ``). Tailwind only finds literal strings.

Recipes by role, from `@wallarm-org/design-system/recipes`. Tokens come from the foundations under Reference.

| Need | Use | Not |
| --- | --- | --- |
| Floating panel (popover, hover card) | `surfaceClasses` | your own border and shadow |
| In-page list or table panel | `listPanelClasses` plus your padding and scroll | `surfaceClasses`, which floats |
| Menu, select or combobox list | `menuPanelClasses`, `menuItemRecipe`, `menuItemIndicatorClasses`, `menuGroupLabelRecipe` | `surfaceClasses` with your own rows |
| Pressable control | `buttonBaseRecipe` plus `buttonRecipe`; `toggleButtonRecipe`, `splitButtonRecipe` | a copied button string |
| Text field | `inputRecipe`, `inputGroupPartRecipe`, `inputGroupAddonRecipe` | a hand-built border |
| Multi-line field | `inputRecipe` with `textareaPaddingRecipe` and `textareaHeightRecipe` | `inputRecipe` alone |
| Label, help and error | `fieldRecipe`, `fieldLabelClasses`, `fieldDescriptionClasses`, `fieldErrorClasses`, `fieldLegendClasses`, `fieldActionClasses` | plain text classes |
| Tooltip bubble | `tooltipRecipe` | `surfaceClasses` |
| Dialog or drawer | `drawerPanelRecipe`, `dialogPanelClasses`, `backdropClasses`, and on the positioner `drawerPositionerRecipe` with `dialogPositionerClasses` | a fixed `div` with your own shadow or z-index |
| Slider or seek bar | `sliderTrackClasses`, `sliderRangeClasses`, `sliderThumbClasses` on the `role="slider"` thumb, plus positioning; `data-disabled:opacity-50` on the root | a `bg-bg-primary` rail |
| Progress, meter | `progressTrackRecipe`, `progressIndicatorPartRecipe` | — |
| Check box | `checkboxClasses` (by `data-state`) around `Check` or `Minus` | your own fill |
| Scrollbar | `scrollbarRecipe`, `scrollbarThumbRecipe` | browser styling |
| Tabs, segments, tree rows | `tabsListRecipe`, `tabsTriggerRecipe`, `tabsIndicatorRecipe`, `segmentedControlRecipe`, `segmentedControlItemClasses`, `segmentedControlIndicatorClasses`, `treeRowRecipe` | menu rows |
| Parts of a DS component (accordion, stepper, tour, toast…) | recipes named after it: `accordionTriggerRecipe`, `tableBodyCellRecipe` | copies |
| Small pieces | `separatorRecipe`, `resizableHandleRecipe`, `kbdRecipe`, `skeletonRecipe`, `tagRecipe`, `badgeRecipe`, `cardRecipe` | copies |
| Focus ring | `focusRingClasses` | `focus:ring-*` |
| Icon | `@wallarm-org/design-system/icons` with a `text-icon-*` color; a text character when DS lacks it | an inline SVG or an icon library |
| Merge classes | `cn` | template literals |

## Rules

- Sizes:
  - Controls are 24, 28, 32 or 36px tall: `small`, `inline-edit`, `medium`, `default` (buttons call 36 `large`). Rows match their control.
  - A menu panel is `p-8 gap-1 min-w-128`; its rows are `px-8 py-6 rounded-6`.
  - A floating surface is `p-12 rounded-12`.
- Variants: pass every one a recipe has, `false` included: `inputRecipe({ size: 'medium' })` has no border color without `error: false`, and `badgeRecipe` no fill without `muted: false`. Variants (`*` marks a default):

  ```text
  menuItemRecipe          variant: default | brand | destructive; inset: true
  buttonBaseRecipe        size: small | medium | large | inline-edit; iconOnly: true | false; loading: true; hasNonTextEnd: true | false; fullWidth: true | false; pressable: true | false
  buttonRecipe            variant: primary | outline | ghost | secondary; color: brand | neutral | neutral-alt | destructive
  buttonBasePartRecipe    size: small | medium | large | inline-edit; iconOnly: true | false; loading: true; hasNonTextEnd: true | false; fullWidth: true | false; pressable: true | false
  buttonPartRecipe        variant: primary | outline | ghost | secondary; color: brand | neutral | neutral-alt | destructive
  toggleButtonRecipe      variant: outline | ghost; color: brand | neutral; active: true | false
  toggleButtonPartRecipe  variant: outline | ghost; color: brand | neutral; active: true | false
  inputRecipe             error: true | false; size: default* | medium | small | inline-edit
  inputGroupAddonRecipe   align: inline-start* | inline-end | block-end; variant: outline | ghost
  textareaPaddingRecipe   size: small | medium | default | inline-edit
  textareaHeightRecipe    size: small | medium | default | inline-edit
  tooltipRecipe           hasNonTextEnd: true | false
  scrollbarRecipe         orientation: vertical | horizontal
  scrollbarThumbRecipe    orientation: vertical | horizontal
  separatorRecipe         orientation: horizontal | vertical; spacing: 1 | 2 | 4 | 6 | 8 | 12 | 16 | 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 56 | 64 | 80 | 96 | 112 | 128 | 144
  kbdRecipe               size: xsmall | small | medium
  skeletonRecipe          transparent: true* | false; rounded: none | full | 2 | 4 | 6 | 8 | 10 | 12 | 16 | 24 | 32; withDimensions: true; withChildren: true
  tagRecipe               disabled: true | false
  badgeRecipe             variant: default* | dotted; size: small | medium | large; isIconOnly: true; type: solid | secondary | outline | text | text-color; color: slate | red | w-orange | amber | yellow | lime | green | emerald | teal | cyan | sky | blue | indigo | violet | fuchsia | pink | rose | gray | zinc | neutral | stone; muted: true | false; textVariant: default | code; isClickable: true
  tabsIndicatorRecipe     variant: default | grayscale
  ```

- Icons: a recipe that sizes its icons also sets their `display`. Hide one with `opacity-0`, not `hidden`.
- State attributes:
  - Recipes style state through attributes, so put them on the element the recipe styles: `data-state` (`open`, `closed`, `checked`), `data-side`, `data-highlighted`, `data-disabled`, `data-invalid` or `aria-invalid`, `data-selected`, `data-placeholder`, `data-orientation`, `data-focus-visible`.
  - Buttons style a native `disabled`, inputs `disabled` with `aria-disabled`, menu rows `data-disabled`.
  - A focusable disabled part (`aria-disabled`) takes `buttonBasePartRecipe` with `buttonPartRecipe` or `toggleButtonPartRecipe`, `tabsTriggerPartRecipe` or `accordionTriggerPartRecipe`.
  - Behaviors parts set these. Set them only on markup you own.
  - `data-slot` is a CSS hook. Tests locate elements by `data-testid`.
- Contrast:
  - Text needs 4.5:1, or 3:1 when large.
  - Edges, focus rings and state fills need 3:1 against what is next to them.
  - On a pressable control, `text-icon-warning`, `-success` and `-brand` fall under 3:1 on hover. Use `text-text-warning`, or `text-icon-secondary` with a shape or word.
  - A state reads on its own: selected, invalid or disabled never relies on color alone.
  - Check contrast in a browser; jsdom can't.
- Don'ts:
  - **Never** use `dark:`. Tokens switch with the theme.
  - **Never** use inline styles, except geometry a behavior measures (position, size).
  - **Never** copy a recipe's class string. Import it, and add your classes after it with `cn`.

## Examples

A command list built on behaviors parts, styled as a DS menu.

```tsx
import {
  cn,
  focusRingClasses,
  kbdRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '@wallarm-org/design-system/recipes';

export const commandPanel = cn(menuPanelClasses, 'w-280');
export const commandRow = (danger: boolean) =>
  cn(menuItemRecipe({ variant: danger ? 'destructive' : 'default' }), 'justify-between');
export const commandHint = kbdRecipe();
export const commandTrigger = cn(focusRingClasses, 'rounded-8');
```

## Reference

- [Color](./color.md): text, border, fill and state tokens.
- [Focus](./focus.md): ring colors and where no ring goes.
- [Layering](./layering.md): z-index of floating layers.
- [Radius and elevation](./radius-elevation.md): radius and shadow steps.
- [Spacing](./spacing.md): the pixel scale.
- [Typography](./typography.md): text sizes and weights.
