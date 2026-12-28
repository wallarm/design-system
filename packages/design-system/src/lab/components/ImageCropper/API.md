# Lab ImageCropper — API sketch

DS `ImageCropper` on the behaviors `imageCropper` primitive (UI SDK's frame-mode state and
lifecycle, Zag's numbers and ARIA, step 12), styled with the DS class strings copied verbatim.
`ImageCropperGrid` is the DS file, re-exported (Ark-free; it moves here at the swap). `cropImage`
is the kernel export. No Ark/Zag type or import; `@radix-ui/react-compose-refs` is gone (the kernel
parts merge refs).

## Sketch

```tsx
const [zoom, setZoom] = useState(1);
const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
const handleZoom = (next: number) => setZoom(next);
const handleSlider = ([next]: number[]) => {
  if (next !== undefined) setZoom(next);
};
const handleCrop = (next: ImageCropperCrop | null) => setCrop(next);
const handleSave = async () => {
  if (!crop) return;
  const blob = await cropImage(file, crop, { width: 512, height: 512, type: 'image/webp', quality: 0.9 });
  if (blob) upload(blob);
};

<ImageCropper aspectRatio={1} minZoom={1} maxZoom={3} zoom={zoom} onZoomChange={handleZoom} onCropChange={handleCrop}>
  <ImageCropperViewport className='w-[100px] rounded-[32px]'>
    <ImageCropperImage src={previewUrl} alt='Avatar preview' />
    <ImageCropperSelection aria-label='Position avatar'>
      <ImageCropperGrid />
    </ImageCropperSelection>
  </ImageCropperViewport>
  <Slider value={[zoom]} min={1} max={3} step={0.1} disabled={!crop} onValueChange={handleSlider}>
    <SliderControl>
      <SliderThumb aria-label='Zoom avatar' />
    </SliderControl>
  </Slider>
  <Button disabled={!crop} onClick={handleSave}>Save</Button>
</ImageCropper>
```

## Parts

| Part | Element | `data-slot` | Test id (cascade) | Kernel part |
| --- | --- | --- | --- | --- |
| `ImageCropper` | `div[role=group]` | `image-cropper` | the consumer's; the base | `ImageCropperRoot` |
| `ImageCropperViewport` | the frame `div` (`className`, `style`) | `image-cropper-frame` | `{id}--frame` (no own test id) | `ImageCropperFrame` |
| | the viewport `div` inside it (`ref`, `id`, the rest) | `image-cropper-viewport` | `{id}--viewport` | `ImageCropperViewport` |
| `ImageCropperImage` | `img` | `image-cropper-image` | `{id}--image` | `ImageCropperImage` |
| `ImageCropperSelection` | `div[role=slider]` | `image-cropper-selection` | `{id}--selection` | `ImageCropperSelection` |
| `ImageCropperGrid` (DS file) | `div aria-hidden` | `image-cropper-grid` | `{id}--grid` | none |

Exports: `ImageCropper`, `ImageCropperViewport`, `ImageCropperImage`, `ImageCropperSelection`,
`ImageCropperGrid`, `cropImage`, their `*Props`, and the types `ImageCropperCrop`,
`ImageCropperZoomChangeDetails` / `…Reason`, `ImageCropperCropChangeDetails` / `…Reason` and
`CropImageOptions`. No context, render prop, hook or `ids` (conventions §11, §12): the part-id
registry is a lab-private context.

## Props (R184)

```ts
type ImageCropperCrop = { x: number; y: number; width: number; height: number }; // source px, floats
type ImageCropperZoomChangeReason = ImageCropperZoomReason;   // 'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative'
type ImageCropperZoomChangeDetails = ChangeDetails<ImageCropperZoomChangeReason>; // cancelable, kernel object as is
type ImageCropperCropChangeReason = ImageCropperCropReason;
  // | 'image-load' | 'image-error' | 'drag' | 'pinch' | 'wheel'
  // | 'step-key' | 'zoom-key' | 'zoom-input' | 'aspect-ratio-change' | 'imperative'
type ImageCropperCropChangeDetails = { reason: ImageCropperCropChangeReason; event?: Event }; // notification

interface ImageCropperProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>, TestableProps {
  aspectRatio?: number;   // default 1; finite > 0, else RangeError (replaces outputSize)
  zoom?: number;          // clamped into [minZoom, maxZoom]; non-finite throws (DS)
  defaultZoom?: number;   // default 1, clamped
  minZoom?: number;       // default 1, at least 1
  maxZoom?: number;       // default 5; 1 <= minZoom <= maxZoom, else RangeError (DS)
  onZoomChange?: (zoom: number, details: ImageCropperZoomChangeDetails) => void;
  onCropChange?: (crop: ImageCropperCrop | null, details: ImageCropperCropChangeDetails) => void;
  ref?: Ref<HTMLDivElement>;
}
interface ImageCropperViewportProps extends HTMLAttributes<HTMLDivElement>, TestableProps { ref?: Ref<HTMLDivElement> }
interface ImageCropperImageProps extends ImgHTMLAttributes<HTMLImageElement>, TestableProps { ref?: Ref<HTMLImageElement> }
interface ImageCropperSelectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps { ref?: Ref<HTMLDivElement> }

cropImage(source: HTMLImageElement | Blob | string, crop: ImageCropperCrop, options?: CropImageOptions): Promise<Blob | null>
type CropImageOptions = { width?: number; height?: number; type?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number };
```

- **Zoom.** The §1 triad. A request (wheel, pinch, `+`/`-`, a source change) asks
  `onZoomChange(zoom, details)`; `details.cancel()`, or a controlled owner that does not take the
  value, moves nothing: zoom and position stay (R185). An accepted wheel or pinch keeps its pointer
  anchor, also for several events before one commit. Any other new controlled value re-scales
  about the crop centre (crop reason `zoom-input`). `onZoomChange` never fires on mount.
- **Crop.** `onCropChange` is the only way to read the crop (no getter on the lab surface). It
  fires `null` when the image goes (a source change, `image-load`; a failure, `image-error`), the
  centred crop once per loaded source (`image-load`), and the moved crop for a pan, a nudge, a
  zoom or an aspect change. `crop !== null` replaces `api.ready` for a Save button. Never for a
  resize (OB-IC7).
- **Export.** `cropImage` (kernel, R189) cuts the emitted crop out of an `<img>`, a `Blob`/`File`
  or a URL (both decode through an `<img>`, so the coordinates match the preview) at an exact
  `width` × `height` (default: the crop size rounded, at least 1 px), `high` smoothing, PNG 0.92 by
  default, and resolves `null` on any failure. A `RangeError` for a non-integer output size.
- **Readiness.** `aria-busy`, the selection `tabIndex` and `aria-disabled` key on the kernel ready
  state (loaded + measured), as DS.

## Ids, test ids and analytics (conventions §11, R199)

- `ref` and rest props land on the viewport, the `<img>` and the selection; the Viewport's
  `className` and `style` on the frame (spec §4 row 6: DS put `style` on the inner viewport).
- The test-id cascade is the DS one (`--frame`, `--viewport`, `--image`, `--selection`, `--grid`;
  an own test id wins except on the frame); nothing is derived without a root test id.
- The root `id` is used verbatim and seeds `${id}-viewport` / `${id}-selection`; without one the
  kernel `useId()` ids stand. A part `id` on the Viewport or the Selection wins for that part: the
  part registers it with the root (a lab-private context, DS `useImageCropperPartId`) and does not
  pass it to the kernel part, so the root's `aria-controls` always names the ids the parts carry.
  The image `id` passes through (the image slot emits none).

## Differs from DS

Task 0 (`2026-12-02-behaviors-lab-step12-measurements.md`, "Oracle baseline") reproduced or
code-verified every id; none was dropped.

| Id | Lab | Task 0 verdict |
| --- | --- | --- |
| OB-IC1 | fixed: `data-panning` on the viewport too, so `cursor-grabbing` shows while panning | reproduced |
| OB-IC2 | fixed: no `data-disabled` on the viewport or the selection; `aria-disabled` while not ready kept | reproduced (Task 8 attribute dump: DS viewport and selection carry `data-disabled` when ready) |
| OB-IC3 | fixed: a `deltaY === 0` wheel is ignored (still prevented) | reproduced |
| OB-IC4 | fixed: Ctrl / Meta / Alt + `+`/`-` pass through to the browser | reproduced |
| OB-IC5 | fixed: the pinch anchor reads the live viewport rect | code-verified (no DS pinch reachable) |
| OB-IC6 | fixed: `pointercancel` ends the pan where it is | reproduced |
| OB-IC7 | fixed: a frame resize keeps zoom and crop (source px); an aspect change re-centres at the same zoom, once (`aspect-ratio-change`) | reproduced |
| OB-IC8 | fixed: the crop (export rect) is exact geometry, not rounded `offsetWidth` | reproduced (DS = the rounded rect, diff 0) |
| OB-IC9 | fixed: a consumer `onKeyDown` / `onPointerDown` runs first and `preventDefault` vetoes the built-in (a press: both focus and pan, R197) | code-read (`@zag-js/core` `mergeProps` order) |
| OB-IC10 | fixed: no root `aria-live` | reproduced (Task 8 attribute dump: DS root `aria-live="polite"`) |
| OB-IC11 | fixed: a source change asks for `clamp(defaultZoom)` (`image-load`), at the change, before load | controlled half code-verified (`machine.mjs:665-671`); timing reproduced |
| OB-IC12 | copied: the frame is measured with `getBoundingClientRect` (ancestor `transform: scale` unsupported) | copied (R192) |
| OB-IC13 | copied: ±0.1 per wheel event, whatever `deltaY` (trackpads race); the user's call after the swap (R190) | copied |
| OB-IC14 | fixed: arrows follow the DOM direction (RTL swaps them); no root `dir`, children inherit the page direction | reproduced |
| OB-IC15 | fixed: a second pointer on the viewport pinches with Zag's curve; the wheel and keys work during a pan (the pan rebases). Named limit: a second finger that lands outside the viewport does not pinch, and the remaining finger does not pan after a pinch (DS does not pan either after a real lift: Task 8 corrected Task 0's CDP reading) | reproduced |
| OB-IC16 | fixed: the root says `Image cropper preview loading` whenever not ready (swap, error) | reproduced |

