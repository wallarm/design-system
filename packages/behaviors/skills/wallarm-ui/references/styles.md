<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Style it like DS

Behaviors parts render no styles. They get the DS look from `@wallarm-org/design-system/recipes`: the class strings and cva recipes DS's own components use, with no Ark or Zag behind them, and DS tokens for everything else.

## Read the guideline

The DS guideline "Custom components" is the full list: the stylesheet setup, which recipe for which role, sizes, the state attributes the recipes key on, and contrast. Read it before you write a class:

- with the DS MCP: `get_guideline({ slug: 'custom-components' })`;
- without it: `node_modules/@wallarm-org/design-system/dist/guidelines/foundations/custom-components.md`, and the foundations it links next to it (`color.md`, `spacing.md`, `radius-elevation.md`, `focus.md`).

## The stylesheet

The app's global stylesheet, like `src/styles.css`, imported once by the app's entry, the file its bundler starts from. If the app has no global stylesheet, write it, or your component renders unstyled. If it has no entry, don't invent one: say in your report that the stylesheet must be imported.

```css
@import '@wallarm-org/behaviors/layer.css';
@import 'tailwindcss';
@import 'tw-animate-css';
@import '@wallarm-org/design-system/theme';
```

If `tsc` rejects `import './styles.css'` (TS2882), the app has no types for CSS files: add `src/css.d.ts` with `declare module '*.css';`.

The theme scans the DS dist with `@source`, so every recipe class is generated. Tailwind finds the app's own files by itself, except ignored ones and `node_modules`; a library package adds `@source './';` to the stylesheet it ships.

## The rules in short

