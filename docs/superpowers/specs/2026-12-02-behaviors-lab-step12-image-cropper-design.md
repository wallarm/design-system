# Behaviors Lab, step 12: ImageCropper

Parent specs: steps 1–11 in this folder. Step 11: `2026-12-02-behaviors-lab-step11-dates-design.md` (R165–R182). Its layout, story, gate, license, oracle-probe and no-Ark rules carry over unchanged, and [`lab/API_CONVENTIONS.md`](../../../packages/design-system/src/lab/API_CONVENTIONS.md) (R133) is binding for every API below.

Recon: `2026-12-02-behaviors-lab-step12-recon/{image-cropper,kernel-fit}.md` in this folder (copied from the session scratchpad by plan Task 0, `git add -f`). Line numbers are against commit `2b3149d1`. The two recon files were written independently and disagree on six points: the root `outputSize` prop vs `aspectRatio`, the `cropImage` source type, the root `aria-live`, the root CSS variables, how the frame is measured, and the oracle-bug numbering. §7 rules on each. Two recon claims were wrong on verification and are corrected here:

- **RTL.** `kernel-fit.md` §1 says "in RTL Left and Right swap". Zag does call `getEventKey(event, { dir })` (`image-cropper.connect.mjs:284`). But DS takes `dir` from Ark's `useLocaleContext()` (`useCropperMachine.ts:16`), which defaults to `ltr`, and no DS component renders an Ark `LocaleProvider`. So the DS cropper **never** swaps the arrows, even inside `dir="rtl"`. The lab reads the direction from the DOM (conventions §11), and that difference is named OB-IC14.
- **Pinch.** `kernel-fit.md` §6 P9 expects a DS pinch and "lift one finger → pan continues". Neither holds once the image is ready. Zag attaches `trackWheelEvent` and `trackTouchEvents` only as effects of the `idle` state (`image-cropper.machine.mjs:176-180`), and `@zag-js/react` tears a state's effects down when it exits that state (react `machine.mjs:182-186`). The first finger's `pointerdown` on the viewport sends `PAN_POINTER_DOWN` (`connect.mjs:196-209`), and the machine enters `panning` before the second finger's `touchstart` arrives. So DS never sees `PINCH_START`: both fingers' document `pointermove`s drive one pan (`trackPointerMove` does not filter by `pointerId`), and the first lift ends it. The Zag pinch curve, its anchor, `data-pinch` and the `setPinchDistance` `POINTER_UP` branch (`:542-547`) are unreachable. The same scoping makes the wheel (no listener, so the page scrolls) and the `ZOOM` / `NUDGE_PAN` keys (`idle`-only transitions, though `preventDefault` still runs) dead during a pan. That is OB-IC15. The lab pinches with Zag's curve, which is code-verified only (R187).

**Oracle-bug ids.** The two recon files number their bugs differently. These unified ids are used everywhere from here on (`ic` = `image-cropper.md` §3, `kf` = `kernel-fit.md` §7):

| Id | Bug | Recon | Lab |
| --- | --- | --- | --- |
| OB-IC1 | `cursor-grabbing` never shows while panning. The DS class `data-panning:cursor-grabbing` is on the viewport, but Zag sets `data-panning` only on the root and the selection (`connect.mjs:170,261` vs `:183-195`) | ic OB-IC1 | fixed: `data-panning` is on the viewport too |
| OB-IC2 | The viewport and the selection always carry `data-disabled` in fixed mode, even though both are fully interactive (`connect.mjs:188,259`) | ic OB-IC2 | fixed: no `data-disabled`. The selection keeps `aria-disabled` while not ready (DS) |
| OB-IC3 | A wheel event with `deltaY === 0`, such as a horizontal trackpad swipe, zooms **out**: `Math.sign(0) < 0` is false, so the direction is `-1` (`machine.mjs:486`) | ic OB-IC3 | fixed: such an event is ignored (still `preventDefault`) |
| OB-IC4 | Ctrl/⌘ + `+`/`-` on the focused selection zooms the cropper and blocks the browser's page zoom, because Zag checks no modifiers (`connect.mjs:284-291`) | ic OB-IC4 | fixed: the key passes through when Ctrl, Meta or Alt is held |
| OB-IC5 | The pinch anchor subtracts `viewportRect.left/top`, which is cached at the last measure (`machine.mjs:551,563`). After a page scroll, the pinch zooms about the wrong point | ic OB-IC5 | fixed: the live rect is read on each move |
| OB-IC6 | `pointercancel` is not handled (`machine.mjs:704-724`). A touch taken over by the browser stays "panning" until some later `pointerup` | ic OB-IC6, kf OB-IC3 | fixed: a cancel ends the pan where it is, with no revert, because DS has none |
| OB-IC7 | A frame resize (a window resize, a dialog animating its size) or an aspect change resets the user's zoom and pan and fires `onZoomChange(initial)`, because the frame size and aspect are part of `resetKey` (`ImageCropper.tsx:78-90`) | ic OB-IC7, kf OB-IC4 | fixed: the crop is kept in source pixels, so it survives a resize |
| OB-IC8 | The export source rect comes from `getImageRect`, which reads integer-rounded `offsetWidth/offsetHeight` (`image-cropper.dom.mjs:13-31`). A fractional cover viewport (Landscape in a 280 px frame → 315 × 157.5) exports a slightly shifted rect that is not scaled evenly | ic OB-IC8 | fixed: the rect comes from exact geometry (the closed form DS already uses for ARIA, `ImageCropper.tsx:110-119`) |
| OB-IC9 | A consumer `onKeyDown` / `onPointerDown` on the selection runs **after** Zag's (`@zag-js/core` `mergeProps` order), so it cannot veto | ic OB-IC9 | fixed by the lab-wide kernel order: the consumer handler runs first, and `defaultPrevented` skips the built-in one. For a press this covers both the focus and the pan: the pan is a React `pointerdown` slot handler on the viewport (as Zag's `getViewportProps().onPointerDown`), and the `preventDefault` that Zag's selection makes moves into that pan handler (R197) |
| OB-IC10 | `aria-live="polite"` on the root (`connect.mjs:163`) wraps the consumer's own controls (Slider, buttons, error text), so their text changes are announced as the cropper's. Its own `aria-description` changes are never announced, because a live region announces content, not attribute, changes | kf OB-IC1 | fixed: no `aria-live` |
| OB-IC11 | A source change resets a controlled zoom to the **first-render** controlled value (`context.initial('zoom')`, `machine.mjs:665-671`), not to `defaultZoom` | kf OB-IC5 | fixed: the reset asks for `clamp(defaultZoom)` with reason `image-load` |
| OB-IC12 | The frame is measured with `getBoundingClientRect` (`ImageCropperViewport.tsx:32`), so a `transform: scale` on an ancestor gives a scaled size. The DS docs already say "not supported" (`stories:25`) | kf OB-IC6 | **copied** (R192) |
| OB-IC13 | Each wheel event steps the zoom by exactly ±0.1, whatever `deltaY` is. A trackpad sends dozens of small events per gesture, so it races to min or max | kf OB-IC2 | **copied**, flagged for the user (R190) |
| OB-IC14 | Arrows never swap in RTL (correction above). The DS root also always carries `dir="ltr"` (Zag `dir: prop('dir')`, `connect.mjs:154`, from the locale default), which forces LTR on everything inside it, consumer controls included | new | the lab follows the DOM direction (conventions §11) and renders no `dir`, so children inherit the page direction (§4 row 7) |
| OB-IC15 | The DS pinch is unreachable once a one-finger pan starts, and the wheel and keys are dead during a pan (correction above) | new | fixed: a second pointer on the viewport starts a pinch with Zag's curve, and the wheel and keys work during a pan (the pan rebases). Named limit: only pointers pressed on the viewport count, so a second finger that lands outside it does not pinch (Zag's `touches` list would count it, if its pinch were reachable) |
| OB-IC16 | The root `aria-description` keys on Zag `isImageReady`, which only means `naturalSize` is non-zero (`connect.mjs:51,162`), and `naturalSize` is never cleared. After the first load, DS keeps describing the old crop while the next image loads and in the error state | new | fixed: the description says `Image cropper preview loading` whenever the cropper is not ready |

