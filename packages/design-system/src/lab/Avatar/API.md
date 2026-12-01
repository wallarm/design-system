# Lab Avatar — API sketch

DS `Avatar` on the behaviors `avatar` primitive (UI SDK's image watcher with Zag's status rules,
R122), styled with the DS classes (`components/Avatar/classes.ts`, imported; Ark-free). The root is
this folder's own element (`span`, or the `asChild` child through the behaviors `Slot`)
inside the kernel `AvatarRoot`, which renders none (`root: null`), so an incoming `data-slot` wins
as in the DS (NavRail, the FileUpload trigger and its `self-start` CSS). `AvatarContent`,
`AvatarOverlay` and `AgentItem` are the DS files, re-exported (Ark-free). `AvatarName` and
`AvatarDescription` sit on the lab `OverflowTooltip`. No Ark/Zag type or import.

## Sketch

```tsx
<Avatar size='md' data-testid='me' onStatusChange={status => track(status)}>
  <AvatarImage src={user.photo} />
  <AvatarFallback name={user.name} />
  <AvatarContent>
    <AvatarName>{user.name}</AvatarName>
    <AvatarDescription>{user.email}</AvatarDescription>
  </AvatarContent>
</Avatar>

<FileUpload accept='image/png' value={files} onValueChange={setFiles}>
  <FileUploadTrigger asChild>
    <Avatar asChild ref={avatarRef} aria-label='Change avatar' aria-busy={busy}>
      <button type='button'>
        <AvatarImage src={preview ?? stored} />
        <AvatarFallback />
        <AvatarOverlay visible={busy} />
      </button>
    </Avatar>
  </FileUploadTrigger>
</FileUpload>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `Avatar` | `span`, or the `asChild` child | `avatar`, unless one is passed in | the consumer's; the base for its parts | `AvatarRoot` (no element) |
| `AvatarImage` | `img`, `hidden` + `data-state` until loaded | `avatar-image` | `{id}--image` | `AvatarImage` |
| `AvatarFallback` | `span aria-hidden`, `hidden` + `data-state` once loaded | `avatar-fallback` | `{id}--fallback` | `AvatarFallback` |
| `AvatarContent` (DS file) | `span` | `avatar-content` | `{id}--content` | none |
| `AvatarName` / `AvatarDescription` | `span` in the lab `OverflowTooltip` (the name without it on a HoverCard trigger side) | `avatar-name` / `-description` | `{id}--name` / `--description` | none |
| `AvatarOverlay` (DS file) | `span aria-hidden` | `avatar-overlay` | `{id}--overlay` | none |
| `AgentItem` (DS file) | `span` | `agent-item` | the consumer's | none |

Exports: the DS value names (the parts above), their `*Props`, `AgentItemSize`, and the types
`AvatarSize`, `AvatarStatus`, `AvatarStatusChangeReason` and `AvatarStatusChangeDetails` (new
shape). No hooks, context, `ids` or `dir`; `AvatarSizeProvider` / `useAvatarSize` stay internal.

## Props (step 9b, R139)

```ts
type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
type AvatarStatus = 'loading' | 'loaded' | 'error';     // the callback reports only loaded | error
type AvatarStatusChangeReason = 'image-load' | 'image-error';
interface AvatarStatusChangeDetails {
  reason: AvatarStatusChangeReason;
  event?: Event;               // img load/error event; undefined when known at bind (cached, no src)
}
interface AvatarProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;      // the span, or the asChild child
  size?: AvatarSize;           // 'lg'
  asChild?: boolean;           // false; the only polymorphism
  onStatusChange?: (status: Exclude<AvatarStatus, 'loading'>, details: AvatarStatusChangeDetails) => void;
}
interface AvatarImageProps extends ImgHTMLAttributes<HTMLImageElement> { ref?: Ref<HTMLImageElement> }
```

`AvatarFallback`, `AvatarContent`, `AvatarName`, `AvatarDescription`, `AvatarOverlay` and
`AgentItem` keep the DS props. `AvatarImage` now takes an `id`, which lands on the `<img>` (the
kernel binds the image by element, not by id); `alt` defaults to `''`.

- **Notification details.** Status is read-only state, so the details are a fresh
  `{ reason, event }` built by the lab, never the kernel's `ChangeDetails`: no `cancel()` /
  `canceled`, and no handler can keep a loaded photo hidden (API conventions §2).
- **Status rules (Zag's).** It starts `loading`; an image with no `src` reports `error` at bind; a
  `src`/`srcset` change goes back to `loading` (the fallback shows) and checks again at once; one
  callback per change into `loaded` or `error`, none for `loading`, on a repeat, or when
  `AvatarImage` unmounts (the fallback then shows with no callback).
- **Role.** `role ?? (aria-label && !asChild && !hasContent ? 'img' : undefined)`: a labelled
  standalone plate is an image; an `asChild` root keeps its own role; a user item (with
  `AvatarContent`) gets none, so its visible name stays readable.
- **Button attributes.** `as` and the typed `disabled` / `type` / `name` / `value` / `form` are gone:
  a button root is `asChild` + `<button type='button'>`, and the child types its own attributes.
  Untyped ones still arrive at runtime (`FileUploadTrigger asChild` passes `disabled`): a span root
  drops them, the `asChild` child gets them (`type` only when given).
- **`data-slot`.** `avatar` goes before the spread, so an incoming one wins (NavRail,
  FileUploadTrigger). Test ids, analytics and `ref` land on the root (the `<button>` under
  `asChild`, the real interactive node).

## Migration from `components/Avatar` (`avatar-api`)

| # | Before → after | Codemod |
| --- | --- | --- |
| B1 | `onStatusChange={({ status }) => f(status)}` → `onStatusChange={status => f(status)}` | yes: inline or same-file handler; report imported handlers, pass-on, spreads |
| B2 | `<Avatar as="button" …>{kids}</Avatar>` → `<Avatar asChild …><button type="button">{kids}</button></Avatar>` | yes for literals; report dynamic `as` and spreads |
| B3 | typed button attributes on the root → on the child | yes (part of B2); report a non-JSX child |
| B4 | `AvatarStatusChangeDetails = { status }` → `{ reason, event? }` | yes through B1; report leftovers |

Additive (no migration): the new type exports, `AvatarImage id`, `details.event`, the dropped Zag
markup. See `../MIGRATION.md` for the rules and the swap-time edits.

## Differences and oracle limits

- **D3 `asChild` merge order (named).** Ark's `asChild` lets the child's own props win; the
  behaviors `Slot` lets the Avatar's win (except `id`, `data-testid` and author-owned attributes such
  as `aria-label`). It differs only when both the Avatar and its child set `data-slot`, `type` or
  `role`: `<Avatar asChild type='button'><button type='submit' data-slot='own'>` gives
  `type="button" data-slot="avatar"` (the DS gives `submit` / `own`). No DS caller does this, and
  since step 9b `type` is untyped on the Avatar (it reaches it only from an untyped spread); an
  incoming `data-slot` on the Avatar itself still wins, as the DS.
- **`size={null}` (type only).** The DS `size` is cva's `VariantProps` (it admits `null`, which
  drops the root size class); the lab types `size?: AvatarSize`. 0 known uses; `tsc` flags any.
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
