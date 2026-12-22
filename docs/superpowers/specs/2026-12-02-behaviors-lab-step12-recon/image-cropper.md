# Step 12 recon: ImageCropper

Read-only recon. Path abbreviations:

- `DS/` = `packages/design-system/src/components/ImageCropper/`
- `Z/` = `node_modules/.pnpm/@zag-js+image-cropper@1.43.3/node_modules/@zag-js/image-cropper/dist/`
- `ARK/` = `node_modules/.pnpm/@ark-ui+react@5.39.2_.../node_modules/@ark-ui/react/dist/components/image-cropper/`
- `UISDK/` = `<scratchpad>/uisdk/packages/core/src/`
- `CF/` = `~/Projects/wallarm/core-frontend/apps/host/src/features/profile/components/AboutSection/AvatarRow/AvatarCropDialog/`

## 0. Summary

DS ImageCropper uses only Zag's **fixed crop area** mode (`DS/ImageCropper.tsx:55`
`fixedCropArea: true`). The frame stays still, and the image pans and zooms under it. It has no
resize handles, no Zag Grid part, no rotation and no flip. That leaves a small, well-bounded
behavior: cover geometry, zoom about a point, a fixed-mode offset clamp, pan by pointer and keys,
wheel, two-finger pinch, and a canvas export. The DS already holds the Ark-free half:
`DS/lib/geometry.ts` and `DS/lib/exportCrop.ts` import nothing from Ark, and the twin should reuse
them as they are (precedent: lab NumberInput imports `components/NumberInput/classes`).

There is one consumer, core-frontend `AvatarCropDialog`. It is built on the render prop
`ImageCropperContext` and `ImageCropperApi`, which API_CONVENTIONS §12 forbids. That is the main
break.

## 1. DS contract (the oracle)

### 1.1 Parts, DOM, exports

`DS/index.ts:1-9` exports `ImageCropper`, `ImageCropperContext`, `ImageCropperGrid`,
`ImageCropperImage`, `ImageCropperSelection` and `ImageCropperViewport`, plus the types
`ImageCropperApi`, `ImageCropperExportOptions` and `ImageCropperSize`.

Rendered tree:

```
div[data-slot=image-cropper]             root (Ark RootProvider + Zag root props)   testid {id}
  div[data-slot=image-cropper-frame]     ImageCropperViewport's outer frame          testid {id}--frame
    div[data-slot=image-cropper-viewport]  Ark Viewport (ref + rest props land here) testid {id}--viewport
      img[data-slot=image-cropper-image]   Ark Image                                 testid {id}--image
      div[data-slot=image-cropper-selection] Ark Selection (keyboard target)         testid {id}--selection
        div[data-slot=image-cropper-grid]  DS-own rule-of-thirds (NOT Ark Grid)      testid {id}--grid
  ...children (ImageCropperContext render prop → Slider, Buttons)
```

| Part | Look (classes) | Cite |
| --- | --- | --- |
| root | `flex min-w-0 flex-col items-center gap-24` + className | `DS/ImageCropper.tsx:125` |
| frame | `relative w-[240px] max-w-full overflow-hidden rounded-12 bg-bg-surface-2` + **className**; inline `aspectRatio: outputSize.w/h` | `DS/ImageCropperViewport.tsx:44-51` |
| viewport | `absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing`; inline `width/height` = cover size, merged with the consumer's **style** | `DS/ImageCropperViewport.tsx:58-63` |
| image | `block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible` + className | `DS/ImageCropperImage.tsx:57-60` |
| selection | `outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary` + className | `DS/ImageCropperSelection.tsx:46-49` |
| grid | `pointer-events-none absolute inset-0`, 4 spans at 1/3 and 2/3, `border-border-primary/60`, `aria-hidden` | `DS/ImageCropperGrid.tsx:21-30` |

Inline styles from Zag (merged by Zag `mergeProps`: handlers chained Zag first, then the consumer;
className and style merged; for any other key a defined consumer value wins; see
`@zag-js/core/dist/merge-props.mjs`):

- root: `--crop-width/height/x/y` (px), `--image-zoom`, `--image-rotation`,
  `--image-offset-x/y` (px) (`Z/image-cropper.connect.mjs:171-180`). The DS unit test reads
  `--crop-x` and `--image-zoom` (`DS/ImageCropper.test.tsx:71,214`).
- viewport: `position:relative; overflow:hidden; touch-action:none; user-select:none`
  (`connect:189-194`). `relative` loses to `absolute!`.
- image: `pointer-events:none; user-select:none; object-fit:fill;
  transform:matrix(z,0,0,z,ox,oy); transform-origin:center; will-change:transform`
  (`connect:229-236`; matrix from `Z/utils/transform.mjs:3-21`).
- selection: `position:absolute; top/left/width/height: var(--crop-*); touch-action:none;
  visibility:hidden until measured` (`connect:263-270`).