## 1. Intent

The goal of the whole effort is an Ark/Zag-free twin of every DS component, built on `packages/behaviors`, that behaves and looks 1:1 like the DS component it replaces. The DS component is the oracle. Any deviation is a named oracle bug.

The user's standing decisions:

> "да делай все по порядку но пока не уберай текущие компоненты а скалдывай все новые в Lab, в моменте заменим просто"

> "если что мы сделаем breaking change это не страшно, делай так что бы было максимально хорошо и продуманно на перед"

So:
- the DS components (`packages/design-system/src/components`) and the theme stay untouched; they are the behavior and look oracle;
- the twin lives in `packages/design-system/src/lab/ImageCropper/`, and the swap happens later in one go;
- the public API follows `API_CONVENTIONS.md` and may break the DS API. Every break gets a row in `lab/MIGRATION.md` under `image-cropper-api`;
- behavior and look stay 1:1, except named oracle bugs.

DS ImageCropper wraps Ark/Zag `image-cropper` 1.43.3 in its **fixed crop area** mode (`ImageCropper.tsx:55` `fixedCropArea: true`). The frame stays still, and the image pans and zooms under it. There are no handles, no rotation and no flip. UI SDK has a full image cropper whose `mode: "frame"` is this case, and a `cropImage` export (`foundation/image/crop.ts`). This step ports their frame-mode subset with Zag's numbers.

## 2. What DS does today (the contract)

Ark 5.39.2 / Zag `image-cropper` 1.43.3. File:line references are in the recon files and were checked against `2b3149d1`.

- **Exports** (`index.ts`): `ImageCropper`, `ImageCropperContext`, `ImageCropperGrid`, `ImageCropperImage`, `ImageCropperSelection`, `ImageCropperViewport`. Types: `ImageCropperProps`, the part `…Props`, `ImageCropperApi`, `ImageCropperExportOptions` and `ImageCropperSize`.
- **Root props** (`ImageCropper.tsx:10-20`):
  - `outputSize: { width, height }` is required. It must be positive safe integers, else `RangeError` (`lib/geometry.ts:12-16`). It sets the frame aspect and the export size.
  - `zoom`, `defaultZoom` (default 1), `minZoom` (default 1, at least 1), `maxZoom` (default 5). It throws unless `1 <= minZoom <= maxZoom`, both finite. A controlled `zoom` is clamped, and a non-finite one throws.
  - `onZoomChange(zoom: number)`, a bare number.
  - `ref`, `id` and `className`, plus `data-testid` and the rest of the div props on the root.
  - The root `id` becomes Ark `ids.root`, else `image-cropper:<useId>`.
- **DOM and look:**
  - **root** `div[data-slot=image-cropper]`: `flex min-w-0 flex-col items-center gap-24`.
  - **frame** `div[data-slot=image-cropper-frame]`, test id `--frame`, takes the Viewport's `className`: `relative w-[240px] max-w-full overflow-hidden rounded-12 bg-bg-surface-2`, with an inline `aspect-ratio`.
  - **viewport** `div[data-slot=image-cropper-viewport]`, test id `--viewport`, takes the Viewport's `ref`, rest props and `style`: `absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing`. Its inline width and height are the **cover size**: `scale = max(fw/sw, fh/sh)`, viewport = source × scale (`lib/geometry.ts:19-30`). Zag adds the style `position:relative; overflow:hidden; touch-action:none; user-select:none` (`connect.mjs:189-194`); `absolute!` overrides the position, and `overflow:hidden` stays.
  - **image** `img[data-slot=image-cropper-image]`, test id `--image`: `block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible`.
    - Zag style: `pointer-events:none`, `user-select:none`, `transform: matrix(z,0,0,z,ox,oy)` with `transform-origin: center center`, `object-fit: fill`, `will-change: transform`. The origin and the fit are CSS defaults for an `img`, and `select-none` is already a DS class.
    - `role=presentation`, `aria-hidden=true`, `draggable=false`, `alt` (DS default `''`).
    - `data-state` = `loading | loaded | error`, keyed to the current `src`.
  - **selection** `div[data-slot=image-cropper-selection]`, test id `--selection`: `outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary`. It is placed absolutely at the crop rect, which in fixed mode is the frame centred in the viewport: `x = (vw − fw)/2`, size `fw × fh`. It has `visibility: hidden` until measured.
  - **grid** `div[data-slot=image-cropper-grid]`, test id `--grid`: `pointer-events-none absolute inset-0` with four `span` lines at 1/3 and 2/3, `border-border-primary/60`, and `aria-hidden`. It is DS's own, not the Ark Grid part.
