# Lab Link — API sketch

DS `Link` on the behaviors `button` primitive: `ButtonRoot asChild` on its `<a>`, styled with the DS
`linkVariants` (imported). A link host stays a link (no role, no `type`).

## Sketch

```tsx
<Link href='/docs'>Docs</Link>
<Link href='/docs' disabled>Docs</Link>        // aria-disabled, tabindex -1, doesn't navigate
<Link asChild><RouterLink to='/docs'>Docs</RouterLink></Link>
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Link` | `a` (or the `asChild` child) | `button` | the consumer's | `button` root |

## Props

The DS `LinkProps`, unchanged; `type` is the look variant, never passed to the primitive. `onClick`
is the press's action (refused while disabled; a Promise makes the link pending).

## Migration from `components/Link`

`MIGRATION.md` → `link-api`: a disabled link no longer navigates; an `<a>` without `href` is a
button with a tab stop.