- **Import a recipe, never copy its string.** Add your own classes after it with `cn`.
- **Pass every variant a recipe has, `false` included.** Most have no default, so `inputRecipe({ size: 'medium' })` has no border color without `error: false`, and `badgeRecipe` no fill without `muted: false`. The guideline's Rules list the variants of each recipe that has one to pass; `get_recipe({ name })` on the DS MCP gives any recipe's.
- **A list in the page**, one that never floats, like a transfer list's two panels: `listPanelClasses` is its frame (the DS table's), with no shadow. Add the padding, gap and scroll after it, `cn(listPanelClasses, 'flex flex-col gap-1 p-8 overflow-y-auto max-h-320')`, and rows of `cn(menuItemRecipe({ variant: 'default' }), focusRingClasses)`: focus roves onto the rows, so the ring goes on each row, never on the panel. A row's `ListboxItemIndicator` is `cn(menuItemIndicatorClasses, 'data-[state=unchecked]:opacity-0')`: it stays rendered when unchecked. `surfaceClasses` and `menuPanelClasses` are for popups.
- **A ring on a part whose focusable child the primitive renders**, like a star around `RatingItem`'s radios: you can't class the child, so the part wears `focusRingClasses` with `has-focus-visible:` for `focus-visible:` (`outline-none has-focus-visible:ring-3 has-focus-visible:ring-focus-primary`).
- **Recipes clip.** `listPanelClasses` and `cardRecipe` clip their overflow, and the hover fill of an interactive card or a button is its `::before`. A dragged item that leaves its panel is cut off at the panel's edge: drag a copy in a `Portal`. Mark where a drop lands on the list (its own `::after`, or an element between items), never on an item's `::before` or outside its box.
- **Tokens only.** `bg-bg-*`, `text-text-*`, `border-border-*` and the spacing and radius scales. Never `dark:`: tokens switch with the theme. `leading-none` is 0 here (the spacing scale's `none`), which hides a glyph: use `leading-[1]`.
- **State from attributes.** Behaviors parts write `data-state`, `data-pressed`, `data-disabled`, `data-highlighted`, `data-orientation`, `data-side` and ARIA states; style them with variants like `data-[state=open]:` or `data-pressed:`. Each primitive's page in `docs/primitives/` lists what its parts write. Your own toggle-like part writes `data-pressed` or `data-checked` (styled `data-pressed:`), not `data-state`, so a trigger around it keeps its own. A part kept with `keepMounted` while absent has `data-hidden`. In your own popup, `surfaceClasses` needs `data-state` and `'data-floating-content': ''` in the panel's `attrs`, so `autoPosition` gives it the `data-side` its slide-in reads. Never pass state to a class through a prop, with one exception: `toggleButtonRecipe` and `toggleButtonPartRecipe` take the pressed look only from `active`. They are DS `ToggleButton`'s classes, tested against it, and its pressed fill, border and hover overlay are compound classes keyed on `active`, so they can't key on `aria-pressed` without drifting from DS. Read the pressed state in the part (`Parts.useRoot(state => …)`) and pass it as `active`; the slot still writes `aria-pressed`.
- **Disabled.** Button recipes style a native `disabled`, inputs `disabled` with `aria-disabled`, menu rows `data-disabled`: the slot's `attrs` sets what its recipe reads. A part that is `aria-disabled` to keep focus takes the `…PartRecipe` of its recipe, which reads `aria-disabled` and `data-disabled` and looks as a native `disabled`: `buttonBasePartRecipe` with `buttonPartRecipe` or `toggleButtonPartRecipe`, `tabsTriggerPartRecipe`, `accordionTriggerPartRecipe`. The plain recipe gives it no disabled look. An input group around a part that writes `data-readonly=""` is `inputGroupPartRecipe`: `inputGroupRecipe` reads only `data-readonly="true"`. A Dialog or Popover trigger with `disabled` and `focusableWhenDisabled` is `aria-disabled` this way too, with `data-disabled`. Disabled tabs, accordion triggers, toolbar items and toggle group items are `aria-disabled` this way by default, as the APG asks (`focusableWhenDisabled`; `false` gives a native `disabled` the arrows skip). A read-only radio group keeps its inputs enabled (`focusableWhenReadOnly`).
- **Icons** come from `@wallarm-org/design-system/icons`, colored with `text-icon-*`. Interface icons are outlines, with no filled versions (`Star` is hollow). Never inline an SVG or add an icon library. A recipe that sizes its icons also sets their `display`, so `hidden` on one does nothing: use `opacity-0`, or don't render it. When DS lacks the icon, use a text character and name the missing icon in your report. For a star, layer the same ★ twice, the empty one in `text-text-secondary` under the filled one clipped to `--rating-fill`: ☆ and ★ come from different fallback fonts and sit off each other.
- **No inline styles**, except CSS variables and geometry a behavior measures, like a positioner's place.
- **Literal class strings.** Tailwind only finds whole strings: never `` `h-${size}` ``. Your files must be scanned by Tailwind's `@source`, as the guideline's setup says.
- **One `classes.ts` per component** holds its class strings, so the component file only renders.

```ts
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  menuItemRecipe,
  menuPanelClasses,
  surfaceClasses,
} from '@wallarm-org/design-system/recipes';

export const pickerPanel = cn(surfaceClasses, 'w-280');
export const pickerList = cn(menuPanelClasses, 'p-0');
export const pickerOption = menuItemRecipe({ variant: 'default' });
export const pickerTrigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  focusRingClasses,
);
```

## Color

- Text needs 4.5:1 against what's behind it, and 3:1 when it's large (WCAG 1.4.3). That includes placeholders and text over fills, gradients or images.
- Control edges, focus indicators and state fills need 3:1 (WCAG 1.4.11).
- On a hover or pressed fill, the light theme's `text-icon-warning`, `text-icon-success` and `text-icon-brand` fall under 3:1. On a pressable control use `text-text-warning` for warning, and `text-icon-secondary` with a shape or a word for the other two.
- A state reads on its own: selected, invalid or disabled never relies on color alone.
- jsdom can't measure color. Check contrast in a real browser, in light and dark themes and in every state a person can reach: hover, focus, selected, disabled, open, invalid. Read the colors that are painted, after animations finish.