### 1.2 Root props and defaults (`DS/ImageCropper.tsx:10-20,23-31`)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `outputSize` | `{width,height}` positive safe ints | required | Sets the frame aspect and the export size. Throws `RangeError` otherwise (`DS/lib/geometry.ts:12-16`) |
| `zoom` | number | — | Controlled. Clamped to [min,max]; non-finite throws (`:48-52`) |
| `defaultZoom` | number | 1 | Clamped (`:66`) |
| `minZoom` | number ≥ 1 | 1 | Throws unless `1 <= minZoom <= maxZoom`, both finite (`:37-39`) |
| `maxZoom` | number | 5 | Stories use 4, the consumer 3 |
| `onZoomChange` | `(zoom: number) => void` | — | Bare number (`:67`) |
| `ref`, `id`, `className`, `data-testid`, rest | HTML div | — | The root `id` becomes Ark `ids.root`, so the root id is `id ?? image-cropper:<useId>` (`Z/image-cropper.dom.mjs:2`) |

Fixed Zag props: `aspectRatio = w/h`, `min/maxWidth = min/maxHeight = measured frame size`, a
custom `selectionInstructions` (`:54-71`). Zag defaults that apply here: `zoomStep 0.1`,
`zoomSensitivity 2`, `nudgeStep 1 / Shift 10 / Ctrl|Meta 50`, `cropShape "rectangle"`
(`Z/image-cropper.machine.mjs:37-58`).

### 1.3 Geometry (`DS/lib/geometry.ts:19-30`)

- `scale = max(frame.w/src.w, frame.h/src.h)`. The viewport is `src * scale`, which covers the
  frame at the source aspect, centered in the frame (`absolute` + translate).
- The crop (the selection box, in viewport px) is the frame, centered:
  `x = (vw - fw)/2, y = (vh - fh)/2`. Zag reaches the same answer through `setDefaultCrop`
  (`machine:273-328`): `computeDefaultCropDimensions` fixed branch (`Z/utils/crop.mjs:509-537`),
  clamped to min = max = frame, then `centerRect`.
- The image fills the viewport (`size-full`) and is transformed by `matrix(zoom,0,0,zoom,ox,oy)`
  about its center.
- Source rect of the crop (the formula the DS uses for ARIA, `DS/ImageCropper.tsx:104-117`):
  `s = src.w / vw`, `cropW = fw*s/zoom`, `cropH = fh*s/zoom`,
  `srcX = ((crop.x - ox - vw/2)/zoom + vw/2)*s`, `srcY` likewise.

### 1.4 Zoom (Zag `updateZoom`, `machine:460-532`)

- Anchor `point` in viewport px, default the crop center. `zoomRatio = next/cur`.
  `offset' = (1-ratio)*(point - viewportCenter) + ratio*offset`.
- Zooming out (no panDelta) in fixed mode clamps the offset (`:518-521`). Zooming in does not
  clamp. That is safe, because the anchor always lies inside the crop: the frame clips
  hit-testing.
- `next === cur` with a panDelta (a pinch with no scale change) pans only. `next === cur` with no
  panDelta is a no-op, and no callback fires.
- **Wheel** (`machine:725-739`): a non-passive listener on the viewport. It always calls
  `preventDefault` (the page never scrolls over the cropper, even before load). Each event is
  exactly ±`zoomStep` 0.1 whatever its size. Direction: `Math.sign(deltaY) < 0 ? +1 : -1`
  (`:486`), so a `deltaY` of 0 zooms out (see OB-IC3). The anchor is the pointer, relative to a
  **live** `viewport.getBoundingClientRect()`. Ctrl/⌘ are not checked, so a trackpad pinch
  (ctrl+wheel) steps 0.1 per event.
- **Keys** on the selection (`connect:280-293`): `+` / `=` zoom in, `-` / `_` zoom out, step 0.1,
  anchored at the crop center, `preventDefault`. Modifiers are not checked (see OB-IC4).
- **Pinch** (`machine:540-577`, touch listeners `:740-777`): `touchstart` / `touchmove` with ≥ 2
  touches call `preventDefault`. PINCH_START ends a running pan (sends POINTER_UP). Per move:
  `scale = dist/lastDist`; it counts as a zoom only if `|Δdist| > MIN_PINCH_DISTANCE (1)`,
  otherwise `scale = 1`. `zoom' = clamp(cur * clamp(scale,0.5,2)^2, min, max)`
  (sensitivity 2, `:477-484`). The anchor is the midpoint minus the **cached**
  `viewportRect.left/top` (`:551,563`; see OB-IC5). `panDelta` is the midpoint delta, and the
  offset is always clamped when a panDelta is present (`:514-516`). A touch pointer that is
  secondary, or one that arrives while a pinch is active, is ignored for pan
  (`connect:54-59`).
- Controlled zoom: Zag's `zoom` bindable is **uncontrolled**, with only `defaultValue`
  (`machine:93-98`). A prop change is pushed in by the watch → SET_ZOOM (`:158-165`), which
  re-anchors at the crop center. The DS adds a transaction on top (`DS/useCropperMachine.ts:14-43`):
  when the owner rejects a change (does not update `zoom`), both zoom and the pending offset are
  restored in a layout effect, before paint. Echoes are suppressed (`details.zoom ===
  props.zoom`). Tests: `DS/ImageCropper.test.tsx:177-231`; e2e
  `DS/ImageCropper.e2e.ts:250-277`.