- **ARIA:**
  - **root:** `role=group`, `aria-label="Image cropper"`, `aria-roledescription="Image cropper"`, `dir="ltr"` (OB-IC14).
    - `aria-description`: `"Image cropper preview, {zoom.toFixed(2)}x zoom, 0 degrees rotation. Crop positioned at {x}px from the left and {y}px from the top with a size of {w}px by {h}px."` in rounded viewport px, or `"Image cropper preview loading"`. The gate is `isImageReady` (`connect.mjs:51,162`), so after the first load DS keeps the sentence during a source swap and an error (OB-IC16).
    - `aria-live=polite`, `aria-controls="{viewportId} {selectionId}"`, `aria-busy` while not ready.
    - `data-state`, `data-fixed`, `data-shape`, `data-pinch`, `data-dragging`, `data-panning`.
    - `--crop-*`, `--image-zoom`, `--image-rotation` and `--image-offset-*` vars. No DS CSS reads them; the DS unit test does.
  - **viewport:** `role=presentation`, `data-disabled` (always).
  - **selection:**
    - `role=slider`, `aria-roledescription="2d slider"`, `aria-label` default `'Position image'` (the consumer's wins), `aria-valuemin=0`.
    - Values in **source** px: `aria-valuenow` = the rounded source X, or Y if the vertical range is larger; `aria-valuemax` = the rounded `max(hRange, vRange)`; `aria-valuetext = "Image position X {x}, Y {y} pixels. Zoom {round(zoom·100)}%."` (`ImageCropper.tsx:132-142`).
    - While loading or after an error, DS falls back to `sourceSize = outputSize` with the crop centred and offset 0 (`ImageCropper.tsx:46-47,104-142`). At zoom 1 that gives `aria-valuenow=0`, `aria-valuemax=0` and `"Image position X 0, Y 0 pixels. Zoom 100%."`. The lab renders exactly that shape for any zoom (`now 0`, `max 0`, `X 0, Y 0`, the zoom percent). At a zoom other than 1, DS's numbers come from `outputSize`, which the lab no longer has (R184), so the 0s are named there.
    - `aria-description = "Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom."`.
    - `tabIndex` is 0 when ready, else -1. `aria-disabled` is set while not ready. `data-disabled` is always set.
- **Pan by pointer** (`connect.mjs:196-209`, `machine.mjs:388-405,704-724`):
  - A `pointerdown` on the viewport starts a pan. A mouse must use button 0. A secondary touch pointer, or one during a pinch, is ignored.
  - Moves are followed on the **document**, with no capture, no threshold and no rAF coalescing. The pan ends on `pointerup` only.
  - The offset is `offsetStart + (point − pointerStart)`, clamped so the image covers the crop (`utils/crop.mjs:329-353`).
  - The selection's own `pointerdown` calls `preventDefault` in fixed mode (`connect.mjs:271-275`). DS restores focus with a capture-phase handler that runs when ready, with button 0, `isPrimary !== false` and the event not prevented, and focuses with `preventScroll` (`ImageCropperSelection.tsx:31-42`). The event then bubbles to the viewport and starts the pan.
- **Wheel** (`machine.mjs:725-739,460-536`):
  - A non-passive listener on the viewport. It always calls `preventDefault`.
  - Each event steps ±`zoomStep` (0.1) by `sign(deltaY)` and ignores `ctrlKey`.
  - The anchor is the pointer, relative to the live viewport rect: `offset' = (1 − k)(p − c) + k·offset`, where `k = next/current` and `c` is the viewport centre. The offset is clamped only on zoom-out.
- **Pinch** (`machine.mjs:540-577,740-786`). **Unreachable once the image is ready** (correction above, OB-IC15): the first finger starts a pan, and the touch listeners only live in `idle`. What the code would do:
  - Uses TouchEvents with 2 or more touches, non-passive, with `preventDefault`. The pinch start ends a running pan.
  - Each move:
    - `scale = dist/lastDist`, which counts only if `|Δdist| > 1` (`MIN_PINCH_DISTANCE`).
    - `zoom' = clamp(zoom · clamp(scale, 0.5, 2)^2)` (`zoomSensitivity` 2).
    - The anchor is the midpoint (minus the **cached** rect).
    - `panDelta` = the midpoint delta. The anchor and the pan apply unclamped, then the offset is clamped once (always, when there is a `panDelta`).
  - `pinchDistance` and `pinchMidpoint` are stored after **every** move, even below the threshold (`:562-578`). So a slow pinch never zooms and only pans.
  - An unchanged zoom with a `panDelta` only pans.
- **Keys on the selection** (`connect.mjs:280-322`, `utils/crop.mjs:484-507`):
  - `+`/`=` zooms in and `-`/`_` zooms out, by ±0.1 about the crop centre, with no modifier check.
  - The arrows pan the **image** (ArrowRight moves it right) by 1 viewport px. Shift steps 10 px, Ctrl or Meta 50.
  - Alt+arrow returns without `preventDefault`.
  - All of these call `preventDefault`.
  - During a pan they are dead: `ZOOM` and `NUDGE_PAN` are `idle`-only transitions, though the handlers still `preventDefault` (OB-IC15). The wheel has no listener during a pan, so the page scrolls.
- **Controlled zoom** (`useCropperMachine.ts`):
  - Zag's zoom is only `defaultValue` plus a watch. A prop change sends `SET_ZOOM` about the crop centre.
  - DS adds a transaction. When the owner rejects a change (it does not update `zoom`), both the zoom and the pre-zoom offset are restored in a layout effect. An accepted wheel or pinch zoom keeps its pointer anchor. Echoes are suppressed.
  - Zag's internal zoom moves at once, so back-to-back events before a commit compound (several wheel events per frame on a trackpad). Zag's `context.set` and the owner's `setZoom` are both React state set in the same event, so they land in one commit, and the restore check in the layout effect always runs after a request. An owner that defers its update (`startTransition`) is judged a rejection there, and its later value re-centres through `SET_ZOOM`.
- **Lifecycle** (`ImageCropper.tsx:74-102`, `ImageCropperImage.tsx:28-46`):
  - A cached `complete` image counts as loaded at once when `node.currentSrc === node.src`. Both are DOM properties, so a relative `src` attribute compares as its resolved absolute URL.
  - The frame is measured with a ResizeObserver plus `getBoundingClientRect`.
  - Reset (zoom → the mount-time zoom, offset → 0, crop re-centred) runs on a change of the src, the natural size, the **frame size** or the aspect.
  - On a `src` change the reset runs **at once**, in the layout effect (`ImageCropper.tsx:83-90`), not at load: `onZoomChange(initial)` fires before the new image loads, and also when it then fails. In With File Upload, a broken file sends the slider back to 1.
  - `ready` means loaded, measured, and the crop centred and frame-sized within 0.5 px.
- **Export:**
  - `api.getCroppedImage({ type = 'image/png', quality = 0.92 })` (`ImageCropper.tsx:147-166`, `lib/exportCrop.ts`).
  - It returns `null` unless ready.
  - It takes the source rect from `getCropData().corners` (rounded `offsetWidth`, OB-IC8), draws into a canvas of exactly `outputSize` with `imageSmoothingQuality = 'high'`, and calls `toBlob`.
  - It returns `null` on a tainted canvas, a missing context, a canvas size clamp, or an image that changed during encoding.
- **Composition:**
  - `ImageCropperContext` is a render prop over `ImageCropperApi { ready, zoom, setZoom, reset, getCroppedImage }`.
  - The test-id cascade starts at the root: `--frame` (it takes no own test id), `--viewport`, `--image`, `--selection`, `--grid` (an own test id wins). Nothing renders without a root test id.
  - `@radix-ui/react-compose-refs` merges the image refs.
- **Tests:**
  - 8 unit tests (`ImageCropper.test.tsx`), 4 geometry tests and 3 export tests (`lib/*.test.ts`).
  - 13 e2e scenarios: 2 screenshots, exact-pixel exports (centred, dragged +40, max zoom dragged past the edge, portrait switch), output sizes, unreadable-file recovery, aspect on a 240 px viewport, click focuses + Shift+Arrow ×4, aria-valuetext change, controlled keyboard sync, controlled reject.
  - Stories (`Inputs/ImageCropper`): Avatar, Landscape, With File Upload, Controlled, Geometry. Each goes through a local `Example` wrapper with inline arrows.
- **Consumers:**
  - One: core-frontend `AvatarCropDialog.tsx` + `AvatarCropDialogContent.tsx`. It uses `outputSize={{512,512}}`, `minZoom={1}`, `maxZoom={3}`, root `className="contents"`, and `ImageCropperContext` → `api.ready`, `api.zoom` / `api.setZoom` with a DS Slider, and `api.getCroppedImage({ type: 'image/webp', quality: 0.9 })`. It also owns the source `File` (`useState(file)`, `useFilePreviewUrl(source)`).
  - gen-ui excludes ImageCropper (`packages/gen-ui/src/tests/coverage.test.ts:87`).

## 3. Goals

### 3.1 Kernel (`packages/behaviors/src`)

Ported files start with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and get a `THIRD_PARTY_NOTICES.md` entry (R194). UI SDK names are kept.

- **`image/cropImage.ts`** (new folder, exported from the root barrel, R189). It ports `foundation/image/crop.ts` with DS `exportCrop` semantics:
  - Signature: `cropImage(source: HTMLImageElement | Blob | string, crop: ImageCrop, options?: CropImageOptions): Promise<Blob | null>`.
  - `CropImageOptions = { width?, height?, type?: 'image/png' | 'image/jpeg' | 'image/webp', quality? }`. `width`/`height` default to the rounded crop size (UI SDK), and when given they must be positive safe integers (DS `validateOutputSize`, `RangeError`). `type` defaults to `'image/png'`, `quality` to 0.92 (DS).
  - A `Blob` or `string` is decoded through an `HTMLImageElement`: an object URL that is revoked afterwards, and `crossOrigin='anonymous'` for a string. This is the same decode path as the displayed `<img>`, so `naturalWidth` and EXIF orientation match the crop's coordinates. An `HTMLImageElement` is drawn as is, if it is `complete` with a natural size.
  - It draws `drawImage(img, x, y, w, h, 0, 0, W, H)` with the fractional source rect, `imageSmoothingQuality = 'high'`, and a `canvas` from the source's document (not `OffscreenCanvas`, so jsdom tests run).
  - It returns `Blob | null`, never throwing for a taint, a missing context, a size clamp or a decode failure (DS). A crop without a positive size throws `RangeError` (UI SDK).
  - Dropped from UI SDK: rotation, flip, `shape: 'circle'`, `name`/`File`, the `ImageBitmap` path. They can be added back when asked.
  - `ImageCrop = { x: number; y: number; width: number; height: number }` is in source px, as floats.
- **`primitives/imageCropper/imageCropperGeometry.ts`** (new, pure, with no DOM). The plan's Task 2 interface is the authority for exact signatures. The state model is **source px** (R186), and DS's viewport-px numbers are derived from it:
  - `coverSize(natural, frame)` = DS `getCropperGeometry().viewport`, ported from our own DS code (no notice).
  - `fullCrop(natural, aspect)`: the largest centred crop of that aspect (UI SDK `largest` / `centered`).
  - `cropAt(natural, aspect, zoom, center)`: size `fullCrop / zoom`, then clamped inside the image.
  - `zoomAbout(crop, natural, aspect, nextZoom, anchor)`: the anchor (source px) stays still. It is Zag's `updateZoom` (`machine.mjs:509-512`) re-expressed in source px, clamped (zoom-in clamping is a no-op, because the anchor lies inside the crop).
  - `panBy(crop, natural, delta: Point, scale, zoom)`: viewport-px deltas, image follows pointer, so the crop moves `−d·scale/zoom`.
  - `pinchStep(crop, natural, aspect, zoom, nextZoom, anchor: Point, panDelta: Point, scale)`: one pinch move in Zag's order. The anchor and the pan apply unclamped, then the crop is clamped once. Composing `zoomAbout` and `panBy` would clamp twice and differ when a zoom-out overshoots an edge and the pan pulls back.
  - `paint(crop, zoom, natural, frame)` → `{ viewport: Size, selection: ImageCrop, offset: Point }`. This is `ox = cx − vw/2 − zoom·(crop.x/s − vw/2)` with `s = natW/vw` and `cx = (vw − fw)/2` (the inverse of `ImageCropper.tsx:110-119`), so the paint matches DS to the pixel.
  - `viewportToSource(point, crop, zoom, natural, frame)` gives the wheel and pinch anchors.
  - `pinchZoom(zoom, dist, lastDist, min, max)`: Zag's curve, with `MIN_PINCH_DISTANCE` 1, the scale clamped to [0.5, 2], and power 2.
  - `stepZoom(zoom, direction, min, max)`: ±0.1.
  - `nudge(event, rtl)`: 1 / Shift 10 / Ctrl·Meta 50, `null` for Alt.
  - `selectionValues(crop: ImageCrop | null, natural, zoom)` → `{ now, max, text }`, the DS formulas. For `null` it gives `{ now: 0, max: 0, text: 'Image position X 0, Y 0 pixels. Zoom {round(zoom·100)}%.' }` (§2).
  - `rootDescription(...)` gives the DS root `aria-description` text.
  - `zoom` is stored exactly and never derived from the width, so there is no `1.7000000000000002` drift.
- **`primitives/imageCropper/imageCropperPrimitive.ts`** (port of the UI SDK `image-cropper-api.ts` + `image-cropper.ts` frame-mode subset with Zag's numbers, controller dropped):
  - **Options.**
    - `aspectRatio` (finite and greater than 0; default 1).
    - `zoom` / `defaultZoom` (1) / `onZoomChange(zoom, details: ChangeDetails<ImageCropperZoomReason>)`.
    - `minZoom` (1) / `maxZoom` (5).
    - `onCropChange(crop: ImageCrop | null, details: { reason: ImageCropperCropReason; event?: Event })`, a notification: no `cancel`, conventions §2. It fires once per loaded src, including inside the mount commit for a cached image (R196). `controlled: ['zoom']`.
    - `options: ['aspectRatio', 'minZoom', 'maxZoom']` in the `definePrimitive` config. `createParts` only recognises state keys, `default<Key>` and `on<Key>Change` by itself, so without this the three would land on the root `<div>` as unknown attributes.
    - `sync` stays pure: it only validates (throws `RangeError`). It runs inside every part's snapshot read, many times per render, and twice under StrictMode, and it cannot see the previous options. The kernel applies a defined controlled `zoom` raw after `sync`, so the primitive reads the zoom through one clamping selector wherever it uses it.
  - **Reasons.**
    - `ImageCropperZoomReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative'`.
    - `ImageCropperCropReason = 'image-load' | 'image-error' | 'drag' | 'pinch' | 'wheel' | 'step-key' | 'zoom-key' | 'zoom-input' | 'aspect-ratio-change' | 'imperative'`.
    - `zoom-input` and `aspect-ratio-change` are new kernel words (UI SDK spellings, R188).
  - **State:** `{ src: string | null, status: 'loading' | 'loaded' | 'error', natural: Size | null, frame: Size | null, zoom: number, crop: ImageCrop | null, panning: boolean, pinching: boolean }`. The `crop` size is always `fullCrop/zoom`. Derived values (`ready = loaded && frame && crop`, the paint) are selectors, never stored.
  - **Slots:**
    - `root`: `role=group`, the DS labels, `aria-description`, `aria-controls`, `aria-busy`, `data-state`, `data-panning`.
    - `frame`: measured with a ResizeObserver + `getBoundingClientRect` in `bind` (OB-IC12 copied). The guard `el.ownerDocument.defaultView?.ResizeObserver`. `aspect-ratio` comes from the option.
    - `viewport`: `role=presentation`, `data-panning`, width and height = the cover size, the static style `overflow:hidden; touch-action:none; user-select:none` (R198), the pan as a React `pointerdown` slot handler (R197), and a native non-passive `wheel` in `bind` (React wheel listeners are passive).
    - `image`: no slot props. `src` reaches the `<img>` as a normal attribute (a slot prop would be filtered off the DOM, as `usePart` drops `def.props`); attrs read `view.props.src`. `role=presentation`, `aria-hidden`, `draggable=false`, `data-state` keyed `state.src === view.props.src ? status : 'loading'`, the transform, the static style `pointer-events:none; user-select:none; will-change:transform` (R198). `bind` watches load and error and checks a cached image at bind and once more in a microtask (the avatar `watchImage` pattern and `imageStatus` reused, plus the DS guard `el.currentSrc === el.src`, both DOM properties). The image slot emits no `id`, so a consumer `id` passes straight through.
    - `selection`: `role=slider` and the DS ARIA, the crop rect in viewport px with `position:absolute; touch-action:none`, `visibility:hidden` while `frame` is null (R198), `data-panning`, keydown, and a pointerdown that only focuses (R197).
    - `grid`: `aria-hidden`.
  - **API:** `getCrop()`, `getZoom()`, `isReady()`, plus the internal handlers. There is no public `setZoom`/`setCrop` on the lab surface (§12). `imperative` stays kernel-only.
  - **Gesture (R187).** One pointer map on the viewport (UI SDK `image-cropper-api.ts:390-500` structure, the kernel `viewport.ts:261-317` pattern). Document `pointermove`/`pointerup`/`pointercancel`, no capture, no coalescing, threshold 0. UI SDK listens on the element and cancels on Escape; the lab follows the document and has no Escape (§5).
    - 1 pointer pans (a mouse needs button 0; a non-primary touch is ignored).
    - A second pointer pressed on the viewport ends the pan and starts a pinch with Zag's incremental curve, anchored at the live midpoint (OB-IC5, OB-IC15). Each move runs `pinchStep`, then stores the distance and midpoint whether or not it passed the 1 px threshold (Zag).
    - When a pinch drops to 1 pointer, it ends with no pan until a new press (what Zag's unreachable branch would do).
    - A wheel, key zoom or nudge during a pan rebases the pan start to the current crop and pointer (UI SDK `begin()`, `image-cropper-api.ts:650`), so the next move does not jump. DS ignores them (OB-IC15).
    - `pointercancel` ends the gesture (OB-IC6).
    - The viewport has `touch-action: none`, as Zag's inline style does.
    - Cleanup runs on disconnect (StrictMode and `<Activity>` safe).
  - **Controlled zoom with an anchor (R185, R195).** DS's transaction, settled at the commit that follows each request:
    - A wheel, pinch, key or source-change request computes its anchored crop and stores `pending = { zoom, crop, reason, event }` before it calls `onZoomChange`. While `pending` exists, the next request starts from `pending.zoom` / `pending.crop`, so back-to-back events before a commit compound as in DS.
    - Each controlled request bumps a request counter that the kernel React root keeps in React state, set in the same event as the owner's `setZoom`. Both land in the same update lane and commit (as Zag's `context.set` and the owner's update do in DS), so the root always re-renders and `setOptions` runs after a request, rejected or not. A store write would not do: `useSyncExternalStore` renders it in the sync lane, a commit ahead of the owner's continuous-lane wheel or pointer update.
    - An `onOptions` listener (subscribed in `onConnect`; precedents `selectPrimitive.ts:1104`, `scrollAreaPrimitive.ts:448`) runs after `setOptions` in the root's layout effect. It keeps the previous committed `zoom` and `aspectRatio`. With `pending`: a controlled zoom equal to `pending.zoom` writes `pending.crop` with `store.set` and fires `onCropChange(crop, pending.reason)`; an unchanged zoom is a rejection and moves nothing; any other value re-scales about the crop centre (`zoom-input`). It clears `pending` either way. Without `pending`, a changed controlled zoom re-scales about the centre (`zoom-input`). The write re-renders before paint.
    - `pending` is also cleared by a pan or nudge, and on disconnect. There is no timer.
    - An owner that defers its update (`startTransition`) is a rejection at the request's commit, and its later value re-centres. DS does the same (§2).
    - A `cancel()` or rejection moves nothing: the zoom and the position stay (DS's restore, now native through `createChange`). `useCropperMachine`'s restore hack is not copied.
    - Every `zoomAbout`, `cropAt` and `pinchStep` call is guarded on `crop` and `natural` being non-null.
  - **Source change** (DS resets at the change, not at load; §2):
    - A new `src` that replaces an earlier one sets `status: 'loading'`, `natural: null` and `crop: null`, fires `onCropChange(null, 'image-load')`, and at once requests zoom `clamp(defaultZoom)` with reason `image-load` (uncontrolled: written; controlled: a request as above, with `pending.crop = null`; `onZoomChange` only if it differs; OB-IC11). So the zoom has reset before the new image loads, and also when it then fails.
    - The **first** `src` of an instance requests no zoom, so a controlled first value stands (DS: the mount reset restores the mount-time zoom; conventions §1, never fire on mount).
    - On load, it sets `natural` and centres the crop at the current zoom: `onCropChange(crop, 'image-load')` exactly once per src, keyed (`cropFor === src`, UI SDK `image-cropper-api.ts:286-298`) so a StrictMode re-bind does not fire it twice. The load requests no zoom.
    - An error gives `onCropChange(null, 'image-error')`.
  - **Frame resize** changes only the paint. The crop, zoom and callbacks stay (OB-IC7). An `aspectRatio` change (seen by the same `onOptions` listener) re-centres the crop at the current zoom with `cropAt(...)` and fires `onCropChange(crop, 'aspect-ratio-change')` once, with no zoom reset (OB-IC7).
  - **Keys** (selection, ready only):
    - `+`/`=` and `-`/`_` give ±0.1 about the crop centre, ignored when Ctrl, Meta or Alt is held (OB-IC4).
    - The arrows nudge with the step from `nudge`, swapped in RTL by the computed `direction` (OB-IC14). Alt+arrow returns unhandled.
    - Each handled key calls `preventDefault`. The keydown returns early when `defaultPrevented` (OB-IC9).
  - **Wheel:** always `preventDefault`. It does nothing when not ready or when `deltaY === 0` (OB-IC3). Otherwise it steps ±0.1 at the pointer, against the live viewport rect (OB-IC13 copied). It works during a pan (OB-IC15).
- **React** (`primitives/imageCropper/ImageCropper.tsx`, via `createParts`, Canvas precedent): `ImageCropperRoot`, `ImageCropperFrame`, `ImageCropperViewport`, `ImageCropperImage`, `ImageCropperSelection`, `ImageCropperGrid`, `useImageCropperState`. Export them from `react/primitives.ts` and `react/index.ts`.
- **Root exports** (`src/index.ts`, `src/index.test.ts`): `cropImage`, `CropImageOptions`, `ImageCrop`, `ImageSource`, `imageCropper`, `ImageCropperOptions`, `ImageCropperState`, `ImageCropperZoomReason`, `ImageCropperCropReason`. The geometry functions are not exported.

### 3.2 Lab (`packages/design-system/src/lab/ImageCropper/`)

- **Files:** `ImageCropper.tsx` (root), `ImageCropperViewport.tsx` (frame + viewport), `ImageCropperImage.tsx`, `ImageCropperSelection.tsx`, `index.ts`, `API.md`, `ImageCropper.test.tsx` and `ImageCropper.stories.tsx`. `ImageCropperGrid` is re-exported from DS `components/ImageCropper/ImageCropperGrid.tsx`, which is Ark-free: it imports only `cn` and `testId`, and the gate checks it. It moves into the lab file at the swap.
- **Public API** (R184):

```tsx
<ImageCropper                                   // div[role=group][data-slot=image-cropper]
  aspectRatio?: number                          // default 1, finite > 0, else RangeError (replaces outputSize)
  zoom? defaultZoom? onZoomChange?(zoom, ImageCropperZoomChangeDetails)   // §1 triad, §2 cancelable
  minZoom? maxZoom?                             // kept, same validation
  onCropChange?(crop: ImageCropperCrop | null, ImageCropperCropChangeDetails)   // NEW notification
  ref / id / className / data-testid / ...div props
>
  <ImageCropperViewport className style>        // className + style → frame; ref, id, data-*, aria-*, handlers → viewport
    <ImageCropperImage src alt crossOrigin onLoad onError ref />   // rest → img
    <ImageCropperSelection aria-label ref>      // rest → slider
      <ImageCropperGrid />
    </ImageCropperSelection>
  </ImageCropperViewport>
  {consumer controls}                           // plain children; no render prop
</ImageCropper>

cropImage(source: HTMLImageElement | Blob | string, crop: ImageCropperCrop, options?: CropImageOptions): Promise<Blob | null>
```

- **Types:**
  - `ImageCropperProps`, `ImageCropperViewportProps`, `ImageCropperImageProps`, `ImageCropperSelectionProps`, `ImageCropperGridProps`.
  - `ImageCropperCrop` (= kernel `ImageCrop`).
  - `ImageCropperZoomChangeDetails` / `ImageCropperZoomChangeReason` = `'wheel' | 'pinch' | 'zoom-key' | 'image-load'`.
  - `ImageCropperCropChangeDetails` / `ImageCropperCropChangeReason` = `'image-load' | 'image-error' | 'drag' | 'pinch' | 'wheel' | 'step-key' | 'zoom-key' | 'zoom-input' | 'aspect-ratio-change'`.
  - `CropImageOptions`.
  - The zoom details are the kernel `ChangeDetails` passed through as is. One typed cast per callback narrows the kernel union (R134, R135).
- **Readiness.** `crop !== null` replaces `api.ready` for consumers. The crop exists from load (it needs no layout), and `onCropChange` is its load notification (R196). `aria-busy`, `tabIndex` and the selection's `aria-disabled` key on the kernel `ready` (loaded + measured).
- **Look:**
  - The DS class strings are copied verbatim.
  - Zag's static inline styles are the kernel's (R198), so the lab adds no stand-in classes for them and `lookParity` needs no `labOnlyClasses`.
  - Only runtime geometry is inline from the lab side (R160): the frame `aspect-ratio`, the viewport width and height, the image `transform`, and the selection `left/top/width/height`.
- **Test ids and analytics** (conventions §11, unchanged from DS):
  - The cascade covers `--frame`, `--viewport`, `--image`, `--selection` and `--grid`. An own test id wins, except on the frame.
  - `ref` and rest props go to the viewport, the img and the selection.
  - The root `id` is used verbatim, and seeds the part ids `${id}-viewport` / `${id}-selection` (conventions §11, as lab Dialog / Drawer `seedIds`); without one the kernel `useId()` ids stand.
  - A part `id` wins for its part (R199). The kernel throws in DEV when a non-root part that emits an `id` gets a consumer one, so the lab Viewport and Selection register their `id` with the lab root through a lab-private context (DS `useImageCropperPartId`, lab Field precedent) and strip it from the kernel part. The root passes kernel `ids` from the registered ids over the seeded ones, so `aria-controls` and the element ids agree. The image id passes through (no slot id).
  - `useMergedRef` replaces `@radix-ui/react-compose-refs`.
- **Docs.** `API.md` (props, types, every named item: OB-IC1…OB-IC14 with fixed or copied, R184–R193) and the `MIGRATION.md` section.
- **Stories** (`Behaviors Lab/Components/ImageCropper`, R193):
  - The same five story names as DS, lab half above the DS half (`import * as DsStories`). They use the lab Slider, the lab FileUpload + `useFilePreviewUrl`, and DS `Button`.
  - The same test ids as the DS stories (`cropper`, `cropper-zoom`, `cropper-save`, `cropper-upload`, `cropper-replace`, `cropper-result`, `cropper-lock-zoom`), so the DS e2e ports at the swap by story id alone.
  - Named handlers, no `Example` wrapper.
- **Primitive story:** `lab/primitives/ImageCropper.stories.tsx` (`Behaviors Lab/Primitives/ImageCropper`), unstyled.

### 3.3 Probes

Against Storybook :6007, DS story `inputs-imagecropper--*` vs lab story `behaviors-lab-components-imagecropper--*`, following `image-cropper.md` §6 and `kernel-fit.md` §6 (merged into P1–P20 in the plan), recorded in `2026-12-02-behaviors-lab-step12-measurements.md` (R191).

## 4. Breaking changes vs DS

### `image-cropper-api` (ImageCropper)

Counts are consumer uses in `~/Projects/wallarm` (worktree copies excluded). "Report" means the migrator reports each site for a manual edit.

| # | Before → after | Codemod | Uses |
| --- | --- | --- | --- |
| 1 | `<ImageCropperContext>{api => …}</ImageCropperContext>` and the type `ImageCropperApi` are removed (conventions §12). `api.zoom` / `api.setZoom` → a controlled `zoom` + `onZoomChange`. `api.ready` → `onCropChange` into state and `crop !== null`. `api.getCroppedImage(o)` → `cropImage(img, crop, { width: W, height: H, ...o })` with the cropper's loaded `<img>` (a `ref` on `ImageCropperImage`); `ImageCropperContextProps` is removed too | report: new state and an image ref are needed, and the shape varies per consumer. Recipe in `MIGRATION.md` (AvatarCropDialog before → after) | 1 (core-frontend `AvatarCropDialog.tsx` + `AvatarCropDialogContent.tsx`; with the `<img>` ref its test's `drawImage(preview, …)` and `toBlob` mocks still apply) |
| 2 | `outputSize={{ width: W, height: H }}` → `aspectRatio={W / H}`. W × H moves to the `cropImage` call | yes for a literal or a same-file `const` (`OUTPUT_SIZE`): emit `aspectRatio`, keep the const for the export, and report the export site | 1 |
| 3 | `api.reset()` removed → remount with `key` (re-centres and resets zoom), or set a controlled `zoom` | report | 0 (DS story only) |
| 4 | type `ImageCropperExportOptions` → `CropImageOptions` (adds optional `width` / `height`; `quality` default 0.92 kept) | rename type imports | 0 |
| 5 | type `ImageCropperSize` removed (no prop takes it) | report: inline `{ width: number; height: number }` | 0 |
| 6 | `ImageCropperViewport` `style` now lands on the frame (it used to land on the inner viewport, merged with the computed width/height). `className` already did | report | 0 |
| 7 | Zag markup gone: `data-scope` / `data-part`, `image-cropper:` ids (root `id` is verbatim), root `dir="ltr"` (children now inherit the page direction, OB-IC14), root `aria-live` (OB-IC10), `data-fixed` / `data-shape` / `data-pinch` / `data-dragging` / `data-measured` / `data-ready` / `data-flip-*` / `data-ownedby`, viewport and selection `data-disabled` (OB-IC2), root `--crop-*` / `--image-*` variables | report: grep CSS and tests for `[data-scope="image-cropper"]`, `--image-zoom`, `--crop-` | 0 found |
| 8 | Behavior fixes OB-IC1, OB-IC3–OB-IC9, OB-IC11, OB-IC14–OB-IC16: the grabbing cursor, no zoom-out on a horizontal swipe, browser zoom keys pass through, the pinch anchor after a scroll, `pointercancel`, a resize or aspect change keeps zoom and pan, the exact export rect, consumer handlers can veto, a source change resets to `defaultZoom`, RTL arrows, a working pinch plus wheel and keys during a pan, and a loading description during a swap or an error | report text | 1 (unaffected) |

Not breaking: `onZoomChange(zoom)` → `(zoom, details)` (an extra argument), `onCropChange`, `cropImage`, the new types, and the `data-panning` attribute on the viewport.

### At the swap (DS-internal, appended to `MIGRATION.md` "At the swap" by the lab task)

- `components/ImageCropper/*` is replaced by the lab files. `ImageCropperGrid.tsx` moves into the lab.
- `useCropperMachine.ts`, `ImageCropperProvider.tsx`, `ImageCropperContext.tsx`, `lib/exportCrop.ts` (→ kernel `cropImage`) and `lib/geometry.ts` (→ kernel geometry) are deleted, with their tests. `exportCrop.test.ts` cases live on in the kernel `cropImage` tests.
- The DS e2e keeps its story names and test ids. The unit test's CSS-variable assertions go (the lab tests replace them).
- The story docs text drops `ImageCropperContext`.
- `@radix-ui/react-compose-refs` leaves `package.json` if nothing else imports it.
- The core-frontend migration follows row 1.

## 5. Non-goals

- Editing, removing or re-exporting any DS component or theme file. The only DS import is the Ark-free `ImageCropperGrid.tsx`.
- A `crop` / `defaultCrop` triad, `onCropCommit`, box mode, resize handles, rotation, flip, a circle export, a `shape` prop, `disabled`, a `create<Name>Controller()`, a zoom part, an `imperative` public reason. All of these are additive later (conventions §0.1, §12, §14).
- Fixing the wheel step for trackpads (OB-IC13): user's call (R190).
- Measuring through ancestor transforms (OB-IC12).
- Escape cancelling a pan (UI SDK). DS has none, and Escape must reach an enclosing Dialog.
- Committed e2e or screenshot baselines (R97).

## 6. Anti-goals

- Ark, Zag, `@tanstack/*` or a new runtime dependency reachable from lab or behaviors code (`noArk.test.ts`). Zag source is not copied: the Zag numbers are re-derived from the cited lines.
- `@radix-ui/react-compose-refs` in the twin (the gate does not cover `@radix-ui`, `kernel-fit.md` R4; widening it is out of scope because `lab/Field/FieldAction.tsx` already imports `@radix-ui/react-slot`).
- Any diff under `packages/design-system/src/components/**` or `src/theme/**`.
- A render-prop context, a public context hook, a `use<Name>Api` (§12).
- `ref.current` in render, hand memoization, new React Compiler bailouts. The DS `lastReset` / `lastSource` layout-effect refs are not copied, because the primitive owns that state.
- A viewport-px offset as stored state (it does not survive a resize).
- Inline `style` beyond runtime geometry (R160).
- An unnamed deviation from the oracle in DOM, ARIA, keys, pointer, timing, export pixels or look.

## 7. Decisions (numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R183 | Order: (1) kernel `cropImage`; (2) kernel geometry with a Zag-equivalence test; (3) the `imageCropper` primitive and React parts, in three plan tasks (state and parts; gestures; the controlled transaction); (4) the lab twin with tests, `API.md` and `MIGRATION.md`; (5) the lab stories; (6) the probes and README. Task 0 records the DS baseline first and confirms each candidate fix reproduces. A fix that does not reproduce is dropped from `API.md` (step 11 R179 rule). | Low. |
| R184 | Public API: the `zoom` triad (kept, with details) + an `onCropChange` notification + a `cropImage` export, replacing `ImageCropperContext` (§12). `outputSize` becomes `aspectRatio`. Resolves the recon split: `kernel-fit.md` keeps `outputSize`, `image-cropper.md` moves to `aspectRatio`. The export size belongs to the export call, `aspectRatio` is UI SDK's option name, and a root `outputSize` would be dead weight once export leaves the component. A full `crop` triad (restore a saved crop, reset without a remount) is additive later, and both recons defer it. | Medium: 1 consumer rewrite, already required by §12. |
| R185 | Controlled zoom keeps DS's transaction semantics natively. A request stores a pending anchored crop, and the next request before a commit builds on it. The commit after the request settles it in an `onOptions` listener (R195): an accepted value applies it (the wheel or pinch anchor survives), a rejected or cancelled request moves nothing, and any other controlled change re-scales about the crop centre (Zag `SET_ZOOM`) with crop reason `zoom-input`. No timer. This replaces `useCropperMachine`'s restore-before-paint hack. Neither recon caught the anchor: plain `createChange` would re-centre every accepted wheel. | Medium: probe P8 and the Controlled story pin it. |
| R186 | The state is in **source px** (UI SDK model), with `zoom` stored exactly and the crop size derived as `fullCrop/zoom`, unrounded (UI SDK's integer rounding is dropped: DS exports sub-pixel, and rounding makes high-zoom pans jump). Zag's viewport-px paint is derived by the inverse closed form, so the transform is pixel-identical. A geometry test drives a reference viewport-px model (Zag `updateZoom` / `clampOffset` / nudge / pinch formulas written in the test from the cited lines) and the source-px model through the same random sequences, and asserts equal paints within 1e-9 px. | Medium: the pixel parity of every probe rests on it. |
| R187 | Input: one pointer map on Pointer Events with Zag's numbers. Pan follows the document without capture (Zag). Pinch uses Zag's incremental `clamp(scale, 0.5, 2)^2` curve, not UI SDK's `zoom₀·d/d₀`, with the pan delta at the midpoint, clamped once per move (`pinchStep`). A pinch start ends the pan, and the remaining finger does not pan until a new press. DS never reaches its pinch (OB-IC15, correction above), so the curve and the lift rule are code-verified from Zag's source, not probed. `bindDrag` is not used, because a drag session refuses the second pointer. Kernel `createViewport` is not used, because there the wheel pans and the zoom is multiplicative. | Medium: probe P9 records DS's pan-only result; the lab pinch is pinned by tests; iOS is a manual row. |
| R188 | Reasons. Zoom: `wheel`, `pinch`, `zoom-key`, `image-load`. Crop: `image-load`, `image-error`, `drag`, `pinch`, `wheel`, `step-key`, `zoom-key`, `zoom-input`, `aspect-ratio-change`. `zoom-input` and `aspect-ratio-change` join the kernel vocabulary with their UI SDK spellings (`API_CONVENTIONS.md` §4 amended). There is no `resize` reason, because a resize never changes the crop. `imperative` is kernel-only. | Low. |
| R189 | `cropImage` lives in the kernel (`src/image/`, framework-free, a UI SDK `foundation/image` port). It accepts `HTMLImageElement \| Blob \| string`, which resolves the recon split (`image-cropper.md`: img only; `kernel-fit.md`: all three). The recipe passes the consumer's loaded preview `<img>` (a ref), not its `File`: the element is drawn without a second decode, as DS `getCroppedImage` did, so the core-frontend test that asserts `drawImage(preview, …)` holds (final-review ruling; a `File` decodes a new image). It returns `Blob \| null` (DS, and the consumer already handles `null`), not UI SDK's throwing `File`. Blobs and strings decode through an `<img>`, the same path as the preview, so the crop coordinates match. | Low. |
| R190 | Wheel parity: ±0.1 per event by sign, at the pointer (OB-IC13 copied). UI SDK's `exp` curve would change how a mouse notch feels, so it is the user's call after the swap, reported in the final summary. `deltaY === 0` is ignored (OB-IC3 fixed). | Low. |
| R191 | Probes into `2026-12-02-behaviors-lab-step12-measurements.md`, per the merged checklist (P1–P20 in the plan). Run first: OB-IC1 (the cursor during a pan), OB-IC3, OB-IC4, OB-IC5, OB-IC6, OB-IC7, OB-IC8 (the Landscape export rect in its 280 px frame at the default 1280×720 viewport), OB-IC11, OB-IC15 and OB-IC16. Each named fix is kept only if it reproduces; for one that does not, the lab implements the observed DS behavior instead. | Low. |
| R192 | Root markup resolves the recon split. `aria-live` is dropped (OB-IC10, `kernel-fit.md` wins: it only mis-announces consumer content). The root `aria-description`, `aria-roledescription`, `aria-label` and `aria-controls` are kept (cheap, string-for-string parity). The root `--crop-*` / `--image-*` variables are dropped, because no DS CSS reads them (`image-cropper.md` wanted to keep them for the DS test, which is an oracle internal; the lab tests assert the transform). The frame is measured with `getBoundingClientRect`, as DS does (OB-IC12 copied; `kernel-fit.md`'s `offsetWidth` fix would break the DS-style jsdom mocks and the documented limitation). | Low. |
| R193 | Stories: the five DS names, the DS test ids, named handlers, no `Example` wrapper (the DS stories' wrapper and inline arrows are not copied). Each story holds its own state with hooks and lays out its controls inline. The Save handler calls `cropImage(source, crop, { width, height })` and shows the result as `cropper-result`, as DS does. | Low. |
| R195 | The R185 transaction lives in an `onOptions` listener, never in `sync`. `sync` is a pure render-time projection (`definePrimitive.ts:8`), read by every part's snapshot many times per render; side effects there would repeat per read and twice under StrictMode, and it cannot see the previous options. The listener runs once per commit after `setOptions`, compares the previous and next `zoom` / `aspectRatio`, writes `crop` with `store.set` and fires `onCropChange` once. The kernel React root's request counter (React state, same lane as the owner's update) guarantees a commit after every request. | Medium: plan Task 5 pins it (StrictMode once, two wheels before a commit, rejection). |
| R196 | `onCropChange` is a load notification, like Avatar `onStatusChange`: it fires once per loaded src, including inside the mount commit for a cached image (the ref-time `bind` sees it complete), and never for a resize. That is a named exception to conventions §1 "never fire on mount": the crop is the consumer's only way to learn it, since there is no getter on the lab surface. `onZoomChange` keeps the rule (the first src requests no zoom). | Low. |
| R197 | Press routing. The pan is a React `pointerdown` slot handler on the viewport (Zag's `getViewportProps().onPointerDown` is a React prop too), and the selection's built-in `pointerdown` only focuses. Zag's selection `preventDefault` moves into the pan handler, called after the pan starts when the target is inside the selection (always, in fixed mode). So a plain press focuses and pans, and a consumer `onPointerDown` that calls `preventDefault` on the Selection or the Viewport skips both (kernel order: consumer first, `defaultPrevented` skips built-ins). A native `bind` listener would run before React's delegated handlers and could not be vetoed, and a pan slot handler behind a selection that always prevents would never run. | Low: plan Task 4 tests a plain press and a vetoed press. |
| R198 | Zag's static inline styles are kernel-owned, emitted as slot `style` from pure state (the canvas precedent paints `overflow:hidden;touch-action:none;user-select:none` in the kernel): viewport `overflow:hidden; touch-action:none; user-select:none`; image `pointer-events:none; user-select:none; will-change:transform`; selection `position:absolute; touch-action:none`, plus `visibility:hidden` while `frame` is null. A framework-free kernel cannot emit Tailwind, and an unstyled kernel consumer would otherwise lose `touch-action:none` and get an immediate `pointercancel` on touch. R160 governs the lab's own inline style and is unchanged. | Low. |
| R199 | Part ids follow DS `useImageCropperPartId`: lab Viewport and Selection register their `id` with the lab root through a lab-private context and do not pass it to the kernel part; the root passes kernel `ids` from the registered ids, else ids seeded from the root `id`, else the kernel `useId()` ids. | Low: the ported DS test 4 also asserts `aria-controls`. |
| R194 | Ports and notices. A header and a `THIRD_PARTY_NOTICES.md` entry for `src/image/cropImage.ts` (`foundation/image/crop.ts`) and `src/primitives/imageCropper/imageCropperPrimitive.ts` (`components/image-cropper/{image-cropper-api,image-cropper,image-cropper-parts}.ts`), plus `fullCrop`/`cropAt` in the geometry file (`image-cropper-geometry.ts`) and any ported cases of `packages/core/test/image-cropper.test.ts`. Zag-derived numbers are written fresh from the recon tables and cited, with no header. DS-derived code (`getCropperGeometry`, `exportCrop`) is our own. | Low. |

## 8. Constraints

Everything in steps 1–11 applies:
- the lab layout and the `index.ts` / `API.md` / test / story set per widget; `API_CONVENTIONS.md` binding;
- `noArk.test.ts`; React Compiler with 0 new bailouts (`pnpm compiler:audit` in both packages; the pre-existing DS bailout in `src/utils/syncLayerZIndex.ts` and the 2 biome warnings in `lab/FileUpload` are not ours); no new dependencies;
- `data-testid` locators only, never `data-slot` or `data-scope`;
- behaviors tests with `cd packages/behaviors && npx rstest run <path>`, DS with `cd packages/design-system && npx rstest run src/lab`;
- probes against Storybook :6007 with headless playwright-core, scripts in the scratchpad, never committed (R97).

Every file with ported code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a `packages/behaviors/THIRD_PARTY_NOTICES.md` entry. No figma URLs. Commit types refactor / test / docs; never push.
