# Lab Toolbar — API sketch

A widget on the behaviors `toolbar` primitive: a `role="toolbar"` of mixed
controls with one tab stop (`createRovingFocus`, the item focused last keeps it), arrows along the
orientation, Home/End, wrapping by default. Items look 1:1 like `components/Button` (`buttonBaseVariants`
and `buttonVariants`, imported from its `classes.ts`); separators 1:1 like `components/Separator`
(`separatorVariants` from its `classes.ts`, `orientation` only); `ToolbarInput` like `Input`
(`inputVariants`). A lab `ToggleGroup` or `ToggleButton` placed inside a `Toolbar` joins the
toolbar's roving through the primitive's `scope` (UI SDK's toolbar membership): its buttons share
the toolbar's tab stop and the group adds none of its own. No Ark/Zag type or import; flat named exports only. DS has its own `components/Toolbar` since #723
(`Toolbar` `plain`/`outline`, `ToolbarButton`, `ToolbarGroup`, `ToolbarSeparator`), a different API
that this twin does not mirror yet.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Toolbar` | `div` `role="toolbar"` | `toolbar` (kernel) | `{id}` |
| `ToolbarItem` | `button` (the interactive node: `ref` and every prop; `asChild` for a link or another control) | `toolbar-item` (kernel) | `{id}` or `{parent}--item` |
| `ToolbarSeparator` | `div` `role="separator"` | `toolbar-separator` (kernel) | `{id}` or `{parent}--separator` |
| `ToolbarInput` | `input` (arrows move its caret, leave it only from the end they point at) | `toolbar-input` (kernel) | `{id}` or `{parent}--input` |
| `ToolbarGroup` | `div` `role="group"` (give it an `aria-label`; `disabled` disables its items) | `toolbar-group` (kernel) | `{id}` or `{parent}--group` |
| `ToggleButton` (lab, unchanged API) | inside a `Toolbar`: shares its tab stop | `toggle` | the consumer's |
| `ToggleGroup` / `ToggleGroupItem` (lab, unchanged API) | inside a `Toolbar`: the group's buttons are toolbar items | `toggle-group`, `toggle-group-item` | as ToggleGroup's |

State attributes: the root has `aria-orientation`, `data-orientation` and `data-disabled`; each item
`data-orientation` and `data-disabled` (plus `disabled` on a `<button>`); a separator
`aria-orientation` and `data-orientation` across the toolbar's (vertical in a horizontal toolbar).

## Props

```ts
type ToolbarProps = ComponentPropsWithRef<'div'> & TestableProps & {
  orientation?: 'horizontal' | 'vertical';   // default horizontal: which arrows move, the layout
  loop?: boolean;                            // default true: arrows wrap
  disabled?: boolean;                        // disables every item (nested toggle items too)
  asChild?: boolean;
};

type ToolbarItemProps = ComponentPropsWithRef<'button'> & TestableProps & {
  variant?: 'primary' | 'outline' | 'ghost' | 'secondary';               // default primary (Button's)
  color?: 'brand' | 'neutral' | 'neutral-alt' | 'destructive';           // default brand
  size?: 'small' | 'medium' | 'large' | 'inline-edit';                   // default large
  fullWidth?: boolean;
  loading?: boolean;     // Button's: a loader over the kept label, and disabled
  disabled?: boolean;
  asChild?: boolean;     // a link (`<a href>`) or another control as the item
};

type ToolbarSeparatorProps = ComponentPropsWithRef<'div'> & TestableProps & { asChild?: boolean };

type ToolbarInputProps = ComponentPropsWithRef<'input'> & TestableProps & {
  size?: 'default' | 'medium' | 'small';   // Input's sizes; default medium (a medium item's height)
  value?: string;
  asChild?: boolean;
};

type ToolbarGroupProps = ComponentPropsWithRef<'div'> & TestableProps & {
  disabled?: boolean;    // disables every item in it, a ToggleGroup's and a ToggleButton's too
  asChild?: boolean;
};
```

Rules (spec §5.6): no state of its own, so no triad (1) and no callback (2); a nested `ToggleGroup`
keeps its `value` / `onValueChange(value, details)` (1–3); only DS and DOM types (4); `Toolbar`,
`ToolbarItem`, `ToolbarSeparator`, flat; `disabled` on `Toolbar` and `ToolbarItem` (5); `ref` and
consumer props on the `<button>` / the `asChild` element (6); `asChild`, `className`, `style` on
every part (7); styling keys on `data-slot`, `data-orientation`, `data-disabled`, `disabled` (8);
`orientation`, `variant`, `color`, `size`, `fullWidth` are props (9); test ids cascade `{id}`,
`{id}--item`, `{id}--separator` (10).

## Usage

```tsx
const [marks, setMarks] = useState<string[]>([]);

<Toolbar aria-label='Formatting'>
  <ToggleGroup aria-label='Text style' multiple value={marks} onValueChange={setMarks} variant='ghost'>
    <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
    <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
  </ToggleGroup>
  <ToolbarSeparator />
  <ToolbarItem variant='ghost' color='neutral' onClick={copy} data-analytics-id='EDITOR_COPY'>
    Copy
  </ToolbarItem>
  <ToolbarItem variant='ghost' color='neutral' asChild>
    <a href='/help'>Help</a>
  </ToolbarItem>
</Toolbar>
```

## Migration (today → lab)

New widget: there is no DS `Toolbar`. A row of `Button`s (and `ToggleButton`s) acting as one control
moves like this:

| Today (an `HStack` of `Button`s) | Lab |
| --- | --- |
| `HStack` / `div` around the buttons | `Toolbar` (`role="toolbar"`, give it an `aria-label`) |
| `Button` | `ToolbarItem`, same `variant`, `color`, `size`, `fullWidth`, `loading`, `disabled`, `ref` (→ `HTMLButtonElement`), button props |
| `Button as='a' href=…` | `ToolbarItem asChild` around the `<a href>` (no `as` prop) |
| `Button asChild` | `ToolbarItem asChild` |
| `Button` with no `type` (a submit button in a form) | `ToolbarItem` defaults `type='button'`; pass `type='submit'` to submit |
| a row of `ToggleButton`s | a lab `ToggleGroup` inside the `Toolbar` (see the ToggleGroup migration) |
| a single `ToggleButton` in the row | the lab `ToggleButton`, unchanged: inside the `Toolbar` it shares the tab stop |
| an `Input` in the row (a search field) | `ToolbarInput`: Left/Right move the caret, leave the field at its ends |
| a labelled sub-row (`div role='group'`) | `ToolbarGroup aria-label=…`; `disabled` disables what it holds |
| `Separator orientation='vertical' decorative={false}` between buttons | `ToolbarSeparator` (orientation follows the toolbar) |
| every button a tab stop | one tab stop (the item focused last, else the first enabled one); arrows by `orientation`, Home/End, wrap with `loop` |
| test id per button | `{toolbar}--item` / `{toolbar}--separator` when the part has none |

## Not covered (kept for later)

- `Separator`'s `spacing` and `decorative`: a toolbar separator is always semantic; margins go in
  `className`.
- A `ToolbarLink` part: `ToolbarItem asChild` around an `<a>` draws a link with the Button look; the
  primitive's `link` slot (`ToolbarLink` in behaviors) is there when a plain link look is needed.
