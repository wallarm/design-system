# Step 12 recon: kernel fit for ImageCropper

Read-only recon. Paths: `DS/` = `packages/design-system/src/components/ImageCropper/`,
`K/` = `packages/behaviors/src/`, `LAB/` = `packages/design-system/src/lab/`,
`ZAG/` = `node_modules/.pnpm/@zag-js+image-cropper@1.43.3/node_modules/@zag-js/image-cropper/dist/`,
`UISDK/` = the UI SDK clone `.../scratchpad/uisdk/packages/`.

## 0. Headline

1. **UI SDK already has an image cropper.** It has a `mode: "frame"` that is DS's `fixedCropArea`
   (UISDK/core/src/components/image-cropper/{image-cropper.ts, -api.ts, -geometry.ts, -parts.ts},
   plus `core/src/foundation/image/crop.ts` `cropImage`). Port its frame-mode subset. Don't write
   our own and don't port zag. The zag math is needed only where DS's numbers differ from UI SDK's
   (zoom steps, nudge steps, pinch curve). §3 lists them.
2. The kernel already has everything the gestures need except multi-pointer pinch and a
   non-passive wheel. Both are a few lines, and UI SDK's cropper has them inline.
3. DS uses no resize handles (`fixedCropArea: true`, DS/ImageCropper.tsx:57), so we port none.
   `K/behaviors/resize.ts` (`resizeBox`, `createResize`) is already there if box mode is ever
   wanted.
4. Public API. `ImageCropperContext` (a render-prop context consumer) breaks API_CONVENTIONS §12.
   Recommendation: replace it with the `zoom` triad (kept), `onCropChange(crop, details)` (new) and
   a `cropImage()` export (new). That is one break, `image-cropper-api`, with 1 consumer:
   core-frontend `AvatarCropDialog`.

## 1. DS oracle: what it actually does (behavior + look contract)

DS wraps Ark `ImageCropper` with `fixedCropArea`, which uses `useMachine` directly
(DS/useCropperMachine.ts:13-44).

**Structure** (DS/ImageCropperViewport.tsx:45-67):
`div[data-slot=image-cropper-frame][data-testid=…--frame]` (`relative w-[240px] max-w-full
overflow-hidden rounded-12 bg-bg-surface-2`, inline `aspect-ratio: outputSize`). Inside it,
`div[data-slot=image-cropper-viewport]` (`absolute! top-1/2 left-1/2 -translate-1/2 cursor-grab
data-panning:cursor-grabbing`, inline width/height = the source "cover" size). The viewport holds
the image and the selection. The selection holds the grid.

**Geometry** (DS/lib/geometry.ts:19-30): `getCropperGeometry(source, frame)` gives the viewport
size for the source at zoom 1 covering the frame, and a centred crop rect in viewport px.

**Image** (ZAG/image-cropper.connect.mjs:212-242): `transform: matrix(zoom,0,0,zoom,ox,oy)`,
`transform-origin: center`, `will-change: transform`, `pointer-events:none`, `draggable=false`,
`role=presentation`, `aria-hidden=true` (the consumer `alt` stays, but it is hidden).
`data-state` comes from DS (DS/ImageCropperImage.tsx:51-56), and the image is invisible while
loading or on error.

**Selection** (ZAG/connect.mjs:243-279, DS/ImageCropperSelection.tsx:29-54):
- `role=slider`, `aria-roledescription="2d slider"`.
- `aria-description` = DS instructions (DS/ImageCropper.tsx:68-71).
- `aria-valuemin=0`. `aria-valuenow`, `aria-valuemax` and `aria-valuetext` come from DS (source
  px, DS/ImageCropper.tsx:132-136).
- `tabIndex` is 0 when ready, -1 otherwise. `aria-disabled` is set while not ready.
- `data-disabled` is always present (fixed mode).
- Inline style: `position:absolute` at `--crop-*`. `visibility:hidden` until measured.
- A capture-phase pointerdown focuses it with `preventScroll` (ImageCropperSelection.tsx:35-45).
  It is needed because zag `preventDefault`s the selection's pointerdown in fixed mode
  (connect.mjs:272-276).

