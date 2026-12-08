# Lab Button — API sketch

DS `Button` and `ButtonBase` on the behaviors `button` primitive (`ButtonRoot`, ported from UI SDK at
`c0159a7b`), styled with `buttonBasePartRecipe` and `buttonPartRecipe`: the DS `buttonBaseVariants`
and `buttonVariants` plus the `aria-disabled` / `data-disabled` look a loading button needs. No
Radix `Slot` (the part's `asChild`), no polymorphic `as`.

## Sketch

```tsx
<Button type='button' onClick={save}>Save</Button>          // a Promise from onClick: pending
<Button loading>Save</Button>                               // aria-busy, focus kept
<Button disabled focusableWhenDisabled>Deploy</Button>      // for a tooltip that says why
<Button asChild><a href='/docs'>Docs</a></Button>           // was as='a'
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Button`, `ButtonBase` | `button` (or the `asChild` child) | `button` | the consumer's | `button` root |

## Props

The DS props without `as`, plus `focusableWhenDisabled`.

- **`type` (twin opt-out).** The primitive's default is `button` (UI SDK); the twin passes
  `type ?? 'submit'`, so a Button in a form submits it, as in the DS.
- **`loading`.** The primitive's `pending`: `aria-busy` and `aria-disabled`, not native `disabled`,
  so a button that starts loading keeps focus; presses are refused. `data-loading` and the Loader
  over the hidden label stay. Nothing is announced (the primitive announces only its own Promise).
- **`disabled`** stays native (K4); `focusableWhenDisabled` is opt-in.
- **`onClick`** is the press's action: it never runs while disabled or pending, and a returned
  Promise makes the button pending until it settles.
- **No `data-state`**: a tooltip or menu trigger it sits under (`asChild`) writes its own, which the
  ghost recipe's `data-[state=open]` reads.

## Migration from `components/Button`

`MIGRATION.md` → `button-api`: `as` → `asChild`; `loading` no longer natively disabled; `onClick`
refused while disabled or pending.