- `api.setZoom(v)` ignores a non-finite `v`, clamps, and sends SET_ZOOM, anchored at the center
  (`DS/ImageCropper.tsx:144-147`).

### 1.5 Pan

- **Pointer** (`connect:196-209`, `machine:186-194,388-405,704-723`). A pointerdown on the viewport
  (mouse button 0 only; touch filtered as above) goes to `panning`. Zag then listens on the
  **document**, with no pointer capture, for `pointermove` and `pointerup`:
  `offset = clampOffset(offsetStart + (point - pointerStart))`. Each pointermove updates at once
  (no rAF coalescing). There is no `pointercancel` handling (OB-IC6). The guard `canPan` needs a
  natural size and a measured viewport (`:252-254`).
- The selection's own pointerdown, in fixed mode, only calls `preventDefault`
  (`connect:271-275`). That suppresses compatibility mouse events, so the press does not focus
  natively. The DS restores focus with an `onPointerDownCapture` that focuses the selection with
  `preventScroll` when ready, the button is 0, `isPrimary !== false` and the event is not
  prevented (`DS/ImageCropperSelection.tsx:31-42`). The event bubbles on to the viewport, which
  starts the pan.
- **Keys** (`connect:294-299`, `machine:604-620`): arrows → NUDGE_PAN by 1, Shift 10,
  Ctrl or Meta 50 (`Z/utils/crop.mjs:503-507`). ArrowRight is `+x`, so the image moves right
  (`crop.mjs:484-497`). Alt+arrow returns without `preventDefault`. Arrows are swapped in RTL by
  `getEventKey(event, {dir})`; the DS `dir` comes from Ark's LocaleContext, default `ltr`.
- **Fixed-mode clamp** (`Z/utils/crop.mjs:329-353`, rotation 0): with `aabb = viewport*zoom` and
  `c = viewport/2`, `min = crop.x + crop.w - c.x - aabb.w/2` and `max = crop.x - c.x + aabb.w/2`
  (and the same for y). The image always covers the crop.

### 1.6 Lifecycle, ready, reset

- `ImageCropperImage` publishes `{src, status, natural}` into the root context. It handles cached
  `complete` images synchronously when `currentSrc === src` (`DS/ImageCropperImage.tsx:28-46`),
  and `onLoad` / `onError` chain to the consumer's handlers (`:61-77`).
- The frame is measured by a ResizeObserver plus `getBoundingClientRect`
  (`DS/ImageCropperViewport.tsx:29-41`).
- **Reset** happens in a layout effect when the src changes (at once), and again once measured
  geometry changes. `resetKey` = src, natural size, frame size and aspect
  (`DS/ImageCropper.tsx:74-89`). So a **frame resize (a window resize) resets the user's zoom and
  pan** (OB-IC7). Zag RESET sets zoom → `context.initial('zoom')` (the mount-time
  `zoom ?? defaultZoom`), offset → 0, and re-centers the crop (`machine:665-671`). With controlled
  zoom, the reset fires `onZoomChange(initial)`.
- `ready` (`DS/ImageCropper.tsx:91-101`) means: status loaded, natural size equal to the machine's,
  measured, and the crop centered and frame-sized (within 0.5 px).
- `aria-busy = !ready || undefined` on the root (`:121`). Root `data-state` is
  `loading | loaded | error` (`:124`); image `data-state` likewise, keyed to the current src
  (`DS/ImageCropperImage.tsx:48`).

### 1.7 Export (`DS/ImageCropper.tsx:149-166`, `DS/lib/exportCrop.ts`)

- `getCroppedImage(options?)` returns `null` unless ready, the image is mounted and the src
  matches. It takes the source rect from `ark.getCropData().corners`: the inverse of
  `getNaturalToViewportMatrix` (`Z/utils/transform.mjs:22-81`) over `getImageRect`, which reads
  **`offsetWidth/offsetHeight`, rounded to integers** (`Z/image-cropper.dom.mjs:13-31`; OB-IC8).
  It then calls `exportCrop(img, rect, outputSize, options)`: a canvas sized `outputSize`,
  `imageSmoothingQuality 'high'`, `drawImage` with the fractional source rect, then
  `toBlob(type='image/png', quality=0.92)`. It returns `null` on a tainted canvas, a missing
  context or a canvas size clamp (`DS/lib/exportCrop.ts:10-51`). The result is discarded if the
  image's src changed during encoding (`:165`).
- The output is always rectangular (rounding is visual only, per the story docs,
  `DS/ImageCropper.stories.tsx:25`).

### 1.8 ARIA (merged DS + Zag)

