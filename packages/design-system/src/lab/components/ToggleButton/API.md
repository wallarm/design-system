# Lab ToggleButton — API sketch

DS `ToggleButton` on the behaviors `toggle` primitive (ported from UI SDK at `c0159a7b`): one
`ToggleRoot`, a native `<button type="button">` with `aria-pressed` and `data-pressed`. The look is
the DS one: `buttonBasePartRecipe` and `toggleButtonPartRecipe` from `recipes` (the DS classes plus
`aria-disabled` / `data-disabled` ones, inert on a native disabled button), `active` from the
twin's own `useControlled` state, as in the DS. No Ark/Zag type or import (the DS one had none).

## Sketch

```tsx
<ToggleButton defaultValue onToggle={(active, event) => save(active)}>Wrap</ToggleButton>
<Tooltip>
  <TooltipTrigger asChild>
    <ToggleButton variant='ghost' color='neutral' size='small' aria-label='Toggle line wrapping'>
      <WrapText />
    </ToggleButton>
  </TooltipTrigger>
  <TooltipContent>Wrap lines</TooltipContent>
</Tooltip>
```

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `ToggleButton` | `button` `aria-pressed` | `toggle` (kernel) | the consumer's |

## Props

The DS `ToggleButtonProps` with three fixes: `defaultValue?: boolean` (the DS type intersects it with the button's own and leaves only `undefined`), `onToggle` in property syntax with `event: MouseEvent<HTMLButtonElement> | Event | undefined` (React's click event, as in the DS; an agent's `setPressed` calls it with no event, so a controlled owner follows; a DS handler typed for the click alone must widen its parameter), and `onClick` (the DS type omits it). The rest is the DS's: `active`, `variant`, `color`, `size`,
`loading`, `disabled`, `asChild`, `fullWidth`, every button attribute, `ref`, `data-testid`.

- **`aria-pressed` / `data-pressed`.** New: the DS button had no pressed state for screen readers.
  No `data-state`, so a `TooltipTrigger asChild` around it keeps its `data-state="open"`.
- **`type="button"`.** Always: a toggle never submits its form (MIGRATION #1).
- **`loading` (twin choice).** `disabled` + `focusableWhenDisabled` + `aria-busy` on the primitive:
  the button stays focusable with `aria-disabled`, so a toggle that starts loading keeps focus and
  its tooltip; the loader markup is ButtonBase's. The DS one was natively disabled.
- **`disabled`.** Native, as the DS (the primitive's default; `focusableWhenDisabled` is not
  exposed by the twin).
- **`className`.** Merged after the toggle classes; the DS dropped it (MIGRATION #2).
- **In a lab `Toolbar` (lab only).** It joins the toolbar's one tab stop and arrows through the
  primitive's `scope`; outside one (or portalled out of one) it is its own tab stop, as the DS.
- **`as`.** Typed as in the DS (`'button'` only) and ignored: the element is always a `button`.

## Migration from `components/ToggleButton`

See `MIGRATION.md` → `toggle-button-api`.
