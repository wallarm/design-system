# Lab Avatar — API sketch

DS `Avatar` on the behaviors `avatar` primitive (UI SDK's image watcher with Zag's status rules,
R122), styled with the DS classes (`components/Avatar/classes.ts`, imported; Ark-free). The root is
this folder's own element (`span`, `button` or the `asChild` child through the behaviors `Slot`)
inside the kernel `AvatarRoot`, which renders none (`root: null`), so an incoming `data-slot` wins
as in the DS (NavRail, the FileUpload trigger and its `self-start` CSS). `AvatarContent`,
`AvatarOverlay` and `AgentItem` are the DS files, re-exported (Ark-free). `AvatarName` and
`AvatarDescription` sit on the lab `OverflowTooltip`. No Ark/Zag type or import.

## Sketch

```tsx
<Avatar size='md' data-testid='me' onStatusChange={({ status }) => track(status)}>
  <AvatarImage src={user.photo} />
  <AvatarFallback name={user.name} />
  <AvatarContent>
    <AvatarName>{user.name}</AvatarName>
    <AvatarDescription>{user.email}</AvatarDescription>
  </AvatarContent>
</Avatar>

<FileUpload accept='image/png' value={files} onValueChange={setFiles}>
  <FileUploadTrigger asChild>
    <Avatar as='button' aria-label='Change avatar'>
      <AvatarImage src={preview ?? stored} />
      <AvatarFallback />
      <AvatarOverlay />
    </Avatar>
  </FileUploadTrigger>
</FileUpload>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `Avatar` | `span`, `button` (`as`) or the `asChild` child | `avatar`, unless one is passed in | the consumer's; the base for its parts | `AvatarRoot` (no element) |
| `AvatarImage` | `img`, `hidden` + `data-state` until loaded | `avatar-image` | `{id}--image` | `AvatarImage` |
| `AvatarFallback` | `span aria-hidden`, `hidden` + `data-state` once loaded | `avatar-fallback` | `{id}--fallback` | `AvatarFallback` |
| `AvatarContent` (DS file) | `span` | `avatar-content` | `{id}--content` | none |
| `AvatarName` / `AvatarDescription` | `span` in the lab `OverflowTooltip` (the name without it on a HoverCard trigger side) | `avatar-name` / `-description` | `{id}--name` / `--description` | none |
| `AvatarOverlay` (DS file) | `span aria-hidden` | `avatar-overlay` | `{id}--overlay` | none |
| `AgentItem` (DS file) | `span` | `agent-item` | the consumer's | none |

Exports equal the DS `index.ts`: the parts above with their `*Props`, `AgentItemSize` and
`AvatarStatusChangeDetails` (`{ status: 'loaded' | 'error' }`).

## Props (R115)

The DS props and defaults, verbatim: `size` (`'lg'`), `as` (`'span'`), `asChild`, the button
attributes (`disabled`, `type`, `name`, `value`, `form`) only on a `button` root or the `asChild`
child, `role="img"` only on a labelled standalone plate, the root `id` as given. `AvatarImage` takes
no `id` (the DS type; nothing needs the restriction any more, so it could open later).

```ts
onStatusChange?(details: { status: 'loaded' | 'error'; reason: 'image-load' | 'image-error' }): void;
```

A handler typed with the DS details (`{ status }`) still fits. Status rules (Zag's): it starts
`loading`; an image with no `src` reports `error` at mount; a `src`/`srcset` change goes back to
`loading` (the fallback shows) and checks again at once; one callback per change into `loaded` or
`error`, none on a repeat; removing `AvatarImage` shows the fallback with no callback.

## Migration from `components/Avatar`

| DS | Lab |
| --- | --- |
| `import { … } from '…/components/Avatar'` | the same names from the lab `Avatar` |
| `onStatusChange({ status })` | unchanged; the details gain `reason` |

Everything else is an import change.

## Differences and oracle limits

- **D3 `asChild` merge order (named).** Ark's `asChild` lets the child's own props win; the
  behaviors `Slot` lets the Avatar's win (except `id`, `data-testid` and author-owned attributes such
  as `aria-label`). It differs only when both the Avatar and its child set `data-slot`, `type` or
  `role`: `<Avatar asChild type='button'><button type='submit' data-slot='own'>` gives
  `type="button" data-slot="avatar"` (the DS gives `submit` / `own`). No DS caller does this; an
  incoming `data-slot` on the Avatar itself still wins, as the DS.
- **D6 `loading='lazy'` under `hidden` (copied).** The image is `hidden` (`display: none`) until it
  loads, so a lazy image never starts loading in Chromium. The same in the DS; no caller passes
  `loading='lazy'`.
- **Dropped Zag markup (D4, D5).** `dir="ltr"` on the root, image and fallback (the lab inherits the
  page direction), `data-scope` / `data-part`, and the `avatar:…` / `:image` / `:fallback` ids. No DS
  CSS reads them. An `Avatar` with no `id` has none.
- **Inherited from the lab FileUpload / Tooltip.** As a `FileUploadTrigger asChild` child the button
  gets the lab trigger's kernel id (`…-trigger`, not Zag's `file:…:trigger`), and a consumer `id` on
  `FileUploadTrigger` hits the lab FileUpload's kernel id guard (the DS lets it land). Under a lab
  `TooltipTrigger asChild` the button has no id (the lab tooltip links by `aria-describedby` only).
- **U7 OverflowTooltip opens on the first hover (fixed, lab OverflowTooltip).** The DS name and
  description tooltips need a pointer nudge after entering; the lab's open on the first hover, with
  the same delay, position and text.