| Element | Attributes | Cite |
| --- | --- | --- |
| root | `role=group`, `aria-roledescription="Image cropper"`, `aria-label="Image cropper"`, `aria-description` = `"Image cropper preview, {zoom.toFixed(2)}x zoom, 0 degrees rotation. Crop positioned at {x}px from the left and {y}px from the top with a size of {w}px by {h}px."` (viewport px, rounded) or `"Image cropper preview loading"`, `aria-live=polite`, `aria-controls="{viewportId} {selectionId}"`, `aria-busy` (DS) | `Z/connect:13-21,150-181` |
| viewport | `role=presentation`, `data-ownedby`, `data-disabled` (always, fixed mode) | `connect:183-195` |
| image | `role=presentation`, `aria-hidden=true`, `alt` (DS default `''`; the consumer's wins), `draggable=false`, `data-ready`, `data-flip-*` | `connect:212-237`, `DS/ImageCropperImage.tsx:16` |
| selection | `role=slider`, `aria-roledescription="2d slider"`, `aria-label` default **'Position image'** (DS), `aria-valuemin=0`, `aria-valuenow` = rounded source X (or Y if the vertical range is larger), `aria-valuemax` = rounded max(h range, v range), `aria-valuetext` = `"Image position X {x}, Y {y} pixels. Zoom {round(zoom*100)}%."`, `aria-description` = `"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom."`, `tabIndex` ready?0:-1, `aria-disabled` when not ready, `data-disabled` **always** (fixed), `data-shape`, `data-measured`, `data-dragging`, `data-panning` | `connect:243-271`, `DS/ImageCropperSelection.tsx:27-30`, `DS/ImageCropper.tsx:138-142,68-71` |
| grid | `aria-hidden=true` | `DS/ImageCropperGrid.tsx:22` |

Root data attributes: `data-scope`/`data-part`, `data-fixed`, `data-shape`, `data-pinch`,
`data-dragging`, `data-panning`, `data-state` (DS). **The only data attribute DS CSS reads is
`data-panning` on the viewport (`DS/ImageCropperViewport.tsx:58`), and Zag never sets it there**:
it sets it on the root and the selection only (OB-IC1). The image's own `data-state` drives
`invisible`.

### 1.9 Test ids, analytics

- Cascade: root `data-testid` → `TestIdProvider`. Slots `frame`, `viewport`, `image`,
  `selection`, `grid` via `useTestId(slot, own)`. An own test id wins, except on the frame, which
  takes no own test id (`DS/ImageCropperViewport.tsx:27-28`). Nothing derived renders without a
  root test id (`DS/ImageCropper.test.tsx:160-175`).
- Analytics: `ref` and rest props go to the root div, the viewport (the pan and wheel target),
  the img and the selection (the keyboard target), tested at `DS/ImageCropper.test.tsx:95-125`.
  className goes to the frame on Viewport, and style to the inner viewport (§4, break #5). There
  is no `ANALYTICS_GAPS.md`. The consumer's `onKeyDown` on the selection runs **after** Zag's, so
  it cannot veto (Zag's own `defaultPrevented` check runs first, `connect:278`).

### 1.10 Stories and e2e (`DS/ImageCropper.stories.tsx`, `DS/ImageCropper.e2e.ts`)

- Stories: Avatar (compact 100px, `rounded-[32px]`, 256²), Landscape (600×300 → 320×180),
  WithFileUpload, Controlled (1.5, lock toggle), Geometry (WIDE_BANDS → 64², replace with
  TALL_BANDS). Fixtures are SVG data URLs (`DS/stories/fixtures.ts`). The stories are
  story-local wrappers (`Example`, inline arrows): the lab story must not copy that pattern
  (no wrappers, no inline arrow callbacks).
- e2e covers: 2 screenshots; exact-pixel export (centered, dragged +40, max zoom dragged past the
  edge, portrait switch); output sizes; recovering from a broken file; aspect kept on a 240px
  viewport; click focuses the selection; Shift+Arrow ×4 pans; aria-valuetext changes; controlled
  keyboard sync (slider 1.5 → 1.6, `+` → 1.7); controlled reject (slider Home, `+`, wheel → no
  change in the image bbox).

### 1.11 Consumers

- **core-frontend** `CF/AvatarCropDialog.tsx:84-88`:
  `<ImageCropper outputSize={{512,512}} minZoom={1} maxZoom={3} className="contents">`
  `<ImageCropperContext>{renderContent}</ImageCropperContext>`. `CF/AvatarCropDialogContent.tsx`
  uses `api.zoom` / `api.setZoom` with the DS Slider (`:39-44,70-80`), `api.ready` (`:79,97`) and
  `api.getCroppedImage({type:'image/webp', quality:0.9})` (`CF/AvatarCropDialog.tsx:49`), and
  wraps the viewport in `<div inert={isSaving}>`. Its test, `CF/AvatarCropDialog.test.tsx`
  (190 lines), drives the real cropper with mocked canvas `toBlob` (`:166`).
- gen-ui excludes ImageCropper (`packages/gen-ui/src/tests/coverage.test.ts:87`). There are no
  other consumers.

## 2. UI SDK equivalent

UI SDK has a full image cropper: `UISDK/components/image-cropper/{image-cropper.ts (options),
image-cropper-api.ts (746 lines), image-cropper-geometry.ts, image-cropper-parts.ts}` and
`UISDK/foundation/image/crop.ts` (`cropImage`). Its **`mode: "frame"`** is our case.

| Aspect | UI SDK | DS (Zag) | Port? |
| --- | --- | --- | --- |
| State | one `crop` triad in **image pixels** (`crop`/`defaultCrop`/`onCropChange` + `onCropCommit`), zoom derived (`zoomOf`, geometry `:47-50`) | `zoom` (pseudo-controlled) + internal offset in viewport px | Model: yes (resize-proof, serializable). Triad: see D1 |
| Zoom on wheel | `zoom *= exp(-clamp(deltaY*unit,±50)*0.01)` at the pointer; commit after a 300 ms pause (`api:505-534`) | ±0.1 step per event | No: parity |
| Zoom keys | ×1.25 / ×0.8 (`api:582-604`); modifiers ignored | ±0.1, modifiers not checked | No: parity on step; yes: ignore modifiers (OB-IC4) |
| Arrows | move 1 screen px (scaled), Shift ×10; no Ctrl tier | 1/10/50 viewport px | No: parity |
| Pan + pinch | pointer events with capture, `pointercancel` + Escape restore the start crop (`api:363-470`) | pointer pan without capture + touch-event pinch | Pointer-event structure: yes. Math: Zag's |
| Rounding | crop rounded to integer image px (`geometry:39-45`) | fractional | No: parity (exact export) |
| Export | `cropImage(source: Blob\|string\|img\|canvas…, crop, {type, quality, width, height, shape, name})` → `File`, throws (`crop.ts:200-232`) | `getCroppedImage` → `Blob\|null` | Name and signature shape: yes; body: reuse `DS/lib/exportCrop.ts` |
| ARIA | selection `role=slider` "crop area", `aria-valuetext` "{w} by {h} pixels, at x, y" | see §1.8 | No: parity |
| Rotate / flip / handles / box mode | yes | not used by DS | No (YAGNI; additive later) |

Kernel pieces to reuse: `createChange` (cancelable details), `createDragSession` / `bindDrag`
(`packages/behaviors/src/behaviors/drag.ts:95,249`; `capture:false`, `coalesce:false` to match
Zag's per-move document follow), `paintStyle` (paint the transform with no React render;
precedent `viewport.ts:375`), and the pointer-map pinch structure in `behaviors/viewport.ts:239-295`
(not its math). Use `useMergedRef` from `@wallarm-org/behaviors/react`
(`behaviors/src/react/mergeProps.ts`) in place of `@radix-ui/react-compose-refs`. The kernel
`createViewport` itself **does not fit**: there the wheel pans, Ctrl+wheel zooms
exponentially, and the keys zoom ×1.25 (`viewport.ts:226-341`). A new behavior, or a primitive with
its own small geometry module, is needed.

## 3. Oracle bugs found (named, for MIGRATION and README "Differs from Ark")

| id | Bug | Evidence | Twin |
| --- | --- | --- | --- |
| OB-IC1 | `cursor-grabbing` never shows while panning: `data-panning:` is on the viewport, but Zag sets `data-panning` on the root and selection only | `DS/ImageCropperViewport.tsx:58`, `Z/connect:183-195` vs `:170,261` | Put `data-panning` on the viewport too (cursor only) |
| OB-IC2 | The selection carries `data-disabled` (and the viewport too) while fully interactive | `Z/connect:259,188` | Drop it; `aria-disabled` / `data-disabled` only while not ready |
| OB-IC3 | A horizontal-only wheel (`deltaY === 0`, a trackpad side swipe) zooms **out** | `Z/machine:486` | Ignore `deltaY === 0` (still `preventDefault`) |
| OB-IC4 | Ctrl/⌘ + `+`/`-` on the focused selection zooms the cropper and blocks the browser's page zoom | `Z/connect:280-293` (no modifier check) | Ignore when ctrl/meta/alt (the kernel viewport and UI SDK both do) |
| OB-IC5 | The pinch anchor uses `viewportRect.left/top` cached at the last resize, so after a page scroll the pinch zooms about the wrong point | `Z/machine:551,563`; the rect is set only in `setDefaultCrop`/`resizeViewport` | Read the live rect per gesture |
| OB-IC6 | `pointercancel` (the browser takes the touch, e.g. a system gesture) leaves the state `panning` until some later `pointerup` anywhere | `Z/machine:704-723` | `bindDrag` handles cancel; on cancel keep the current offset (Zag never restores) |
| OB-IC7 | A frame resize (window resize, dialog animation) resets the user's zoom and pan | `DS/ImageCropper.tsx:74-89` (frame size in `resetKey`) | Keep zoom and scale the offset by the new/old viewport ratio (the same source crop). Decision D4 |
| OB-IC8 | The export source rect comes from integer-rounded `offsetWidth/Height`, so a fractional cover viewport (e.g. Landscape 280-wide frame → 315×157.5) exports a slightly off, non-uniformly scaled rect (≤ 0.5 css px × source scale) | `Z/image-cropper.dom.mjs:13-31` | Compute from exact geometry (§1.3 formula, which the DS already uses for ARIA) |
| OB-IC9 | The consumer's `onKeyDown` / `onPointerDown` on the selection run after Zag's, so they cannot veto | `@zag-js/core` mergeProps `callAll(props, result)` order | Kernel order (consumer first, honor `defaultPrevented`) |

Not bugs, kept for parity: 0.1-per-event wheel steps (fast on a trackpad); pinch sensitivity
squared; `aria-live=polite` and `"0 degrees rotation"` in the root description; reset on a source
change; the Ctrl/Meta arrow tier of 50.

## 4. Forward-looking public API (per API_CONVENTIONS.md)

### 4.1 Proposed

```ts
// Root
interface ImageCropperProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>, TestableProps {
  /** Width over height of the frame and the crop, e.g. 1 or 16 / 9. Finite > 0. */
  aspectRatio?: number;                           // default 1        (replaces outputSize, break #2)
  zoom?: number;                                  // §1 triad
  defaultZoom?: number;                           // default 1
  onZoomChange?: (zoom: number, details: ImageCropperZoomChangeDetails) => void; // §2, cancelable
  minZoom?: number;                               // default 1, >= 1
  maxZoom?: number;                               // default 5
  /** The crop in the image's own pixels, or null while it can't be cropped (loading, error, unmeasured). */
  onCropChange?: (crop: ImageCropperCrop | null, details: ImageCropperCropChangeDetails) => void; // notification (no cancel) for now
  ref?: Ref<HTMLDivElement>;
}
type ImageCropperCrop = { x: number; y: number; width: number; height: number }; // fractional, source px
type ImageCropperZoomChangeReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load';
type ImageCropperZoomChangeDetails = ChangeDetails<ImageCropperZoomChangeReason>;
type ImageCropperCropChangeReason = 'drag' | 'pinch' | 'wheel' | 'step-key' | 'zoom-key' | 'zoom' | 'image-load' | 'resize';
type ImageCropperCropChangeDetails = { reason: ImageCropperCropChangeReason; event?: Event };

// Parts (names, slots and test ids unchanged)
ImageCropperViewport  // className AND style → frame; ref, id, data-*, aria-*, handlers → viewport
ImageCropperImage     // src, alt, onLoad/onError chained; ref → img (also the export source)
ImageCropperSelection // ref/rest → selection
ImageCropperGrid

// Export (pure, tree-shakable; body = DS lib/exportCrop.ts)
function cropImage(
  image: HTMLImageElement,
  crop: ImageCropperCrop,
  options: ImageCropperExportOptions,   // { width, height, type?, quality? }
): Promise<Blob | null>;
type ImageCropperExportOptions = { width: number; height: number; type?: 'image/png'|'image/jpeg'|'image/webp'; quality?: number };
type ImageCropperSize = { width: number; height: number };   // kept
```

Rules applied: §1 triad for `zoom`; §2 value first, then details, with `cancel()` replacing the DS
"reject by not updating" transaction (`useCropperMachine.ts`); both still work. §4 keyed details
and reason types. §8 flat parts, no booleans. §11: className, style and testid on the visual
wrapper (the frame), the rest on the interactive node, no `ids`, no `dir` (read from the DOM for
the RTL arrow swap). §12: no render-prop context, no `ImageCropperApi`. §13 type names.

The consumer after the swap:

```tsx
const [zoom, setZoom] = useState(1);
const [crop, setCrop] = useState<ImageCropperCrop | null>(null);
const image = useRef<HTMLImageElement>(null);
<ImageCropper zoom={zoom} onZoomChange={setZoom} maxZoom={3} onCropChange={setCrop}>
  <ImageCropperViewport className="w-100 rounded-32">
    <ImageCropperImage ref={image} src={src} alt="Avatar preview" />
    <ImageCropperSelection aria-label="Position avatar"><ImageCropperGrid /></ImageCropperSelection>
  </ImageCropperViewport>
  <Slider value={[zoom]} min={1} max={3} step={0.1} disabled={!crop} onValueChange={handleZoom}>…</Slider>
</ImageCropper>
// save: if (crop && image.current) await cropImage(image.current, crop, { width: 512, height: 512, type: 'image/webp', quality: 0.9 })
```

`ready` becomes `crop !== null`. Drawing from the mounted `<img>` keeps the DS export semantics: a
decoded bitmap, no reload, CORS as before, and the consumer's jsdom test keeps working with its
canvas mocks. A `string | Blob` source (UI SDK) is additive later.

### 4.2 Breaks vs DS → `MIGRATION.md` section `image-cropper-api (ImageCropper)`

| # | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| 1 | `<ImageCropperContext>{api => …}</ImageCropperContext>` and the type `ImageCropperApi` removed. `api.zoom` / `api.setZoom` → controlled `zoom` / `onZoomChange`; `api.ready` → `onCropChange` (crop ≠ null); `api.getCroppedImage(opts)` → `cropImage(imgRef.current, crop, { width, height, ...opts })` | report: needs new state and a ref; the shape varies by consumer | 1 (CF `AvatarCropDialog.tsx`, `AvatarCropDialogContent.tsx`; the test needs no mock change) |
| 2 | `outputSize={{ width: W, height: H }}` → `aspectRatio={W / H}`; W×H moves to the `cropImage` call | yes for a literal or a same-file const (`OUTPUT_SIZE`): emit `aspectRatio`; report where the export happens | 1 |
| 3 | `api.reset()` removed. Remount with `key`, or set `zoom` to the default (the position re-centers only on a remount, until a `crop` triad lands) | report | 0 (DS story only) |
| 4 | `ImageCropperExportOptions` gains required `width`/`height` (moved from `outputSize`), and the `quality` default stays 0.92 | type-only; `tsc` flags it | 1 |
| 5 | `ImageCropperViewport` `style` now lands on the frame (was the inner viewport, merged with the computed width/height) | report | 0 |
| 6 | Zag markup gone: `data-scope`/`data-part`, `image-cropper:` ids, `data-fixed`, `data-shape`, `data-measured`, `data-ready`, `data-flip-*`, `data-ownedby`, viewport and selection `data-disabled` (OB-IC2) | report: grep CSS and tests for `[data-scope="image-cropper"]` | 0 found |
| 7 | Behavior fixes OB-IC1, 3–9: grabbing cursor, no zoom-out on a horizontal swipe, browser zoom keys pass through, pinch anchor after scroll, pointercancel, resize keeps zoom and pan, exact export rect, the consumer's handlers can veto | report text | 1 (unaffected) |

Not breaking: `onZoomChange(zoom)` → `(zoom, details)` (an extra argument). New types:
`ImageCropperCrop`, `…ZoomChangeDetails/Reason`, `…CropChangeDetails/Reason`, `cropImage`.
Root `--crop-*` / `--image-*` CSS vars are kept (cheap; the DS test reads them).

## 5. Implementation sketch (for the spec)

- Kernel: `packages/behaviors/src/primitives/imageCropper/imageCropperPrimitive.ts`
  (`definePrimitive`; slots `root`, `frame`, `viewport`, `image`, `selection`, `grid`; state
  `{ status, natural, frame, zoom, offset, panning, pinching }`; `zoom` through `createChange` so
  it is controllable and cancelable) plus a pure `imageCropperGeometry.ts`: `cover()` (= DS
  `getCropperGeometry`, or import that), `zoomAt(state, next, point)` per `machine:460-532`,
  `clampOffset` (fixed branch, rotation 0, `crop.mjs:329-342`), `sourceRect()` (§1.3),
  `pinchStep()` (sensitivity 2, scale clamp, `MIN_PINCH_DISTANCE`). Each needs one unit test
  against numbers taken from the Zag functions (an oracle test file like `datePresets.oracle.test.ts`).
- The wheel and the two touch-safety listeners attach natively in the viewport slot's `bind`
  (non-passive). The image transform and root vars are painted by `paintStyle`, so a pan renders
  nothing.
- Pan: `createDragSession().start(viewport, e, { capture:false, coalesce:false, threshold:0 })`.
  Pinch: a pointer map on the viewport, as in `viewport.ts:239-295`, with Zag's incremental math.
- Lab `packages/design-system/src/lab/ImageCropper/`: parts with the DS classes copied verbatim,
  `API.md`, tests (API types, behavior parity, look parity via `testing/lookParity`,
  `checkPattern` slider), and `ImageCropper.stories.tsx` (`Behaviors Lab/Components/ImageCropper`,
  lab above DS, the same five stories, lab Slider and lab FileUpload, named handlers, no wrappers).
- UI SDK ports (if `cropImage`'s name/docs or pinch structure are lifted): add the header line and
  a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry. If only the DS `exportCrop` body is used,
  no notice is needed.
- `noArk.test.ts`'s `arkReach` forbidden regex (`lab/testing/arkReach.ts:56`) does **not** cover
  `@radix-ui`. The twin must not import `@radix-ui/react-compose-refs`; consider adding
  `@radix-ui` to the regex (an R-numbered gate change).

## 6. Parity checks for the Storybook :6007 probe (lab story above DS story, same args)

Run with `pnpm --filter @wallarm-org/design-system storybook:lab` (port 6007), driven by a
playwright-core script (memory: the MCP fallback). Use `data-testid` only (`cropper` for DS,
`lab-cropper` or similar for the lab).

1. **Static look** (Avatar, Landscape, Geometry): bboxes of frame, viewport, image, selection and
   grid lines are equal; computed `border-radius`, `background-color`, `cursor`, `transform`,
   `visibility`; element screenshot diff = 0. The lab `lookParity` class + attribute diff covers
   the rest.
2. **ARIA snapshot** after ready: root role, label, roledescription, description, busy; selection
   role, label, roledescription, valuemin/now/max/text, description and tabindex; image
   aria-hidden/alt. They must match string for string. Before load: `aria-busy=true`,
   `tabindex=-1`, `aria-disabled=true`.
3. **Wheel**: `deltaY -100` at frame (0.75, 0.25) ×3, then `+100` ×5: compare `--image-zoom`,
   `--image-offset-*`, the image bbox and the `onZoomChange` log (1.1, 1.2, 1.3 …; zoom-out
   clamped).
4. **Keys**: focus the selection; `+` ×3, `Shift+ArrowRight` ×4, `ArrowUp`,
   `Control+ArrowLeft`, `-` ×3: image bbox and `aria-valuetext` after each.
5. **Drag**: mouse drag +40 px (Geometry); at max zoom drag +500/+200 (clamped). Also check
   focus lands on the selection after the press.
6. **Export pixels**: replay e2e `DS/ImageCropper.e2e.ts:68-180` on both. Compare the lab `crop`
   with the DS `getCropData().corners` rect: equal within 0.01 px on integer-sized viewports. On
   Landscape (157.5 px) the expected difference is OB-IC8.
7. **Controlled**: start at 1.5; the slider and `+` give 1.6 and 1.7; lock, then slider Home, `+`
   and wheel: the image bbox is unchanged and `onZoomChange` was called with the rejected value
   (DS) or `details.canceled` (lab).
8. **Source swap / error**: Geometry replace → zoom back to default, portrait bbox ratio 0.5; a
   broken file → root `data-state=error`, image invisible, crop null / save disabled; then
   recovery.
9. **Resize** to a 240 px viewport: aspect kept on both. Zoom: DS resets to 1, lab keeps it
   (expected diff, OB-IC7).
10. **Pinch** via CDP `Input.dispatchTouchEvent` (two touches spreading 40 → 80 px): zoom equals
    `clamp(z * 2^2)` on both; the anchor point stays still. After `window.scrollBy`, the expected
    diff is OB-IC5.
11. **Expected diffs** (assert they differ): the cursor during a pan (DS `grab`, lab `grabbing`,
    OB-IC1); `Control+=` on the selection (DS zooms, lab does not, OB-IC4); a wheel with `deltaX`
    only (DS zooms out, lab does not, OB-IC3); `data-disabled` on the selection (OB-IC2).
12. **Test ids**: `{id}--frame/viewport/image/selection/grid` are present on both; with no root
    test id, no `[data-testid]` renders.

## 7. Risks and decisions

| id | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| D1 | The state model | (a) `zoom` triad + `onCropChange` notification (proposed); (b) the UI SDK single `crop` triad, zoom derived, plus a zoom part; (c) both triads | **(a)**. It covers the one consumer with no render prop. A `crop` / `defaultCrop` triad (restore a saved crop, reset) and `onCropCommit` are additive later (§0.1). (c) gives two controlled keys for overlapping state and is rejected |
| D2 | `outputSize` vs `aspectRatio` | keep `outputSize` (and the export reads it) / `aspectRatio` + export size at the call | **`aspectRatio`**. The export moves out of the component anyway, so a root `outputSize` would be dead weight or duplicated |
| D3 | The `cropImage` source | `HTMLImageElement` only / UI SDK `Blob\|string\|…` | **img only** for now (DS-equal output, no reload, jsdom-friendly); widening is additive |
| D4 | OB-IC7, keep zoom and pan on resize | parity (reset) / fix | **fix**. Store the offset as a fraction of the viewport (or the crop in source px) and rescale. Losing work in a dialog that animates its size is a real bug. Flag it in MIGRATION #7 |
| D5 | Wheel step | Zag ±0.1 per event / UI SDK exponential | **parity**. A visible behavior change; revisit after the swap |
| D6 | Pinch input | Zag TouchEvents / pointer events | **pointer events** (one input model, `bindDrag` cancel semantics), Zag math. Risk: probe 10 must pass on a CDP touch |
| D7 | Root `aria-live` / "0 degrees rotation" | keep / drop | **keep** (parity; attribute-only changes are rarely announced; no harm) |
| D8 | Throwing on invalid props (`aspectRatio`, `minZoom`) | keep the RangeError / clamp silently | **keep** (DS behavior; dev-time signal) |

Risks:

- **Render-time geometry vs Ark's async reset.** The DS `ready` waits for Ark to settle. The twin
  computes everything synchronously, so `crop` may become non-null one commit earlier than DS
  `ready`. That is harmless, but probe 8 should compare the "Save enabled" timing loosely.
- **CSS transforms on ancestors** (Dialog open animations scale the content). The DS docs exclude
  them (`stories:25`). Pointer delta → offset assumes unscaled px. Keep that limitation; measure
  the frame with `getBoundingClientRect` like the DS, so a mid-animation measure followed by a
  ResizeObserver tick self-corrects. With D4 it no longer resets the user's state.
- **Consumer `inert` wrapper and `className="contents"` root** (CF) must keep working: the root
  must not rely on its own box for measurement (the frame is measured).
- **React Compiler**: the transform is painted outside render (`paintStyle`), so render stays
  pure. Never read `ref.current` in render for `crop`; derive it from store state.
- The `@radix-ui` gate gap in `arkReach` (§5).