**Root** (ZAG/connect.mjs:150-182 merged at DS/ImageCropper.tsx:122-130):
- `role=group`, `aria-label="Image cropper"`, `aria-roledescription="Image cropper"`.
- `aria-description` = an English preview text in viewport px.
- **`aria-live="polite"`** (connect.mjs:163).
- `aria-controls`.
- `aria-busy` while not ready (DS's override).
- `data-state` = loading/loaded/error.
- `data-fixed`, `data-shape`, `data-pinch`, `data-dragging`, `data-panning`.
- CSS vars `--crop-*`, `--image-zoom`, `--image-offset-*`. The DS unit test reads them, which is an
  oracle-internal detail. The lab must not keep it.

**Pan** (pointer):
- On the viewport's pointerdown (connect.mjs:183-210): a mouse needs button 0. A secondary touch,
  or one during a pinch, is ignored (connect.mjs:54-59).
- Moves are followed on the **document**, with no capture, no threshold and no rAF coalescing.
  The gesture ends on `pointerup` only (machine 704-724). **No `pointercancel`.**
- `offset = offsetStart + (point - pointerStart)`, clamped so the image covers the crop
  (machine 388-401, crop.mjs `clampOffset` 329-353).

**Wheel** (machine 725-739, updateZoom 460-536):
- A non-passive listener on the viewport, which always `preventDefault`s.
- **Every event steps zoom by exactly ±0.1** (`zoomStep`), by `sign(deltaY)` only. It ignores
  delta size, `deltaMode` and `ctrlKey`.
- The zoom is anchored at the pointer (`offset' = (1-k)(p-c) + k·offset`). It is clamped only
  when zooming out.

**Pinch** (machine 740-786, 541-575):
- Uses **TouchEvents** (2+ touches, non-passive, `preventDefault`).
- Each move: `scale = dist/lastDist`, clamped to [0.5, 2], raised to the power `zoomSensitivity`
  (2). `zoom *= that`.
- Pan delta = midpoint delta. `MIN_PINCH_DISTANCE` = 1 px, below which the scale counts as 1.
- PINCH_START sends POINTER_UP, which ends a running one-finger pan.

**Keyboard** (connect.mjs:280-322, machine 604-620, crop.mjs `getNudgeStep` 503-507):
- `+`/`=` zooms in and `-`/`_` zooms out, by ±0.1 about the crop centre.
- Arrows pan the **image** (ArrowRight moves the image right) by 1 viewport px. Shift steps 10 px.
  **Ctrl or Meta steps 50 px.**
- Alt+Arrow returns without `preventDefault`.
- Keys go through `getEventKey(event, {dir})`, so in RTL Left and Right swap.

**Controlled zoom** (machine 163-170, DS/useCropperMachine.ts):
- A prop change sends `SET_ZOOM` about the crop centre.
- DS restores the zoom and the pre-zoom offset when the owner rejects a change. The hack exists
  because zag commits the offset before asking (useCropperMachine.ts:7-12, 34-42).

**Reset triggers** (DS/ImageCropper.tsx:78-90): any change of `src`, the source size, the **frame
size**, or the output ratio calls `ark.reset()`. That sets zoom to `context.initial("zoom")`, which
is the zoom at mount (with a controlled zoom, the first controlled value), and the offset to 0.
`onZoomChange` fires if the value differed.

**Ready** (DS/ImageCropper.tsx:92-102): loaded, plus measured, plus the crop centred and sized to
the frame.

**Export** (DS/ImageCropper.tsx:147-166, DS/lib/exportCrop.ts):
- Source rect from zag `getCropData().corners`. The same closed form is DS/ImageCropper.tsx:110-119:
  `sx = ((crop.x − ox − vw/2)/zoom + vw/2)·(natW/vw)`.
- `drawImage` into an exact `outputSize` canvas, with no rounding and `imageSmoothingQuality=high`.
- Returns `null` on any failure (tainted canvas, no context), or when the image changed meanwhile.

**Consumers**: exactly one, core-frontend
`apps/host/src/features/profile/components/AboutSection/AvatarRow/AvatarCropDialog/AvatarCropDialog.tsx:44-90`
plus `AvatarCropDialogContent.tsx`. It uses `ImageCropperContext` → `api.ready`, `api.zoom`,
`api.setZoom`, `api.getCroppedImage({ type: 'image/webp', quality: 0.9 })`, the root
`className="contents"`, `minZoom=1` and `maxZoom=3`.

## 2. Kernel inventory: what exists

| Need | Exists | Where | Fit |
| --- | --- | --- | --- |
| One-pointer drag | `bindDrag`, `createDragSession`, `dragThreshold` | K/behaviors/drag.ts:94-235, 249-317, 327 | Options `coalesce:false`, `capture:false`, `swallowClick:false`, `threshold:0` reproduce zag's pan exactly (drag.ts:28-42). But a session rejects secondary pointers (`accepts`, drag.ts:258-269), so it can't carry a pinch. Use it only if pinch is done separately. |
| Pan + pinch + wheel zoom on one surface | `createViewport` | K/behaviors/viewport.ts:72-427 | **Wrong semantics**: unbounded pan, plain wheel **pans** (ctrl zooms, :244-259), multiplicative zoom, screen-offset state. Its pointer-map pinch (:261-317) is the same code UI SDK's cropper inlines. Don't reuse the behavior. Copy that ~40-line pattern (`pointers` Map, `centerOf`, `spread`, `begin()`), as UISDK image-cropper-api.ts:382-527 does. |
| Non-passive wheel | precedent only | K/primitives/canvas/canvasPrimitive.ts:263-273 (`bind` + `addEventListener('wheel', …, {passive:false})`) | Slot `on` handlers are React props (K/react/createParts.tsx:295-307), and React's wheel/touch listeners are passive. Wheel, and touch if used, must be bound natively in the slot `bind`. |
| Keyboard nudge | pattern in `resize.ts` arrows (:92-99), `move.ts` arrows (:74-81) | — | Inline it, the way UISDK image-cropper-api.ts:300-374 does. A 4-entry `keySteps` table. |
| Resize handles | `resizeBox`, `createResize`, `resizeCursors` | K/behaviors/resize.ts:121, 208, 80 | Not needed (fixed area). |
| visualViewport / keyboard | `bindViewport`, `bindAvoidKeyboard` | K/behaviors/visualViewport.ts:122, 197 | Not needed. |
| Controlled state + veto | `createChange` | K/kernel/createChange.ts:16-56 | Gives the controlled-zoom reject natively: a controlled key never writes the store (:47). **`useCropperMachine`'s restore hack disappears.** |
| Lifecycle | `onConnect`, `onOptions`, `usePrimitive` connect/disconnect | K/kernel/definePrimitive.ts:65-86, K/react/usePrimitive.ts:30-52 | StrictMode/`<Activity>`-safe. Use `createDragSession(cancel => context.onConnect(() => cancel))` (resize.ts:218). |
| Paint without render | `paintStyle` | K/behaviors/paintStyle.ts | Optional (§5). |
| Commit callbacks | none generic. Each primitive calls `options().onValueCommit` itself (numberInputPrimitive.ts:358) | — | `onCropCommit` is deferred (§4), so not needed. |
| `live` slots, `deriveFromOptions`, `controller` (UI SDK kernel) | **absent** | — | Use `bind` + store subscriptions (canvas precedent) and `sync`. No controller (§4). |
| Ref merge | `useMergedRef`, `mergeRefs` | K/react/mergeProps.ts:25, 40 | Replaces DS's `@radix-ui/react-compose-refs` (DS/ImageCropperImage.tsx:3). |
| Handler order | consumer first, built-in skipped if `defaultPrevented` | K/react/mergeProps.ts:77-104 | Differs from zag (built-in first). DS test "forwards onKeyDown" still passes. A consumer `preventDefault` now vetoes our nudge. That is lab-wide and already accepted. |

## 3. What must be added (UI SDK names)

**Kernel (`packages/behaviors/src`)**

1. `primitives/imageCropper/imageCropperPrimitive.ts`. Port of
   UISDK/core/.../image-cropper/image-cropper-api.ts + image-cropper.ts, **frame mode only**.
   - Name `image-cropper`. Slots: `root`, `frame` (our addition: DS measures the frame, not the
     viewport), `viewport`, `image`, `selection`, `grid`.
   - Dropped: `box` mode, handles, rotate/flip/`zoom` slots, `shape`, `disabled`,
     `controller`, `onCropCommit`, the wheel commit timer, Escape-cancel. Add them back when asked.
   - State: `src`, `status: 'loading'|'loaded'|'error'`, `natural: Size|null`,
     `frame: Size|null`, `zoom: number`, `crop: ImageCrop|null` (source px, **floats, not
     rounded**: DS exports sub-pixel and pans smoothly; UISDK geometry.ts:47-53 `round` is dropped),
     `panning: boolean`.
   - `controlled: ['zoom']` (+ `'crop'` if option A in §4).
   - Api `internal`: `loaded(img)`, `failed()`, `measure(frameEl)`, `viewportPointerdown`,
     `wheel`, `keydown`, `setZoom(zoom, details)`.
2. `primitives/imageCropper/geometry.ts`. Port of UISDK image-cropper-geometry.ts subset:
   `largest`, `centered`, `zoomCrop` (add a `minZoom` floor; DS has one, UI SDK doesn't), a
   frame-mode `layoutOf`. Plus DS `getCropperGeometry` (DS/lib/geometry.ts:19-30) and
   `validateOutputSize` (:12-16), which are already Ark-free. Plus the DS→zag-parity converters
   below.
3. `primitives/imageCropper/ImageCropper.tsx`: unstyled `createParts` (Canvas.tsx precedent).
   Export from `react/primitives.ts` and `react/index.ts`.
4. `image/cropImage.ts`. Port of UISDK/core/src/foundation/image/crop.ts.
   - `load()` accepts Blob, string or img, with `crossOrigin='anonymous'` for strings.
   - Uses DS exportCrop semantics: exact `width`/`height`, `imageSmoothingQuality='high'`,
     **returns `Blob | null`** (null on any failure), never throws for taint.
   - Drop rotation, flip, circle, `OffscreenCanvas` (keep the plain canvas so jsdom tests work)
     and `name`.
   - DS exportCrop.test.ts carries over (same mocks).
5. `THIRD_PARTY_NOTICES.md`: two entries (image-cropper primitive, `cropImage`). Each ported file
   starts with the required header line.

**Zag/DS math the port must use instead of UI SDK's** (UI SDK differs, and each difference is
observable):

| Input | DS/zag | UI SDK | Port rule |
| --- | --- | --- | --- |
| Wheel | `zoom ± 0.1` per event by sign, at pointer, all wheels | `zoom·exp(−clamp(dY·unit,±50)·0.01)` | zag. OB-IC2 asks whether to fix trackpads |
| `+`/`-` | `zoom ± 0.1` at crop centre | `×1.25` / `×0.8` | zag |
| Arrows | image moves 1/10/**50 (Ctrl/Meta)** viewport px **with** the arrow | crop moves 1 screen px ×10 Shift, Ctrl/Meta **ignored** | zag. In source px the crop moves by `−step·(natW/vw)/zoom` |
| Pinch | incremental `zoom·clamp(d/d₀,.5,2)²`, with midpoint pan | `zoom₀·(d/d₀)`, anchored at the first midpoint | zag curve over Pointer Events (see risk R3) |
| Pan | image follows pointer 1:1 in viewport px, clamped to cover | the same, in source px | same (convert) |
| Zoom prop/API | about crop centre, clamp on zoom-out | `zoomCrop` about centre | same |
| Zoom bounds | `[minZoom ≥ 1, maxZoom]`, default 1..5 | `[1, maxZoom=10]` | DS |

**Converting crop (source px) to zag's paint** (pixel-identical to DS, from DS/ImageCropper.tsx:110-119).
Let `s = natW / vw`, with `vw, vh` the cover-size viewport from `getCropperGeometry`, and
`cx = (vw − fw)/2`:
`ox = cx − vw/2 − zoom·(crop.x/s − vw/2)` (same for y). Paint
`matrix(zoom,0,0,zoom,ox,oy)`, origin centre, on an img of `vw×vh`. The crop width is
`fw·s/zoom`.

**Lab (`packages/design-system/src/lab/ImageCropper/`)**: `ImageCropper.tsx`, `…Viewport`,
`…Image`, `…Selection`, `…Grid`, `index.ts`, `API.md`, stories (title
`Behaviors Lab/Components/ImageCropper`; story names the same as DS's: `Avatar`, `Landscape`,
`With File Upload`, `Controlled`, `Geometry`), `ImageCropper.test.tsx`, an unstyled story in
`lab/primitives/ImageCropper.stories.tsx`, and `MIGRATION.md` entries. Reuse DS
`useFilePreviewUrl` the way lab/FileUpload/index.ts:11 does.

## 4. Forward-looking public API (API_CONVENTIONS.md)

### Recommended

```tsx
<ImageCropper                         // root, div[role=group]
  outputSize={{ width: 256, height: 256 }}   // kept: frame ratio; the size cropImage callers pass
  zoom? defaultZoom? onZoomChange?(zoom, ImageCropperZoomChangeDetails)   // §1/§2 triad
  minZoom? maxZoom?                   // kept
  onCropChange?(crop: ImageCropperCrop | null, ImageCropperCropChangeDetails)  // NEW
  data-testid / className / ...div props
>
  <ImageCropperViewport>              // kept; ref + rest props on the gesture viewport, testid --viewport, frame --frame
    <ImageCropperImage src alt onLoad onError crossOrigin />   // kept
    <ImageCropperSelection aria-label>   // kept; ref + rest on the slider
      <ImageCropperGrid />            // kept
    </ImageCropperSelection>
  </ImageCropperViewport>
</ImageCropper>

// NEW export (kernel image/cropImage, re-exported by the lab):
cropImage(source: Blob | string | HTMLImageElement, crop: ImageCropperCrop,
          options?: { width?, height?, type?, quality? }): Promise<Blob | null>
```

- `ImageCropperCrop = { x, y, width, height }`: source pixels, floats, the region
  `getCroppedImage` drew. It is `null` until the image loads and after an error. `crop !== null`
  replaces `api.ready`. That is simpler and more robust than DS's measured-and-centred check,
  because the crop needs no layout.
- `onCropChange` is a **notification** (`{ reason, event? }`, no `cancel`, §2), like Avatar
  `onStatusChange`. Crop is not controllable yet. Adding `crop`/`defaultCrop` (and `cancel`)
  later is additive (§0.1).
  - Reasons (`ImageCropperCropChangeReason`): `image-load | drag | pinch | wheel | step-key |
    zoom-key | zoom-change`. `zoom-change` covers a crop rescaled because the `zoom` prop or
    `defaultZoom` reset moved it.
  - `image-error` sends `null` with reason `image-load`.
- `ImageCropperZoomChangeReason`: `wheel | pinch | zoom-key | image-load` (the source-change
  reset). Kernel vocabulary: `zoom-key` and `wheel` exist in `ViewportReason`
  (K/behaviors/viewport.ts:17-24). No `imperative`, since nothing public sends it (§4).
- The `onZoomChange` details are the kernel `ChangeDetails` (cancelable). `cancel()` and the
  controlled-ignore both keep zoom and position, which is DS's "rejected" contract, now native.
- Exported types: `ImageCropperProps`, `ImageCropperViewportProps`, `ImageCropperImageProps`,
  `ImageCropperSelectionProps`, `ImageCropperGridProps`, `ImageCropperSize`, `ImageCropperCrop`,
  `ImageCropperZoomChangeDetails`/`Reason`, `ImageCropperCropChangeDetails`/`Reason`,
  `CropImageOptions`.

### Breaks vs DS, and the migration (`image-cropper-api`, one migrator entry)

| # | DS | Lab | Recipe | Codemod |
| --- | --- | --- | --- | --- |
| B1 | `ImageCropperContext` render prop, `ImageCropperApi` type | removed (§12) | `ready` → `crop !== null` (keep the crop from `onCropChange`); `zoom` / `setZoom` → controlled `zoom` + `onZoomChange={setZoom}`; `reset()` → remount with `key` (or set `zoom` to the default, see A); `getCroppedImage(o)` → `cropImage(fileOrSrc, crop, { ...outputSize, ...o })` | report-only (1 consumer: AvatarCropDialog) |
| B2 | `ImageCropperExportOptions` | `CropImageOptions` (adds `width`/`height`) | rename the type import | rename |
| B3 | `onZoomChange(zoom)` | `onZoomChange(zoom, details)` | none (extra arg) | none, non-breaking |
| B4 | root Ark/zag DOM: `aria-live`, `aria-description`, `aria-controls`, `data-fixed/shape/pinch/dragging`, `--crop-*`/`--image-*` vars | dropped, except `data-panning` on the viewport (drives `cursor-grabbing`) | CSS keyed on these vars/attrs moves to `data-testid`/`data-state` | report-only (0 known) |
| B5 | `ids` via Ark (internal), custom part `id` | part `id` kept (§11), root `id` verbatim | none | none |

### Alternatives considered

- **A: full `crop` triad now** (`crop`/`defaultCrop`/`onCropChange` cancelable). It makes "reset
  and recentre" possible without remounting, and saved crops restorable. Cost: two overlapping
  controlled keys (zoom is a view of crop size), which needs a precedence rule (`zoom` wins for
  size, `crop` for position). It is additive later, so defer unless the user wants restore or
  reset now.
- **B: `createImageCropperController()` + `controller` prop** (UI SDK §8). It keeps
  `getCroppedImage()` imperative. But a controller isn't reactive (ready, zoom), and §12/§14 defer
  controllers. Rejected.
- **C: keep `ImageCropperContext`.** It breaks §12. Rejected.

## 5. SSR / StrictMode / React Compiler constraints

- **SSR**:
  - Attrs must be pure on state. No `window` in render. `validateOutputSize` can keep throwing in
    render (pure).
  - The image starts `loading`. Detect a cached image in `image.bind` with
    `img.complete && img.currentSrc` and then `queueMicrotask(load)` (UISDK -parts.ts image
    `bind`), so hydration markup matches. Drop DS's `node.currentSrc === node.src` check
    (DS/ImageCropperImage.tsx:30-36)? Keep it, because it guards against a stale
    `<picture>`/srcset.
  - ResizeObserver: guard with `el.ownerDocument.defaultView?.ResizeObserver`
    (UISDK -parts.ts viewport `bind`).
- **StrictMode / `<Activity>`**:
  - `usePrimitive` disconnects and reconnects the same instance (K/react/usePrimitive.ts:46-51).
    Every native listener (wheel, pointer map, document listeners) is added in `bind` or
    `onConnect`, and removed in its cleanup.
  - A pan in flight ends on disconnect (`createDragSession(cancel => context.onConnect(() =>
    cancel))`, or `stop?.()` in an `onConnect` cleanup, as viewport.ts:105).
  - `onCropChange('image-load')` must fire once per src. Key it by `cropFor === src`
    (UISDK -api.ts:216-237). A second `bind` must not re-fire it.
- **React Compiler**:
  - No `ref.current` in render. DS keeps `lastReset`/`lastSource` refs in a layout effect
    (DS/ImageCropper.tsx:81-90). The lab moves that into the primitive (an `onOptions`/`sync` on
    `src`), so the component holds no refs.
  - Derived geometry is computed in render from `useSlotState` (pure). No `useMemo`.
  - Story handlers are named functions declared before `return`. No inline arrows in JSX, no
    wrapper components. The DS story's `Example` wrapper (DS/ImageCropper.stories.tsx:70-198)
    must not be copied; inline the composition per story.
- **Render per move**: DS re-renders on every pan (zag `useMachine`). The lab can do the same
  (simple, parity). `paintStyle` for the image transform and selection aria (canvas precedent) is
  an optimisation. Skip it unless profiling shows jank.
- **Measurement**: measure the frame in a slot `bind` (a ref callback runs in the commit, before
  paint). The `store.set` → `useSyncExternalStore` re-render is synchronous, which matches DS's
  `useLayoutEffect` (no centring flash).

## 6. Storybook :6007 parity probes (DS `inputs-imagecropper--*` vs `behaviors-lab-components-imagecropper--*`)

| # | Check | Expect |
| --- | --- | --- |
| P1 | Pixel diff of Avatar, Landscape (frame, image, grid, rounded corners), loaded and idle | 0 px |
| P2 | Attribute dump of root, frame, viewport, image, selection, grid (role, aria-*, tabindex, data-*, computed transform, cursor) | equal except B4 |
| P3 | Geometry: drag +40 px → save → pixels (e2e `moved region`) | [255,0,0] / [0,255,0] |
| P4 | Thumb End (4) + drag +500/+200 → all red (no empty margins) | same |
| P5 | Replace source at zoom 4 → zoom 1, image w/h 0.5, onZoomChange fired with reason `image-load` | same values |
| P6 | Keys: Shift+→ ×4; Ctrl+→ and Meta+→ (50 px); Alt+→ (not prevented, no move); `+`/`=`/`-`/`_` (±0.1 about centre); RTL (`dir=rtl` ancestor) | same; RTL is decision D5 |
| P7 | Wheel −100 at (0.75, 0.25) of the frame → zoom +0.1 anchored at the pointer; wheel −1 and Ctrl-wheel −3 (trackpad) → also +0.1 each; the page does not scroll | DS numbers |
| P8 | Controlled: lock, then Home / `+` / wheel → image box unchanged, `onZoomChange` called with 1.6 | same |
| P9 | Pinch via CDP `Input.dispatchTouchEvent` (two touches, spread ×1.5 in 5 steps) → zoom per step `z·clamp(r,.5,2)²`; midpoint pan; then lift one finger → pan continues | DS sequence |
| P10 | Resize the viewport to 240 px (Landscape): ratio kept; **DS resets zoom/pan** (record it) | OB-IC4 |
| P11 | Mouse press on the selection → focused; is the `focus-visible` ring drawn? (screenshot) | same as DS |
| P12 | `aria-valuetext`/`valuenow`/`valuemax` after each P3/P6 step | same strings |
| P13 | Broken file → root `aria-busy`, `data-state=error`, Save disabled, image invisible; then a good file recovers | same |
| P14 | Touch `pointercancel` mid-pan (CDP), then move another pointer → does DS keep panning? | OB-IC3 |
| P15 | Time from image `load` to Save enabled (DS waits for measured + centred) | lab ≤ DS |
| P16 | Right/middle mouse press on the viewport → no pan; touch with `isPrimary=false` → ignored | same |
| P17 | Analytics: `data-analytics-id` and `ref` on Viewport and Selection land on the gesture and slider nodes (DS test :95-125) | same |

## 7. Oracle-bug candidates (probe first; any lab deviation needs a name)

- **OB-IC1**: the root `aria-live="polite"` (ZAG/connect.mjs:163) wraps the consumer's controls
  (Slider, buttons, alert), so text changes inside are announced. `aria-description` changes are
  never announced anyway. Recommendation: drop it in the lab.
- **OB-IC2**: wheel steps are fixed. A trackpad (dozens of small `deltaY`/Ctrl-wheel events per
  gesture) races to min/max zoom, and two-finger scroll zooms. Recommendation: **keep parity**
  for now and list it. A fix (UI SDK's `exp` curve) changes mouse-notch feel, so it is the user's
  call.
- **OB-IC3**: no `pointercancel` handling (ZAG/machine 704-724), so a cancelled touch pan stays
  "panning" until the next `pointerup`. The lab handles cancel (end where it is, no revert, since
  DS has no revert).
- **OB-IC4**: a frame resize (window or container) resets zoom and pan
  (DS/ImageCropper.tsx:78-90) and fires `onZoomChange(initial)`. With the crop in source px the
  lab keeps the crop across resizes. Recommendation: fix it and name it.
- **OB-IC5**: a source change resets a controlled zoom to the **first-render** controlled value
  (`context.initial("zoom")`, ZAG/machine 665-671), not `defaultZoom`/`minZoom`. The lab asks
  `onZoomChange(clamp(defaultZoom), {reason:'image-load'})`.
- **OB-IC6** (low): the frame is measured with `getBoundingClientRect` (DS/ImageCropperViewport.tsx:32),
  so an ancestor `transform: scale` (the docs already say "not supported") gives a scaled frame
  size, and ResizeObserver never corrects it. The lab measures with `offsetWidth`/`offsetHeight`
  and scales pointer deltas by `rect.width/offsetWidth`. Optional.

## 8. Risks and decisions

| # | Risk / decision | Recommendation |
| --- | --- | --- |
| D1 | Public API: notification `onCropChange` + `cropImage` (§4) vs the full crop triad (A) | ship §4. A is additive later |
| D2 | Float crop vs UI SDK integer rounding | floats (DS exports sub-pixel; rounding makes high-zoom pans jump). Round only in aria text |
| D3 | Kernel state in source px (UI SDK) vs zag `zoom+offset` in viewport px | source px with `zoom` stored exactly (no `1.7000000000000002` drift on the Slider; derive the width as `largest/zoom`, never zoom from width) |
| D4 | Pinch input: TouchEvents (zag) vs Pointer Events (UI SDK, kernel viewport.ts) | Pointer Events with zag's curve. One code path for touch and pen. Probe P9 on real iOS if possible (Safari sends both; `touch-action:none` on the viewport is required, and DS has it) |
| D5 | RTL arrow swap (zag `getEventKey` with `dir`) | read `dir` from the DOM (§11: no `dir` prop), swap Left/Right as zag does. DS consumers are LTR, so low stakes |
| D6 | OB-IC2 wheel behavior | parity, flagged for the user |
| D7 | `cropImage` home: kernel `image/` vs lab `lib/` | kernel (framework-free, UI SDK `foundation/image` port). DS `lib/exportCrop.ts` is deleted at swap |
| D8 | Escape cancelling a pan (UI SDK) | not adopted. DS has none, and Escape must still reach the enclosing Dialog |
| R1 | Pixel parity of the transform: DS paints `matrix()` on a `vw×vh` img with origin centre | paint exactly that (formula §3). Don't use UI SDK's absolute left/top layout, because sub-pixel rounding differs |
| R2 | jsdom tests: DS tests mock `getBoundingClientRect` from `style.width` (DS/ImageCropper.test.tsx:13-21) | the lab measures the frame; with `offsetWidth` (OB-IC6), jsdom returns 0. Mock `offsetWidth`/`offsetHeight` or keep `getBoundingClientRect` |
| R3 | A first-finger pan becoming a pinch (zag ends the pan on PINCH_START) | in the pointer-map design, `begin()` re-bases on each pointer add/lift (UISDK -api.ts:536-562) |
| R4 | The noArk gate forbids `@ark-ui|@zag-js|@tanstack/react-virtual` and date libs, **not `@radix-ui`** (LAB/testing/arkReach.ts:56). lab/Field/FieldAction.tsx:2 already imports `@radix-ui/react-slot` | the lab ImageCropper uses `useMergedRef` (K/react/mergeProps.ts:40), not `@radix-ui/react-compose-refs`. Widening the gate is a separate decision (pre-existing FieldAction) |
| R5 | Consumer root `className="contents"` (AvatarCropDialog.tsx:88) | the root must stay a plain div that takes className. Don't make the root the measured element |
| R6 | DS unit test asserts zag CSS vars (`--image-zoom`, `--image-offset-x`, DS/ImageCropper.test.tsx:205-223) | lab tests assert the image `transform` and `onZoomChange` calls via `data-testid` instead |
| R7 | e2e helper needs spaced story names (memory) | lab story names `With File Upload` etc., the same as DS |