Other named differences (kernel rulings of Tasks 1–5, carried here so none is unnamed):

- **T3-R5 (source-change timing).** The kernel sees a `src` change in its MutationObserver, one
  microtask after the commit (DS: a layout effect in the commit). Still before paint and before
  any load or error event; the `null` crop and the reset zoom request land then.
- **T4 (selection press before ready).** A press on the selection before the image is ready is not
  prevented (Zag's fixed-mode selection always prevents). No visible effect.
- **T1 (default export size).** `cropImage` without `width` / `height` exports
  `max(1, round(crop size))` (UI SDK `outputSize`), so a sub-pixel crop never throws.
- **T8-R1 (wheel burst before one commit).** Three wheel events in one task on the controlled
  story: the lab compounds them (1.5 → 1.8, the anchor held), as the spec's transaction asks (R185);
  DS applies one (1.6), because Zag reads the controlled prop until the commit. Separate frames
  are equal on both sides.
- **T8-R2 (no `src`).** An `<img>` with no `src` (or `srcset`) is `error` (the avatar `imageStatus`
  rule the spec reuses), with one `onCropChange(null, { reason: 'image-error' })`; DS stays
  `loading` until a source arrives. A later `src` loads normally on both sides.
- **Before ready.** The viewport and the selection get their inline size only once ready (kernel
  paint); DS sizes them from `outputSize` while loading. The image is transparent and inert while loading in
  both, so nothing visible differs; the selection ARIA shows the DS loading fallback (`now 0`,
  `max 0`, `X 0, Y 0`), at any zoom (DS derives other 0s from `outputSize` at a zoom other than 1).

## Rulings (step 12)

- **R184** Public API: the `zoom` triad (with details) + an `onCropChange` notification +
  `cropImage`, replacing `ImageCropperContext`; `outputSize` → `aspectRatio`. A `crop` triad is
  additive later.
- **R185** Controlled zoom keeps DS's transaction natively: a request waits for the commit after it
  (an accepted value lands with its anchor; a rejected or cancelled one moves nothing; any other
  controlled change re-centres with `zoom-input`). No timer.
- **R186** The state is in source px, `zoom` stored exactly, crop size `fullCrop/zoom`, never
  rounded; the viewport-px paint is derived and pixel-identical to Zag's.
- **R187** One pointer map on Pointer Events with Zag's numbers; the pan follows the document with
  no capture; the pinch uses Zag's `clamp(scale, 0.5, 2)^2` curve, clamped once per move.
- **R188** Reason spellings: zoom `wheel`, `pinch`, `zoom-key`, `image-load`; crop `image-load`,
  `image-error`, `drag`, `pinch`, `wheel`, `step-key`, `zoom-key`, `zoom-input`,
  `aspect-ratio-change`. No `resize`; `imperative` is an agent's `setZoom` / `setCrop`.
- **R189** `cropImage` is kernel, takes an `<img>`, a `Blob` or a URL, returns `Blob | null`.
- **R190** Wheel parity ±0.1 per event (OB-IC13 copied); `deltaY === 0` ignored (OB-IC3).
- **R191** Each named fix was probed (or code-verified) before it was kept.
- **R192** No root `aria-live`, no root CSS variables; the root `aria-description`,
  `aria-roledescription`, `aria-label` and `aria-controls` kept; frame measured as DS (OB-IC12).
- **R193** Stories: the five DS names and test ids, named handlers, no wrapper.
- **R194** Ported UI SDK code carries the header and a `THIRD_PARTY_NOTICES.md` line; Zag numbers
  are cited, not copied.
- **R195** The transaction runs in an `onOptions` listener, once per commit, never in `sync`.
- **R196** "`onCropChange` is a load notification, like Avatar `onStatusChange`: it fires once per
  loaded src, including inside the mount commit for a cached image (the ref-time `bind` sees it
  complete), and never for a resize. That is a named exception to conventions §1 "never fire on
  mount": the crop is the consumer's only way to learn it, since there is no getter on the lab
  surface. `onZoomChange` keeps the rule (the first src requests no zoom)."
- **R197** Press routing: the pan is the viewport's `pointerdown`; the selection's only focuses; a
  consumer `onPointerDown` that prevents on either skips both.
- **R198** Zag's static inline styles (`overflow`, `touch-action`, `user-select`, `position`,
  `pointer-events`, `will-change`, `visibility` before measuring) are kernel slot styles; the lab
  adds no stand-in classes.
- **R199** Part ids: registered part id > id seeded from the root `id` > kernel `useId()`; the
  Viewport and the Selection never pass an `id` to the kernel part.
