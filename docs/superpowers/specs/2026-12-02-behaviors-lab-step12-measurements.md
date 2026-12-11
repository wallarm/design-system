# Behaviors Lab, step 12: measurements

Spec: [`2026-12-02-behaviors-lab-step12-image-cropper-design.md`](./2026-12-02-behaviors-lab-step12-image-cropper-design.md).
Recon: [`2026-12-02-behaviors-lab-step12-recon/`](./2026-12-02-behaviors-lab-step12-recon/).

## Method

- **Date:** 2026-12-02.
- **Commit:** `33b5205f` for the oracle baseline (DS components unchanged since `96729bcc`). The lab
  columns are filled by the task that builds each piece; Task 8 reruns every probe on the final tree
  (§ Final rerun).
- **Storybook:** dev server on `http://localhost:6007` (this worktree), stories loaded through
  `iframe.html?viewMode=story&id=inputs-imagecropper--<story>` (`avatar`, `landscape`,
  `with-file-upload`, `controlled`, `geometry`), default args.
- **Browser:** headless `playwright-core` 1.63.0, Chromium 153.0.8010.12, viewport 1280×720 unless a
  row says otherwise, a new context per row. Touch rows use a `hasTouch` context and CDP
  `Input.dispatchTouchEvent` (one event per changed point; a `touchMove` that lists fewer points
  releases the missing ones).
- **Ready:** a row starts once `cropper-save` is enabled (the e2e `waitForImage`). Each read waits
  two animation frames.
- **Reads:** zoom = the Slider thumb `aria-valuenow` (`cropper-zoom--thumb`) or the `Zoom N%` in the
  selection `aria-valuetext`; image = the `cropper--image` bbox `[x, y, w, h]` in CSS px;
  `prevented` = the final `defaultPrevented` of the event object, recorded by a capture-phase
  document listener and read after dispatch.
- **Probe:** scratchpad `step12/probes/baseline.mjs` (output `step12/baseline.json`), never committed
  (R97). Each section can be rerun alone (`node baseline.mjs ic1 ic3 …`).
- The "Oracle baseline" section is DS only (scenario, DS observed, verdict). The lab columns, the
  verdict ("equal" or the named item) and the oracle row (a DS test or e2e `file:line`, or a recon
  or baseline row) are in § Final rerun, which reruns every baseline row on both sides.

## Oracle baseline

### Decisive probes (run first, R191)

Verdicts bind Tasks 1–8 (plan "Task 0 verdicts"). **Reproduced** keeps the named fix. **Code-verified**
keeps the fix without a browser reproduction, as the brief allows.

| Id | Scenario | DS observed | Verdict |
| --- | --- | --- | --- |
| OB-IC1 | Geometry: `mouse.down` at the viewport centre, move +20 px, read before `mouse.up` | viewport `cursor: grab`; `data-panning` on root ✓, selection ✓, viewport ✗; selection `cursor: grab` | **reproduced** |
| OB-IC3 | Avatar: `+` (110 %), then `page.mouse.wheel(40, 0)` over the viewport | zoom 110 % → **100 %**; wheel `defaultPrevented` true | **reproduced** |
| OB-IC4 | Avatar, selection focused: `Control+=`, `Meta+=`, `Control+-`, `Alt+=` in turn | 100 → 110 → 120 → 110 → 120 %; every key `defaultPrevented` true | **reproduced** (Ctrl, Meta and Alt all zoom) |
| OB-IC5 | Avatar at zoom 1.5 (`+` ×5), page scrolled (`scrollTop` 1140, cropper centred on screen); CDP pinch with **both touches in one `touchStart`**, spreading 40 → 80 px about the viewport centre P in 5 moves | no zoom (150 % throughout); the image follows finger 1 only, −4 px per move (x 565 → 545); the source point under P drifts 0.5 → 0.6333 | **code-verified only** (`machine.mjs:551,563`): DS has no reachable pinch (OB-IC15), so no browser reproduction. The live-rect fix is kept |
| OB-IC15 (a) | Avatar at zoom 1.5: finger 1 down at the centre, move +2, then finger 2 down 60 px right, then 5 moves spreading the pair ×1.5 about their midpoint | zoom 150 % at every step; `data-panning` on; image x 565 → 567 (+2), then 564, 561, 558, 555, 552: it follows **finger 1 only** (−3 px per move). No jitter between the fingers was seen | **reproduced** (no pinch). Correction to the brief's expectation: no jitter, finger 2 is ignored |
| OB-IC15 (b) | Geometry, tall body, cropper scrolled into view (`scrollY` 1110): `mouse.down` on the viewport, move +10, `wheel(0, −100)`, then `+` and `ArrowRight` with the selection focused (the press focused it), then `mouse.up` | wheel: zoom 100 % (no zoom), **not prevented**, the page scrolled 1110 → 1010; `+`: prevented, zoom 100 %; `ArrowRight`: prevented, `aria-valuetext` unchanged (`X 80, Y 0`) | **reproduced** |
| OB-IC16 | With File Upload: after the first load, upload `broken.png`; a MutationObserver logs the root | before: `"…1.00x zoom… 0px from the left and 70px from the top… 280px by 280px."`; loading (`aria-busy=true`, `data-state=loading`): the same sentence, then `"…0px from the left and 0px from the top…"`; error (`data-state=error`): `"…0px from the left and 0px from the top with a size of 280px by 280px."`. `Image cropper preview loading` never appears | **reproduced** |
| OB-IC6 | Avatar at zoom 4 (thumb `End`): CDP `touchStart` at the centre, `touchMove` +20, `touchCancel`, then a mouse move with no button (+60, +30 in 5 steps) | after the move: image x 440 → 460, `data-panning`; after the cancel: `data-panning` **kept**; after the buttonless mouse move: the image **moves** to `[500, 38]` (+40, +30), `data-panning` still on | **reproduced** |
| OB-IC7 | Landscape: `+` ×10 (zoom 2), `ArrowRight` ×5, then `setViewportSize(260 × 720)` | before: zoom 2, `"Image position X 162, Y 75 pixels. Zoom 200%."`; after the resize (frame 228 × 128.25): zoom **1**, `"Image position X 33, Y 0 pixels. Zoom 100%."` | **reproduced** |
| OB-IC8 | Landscape at 1280×720 (frame 280 × 157.5, viewport style 315 × 157.5px, `offsetWidth/Height` **315 × 158**; root vars `--crop-x 17.5px`, `--crop-width 280px`, `--crop-height 157.5px`, zoom 1, offset 0). Save, then re-render two candidate source rects in-page from the same `<img>` into a 320 × 180 canvas (`imageSmoothingQuality = 'high'`) and diff them against the saved PNG | rounded rect `[33.3333, 0, 533.3333, 299.0506]` (Zag `getImageRect`, `300/158` on Y): **mean |Δ| 0, max 0**. Exact closed form `[33.3333, 0, 533.3333, 300]`: mean |Δ| 0.2188, max 87 | **reproduced**: DS draws the rounded rect. Method note: Landscape has no colour bands, so the in-page re-render replaces the band inference |
| OB-IC11 | Controlled zoom + source change | No DS story combines them. `image-cropper.machine.mjs:665-671` (RESET → `context.initial('zoom')`) and `useCropperMachine.ts` (a controlled first value is the initial) reset a controlled zoom to the **first-render** value | **code-verified** |
| OB-IC11 (uncontrolled half) | Geometry: `+` ×5 (1.5), click `cropper-replace` | thumb 1.5 → **1** read synchronously after the click, 1 after ready | equal to the spec (mount-time zoom) |
| OB-IC11 (timing) | With File Upload: `+` ×5 (1.5), upload `broken.png`; a MutationObserver logs the thumb | `1.5 loaded` → `1.5 loading` → **`1 loading`** (no alert yet) → `1 error` + alert | DS resets at the change, before the error (spec §2 Lifecycle) |
| OB-IC14 | Avatar, `document.documentElement.dir = 'rtl'` at `DOMContentLoaded`; `+` ×5 (1.5, so X has range), then `ArrowRight` on the selection | `<html dir=rtl>`, root `dir="ltr"`; `ArrowRight` prevented, image x 565 → **566** (right), `"X 33, Y 83"` → `"X 32, Y 83"` (X falls, as in LTR) | **reproduced**: no swap |

### Avatar ARIA literals (Task 2)

| Zoom | Root `aria-description` | Selection `now` / `max` / `aria-valuetext` |
| --- | --- | --- |
| 1 | `Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 25px from the top with a size of 100px by 100px.` | `50` / `100` / `Image position X 0, Y 50 pixels. Zoom 100%.` |
| 2.3 (`+` ×13, thumb `2.3`) | `Image cropper preview, 2.30x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 25px from the top with a size of 100px by 100px.` | `107` / `213` / `Image position X 57, Y 107 pixels. Zoom 230%.` |

Selection `aria-description` (both): `Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.`

### Before ready and after an error

The image `src` is a `data:` URL, which `page.route` cannot intercept. The probe holds it instead:
an init script defers the `<img>` `src` attribute and property writes until `window.__go()`.

| Field | Avatar, src held | Avatar, after release | With File Upload, after `broken.png` |
| --- | --- | --- | --- |
| root `aria-busy` | `true` | absent | `true` |
| root `data-state` | `loading` | `loaded` | `error` |
| root `aria-description` | `Image cropper preview loading` | the zoom-1 sentence above | `Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 0px from the top with a size of 280px by 280px.` (OB-IC16) |
| image `data-state` / visibility | `loading` / `hidden` | `loaded` / `visible` | `error` |
| selection `tabindex` | `-1` | `0` | `-1` |
| selection `aria-disabled` | `true` | absent | `true` |
| selection `now` / `max` | `0` / `0` | `50` / `100` | `0` / `0` |
| selection `aria-valuetext` | `Image position X 0, Y 0 pixels. Zoom 100%.` | `Image position X 0, Y 50 pixels. Zoom 100%.` | `Image position X 0, Y 0 pixels. Zoom 100%.` |
| selection visibility | `visible` (the frame is measured before the image loads) | `visible` | — |
| Save | disabled | enabled | disabled; thumb `1` |

### Wheel

`deltaY −100` ×3, then `+100` ×5, with the pointer at frame (0.75, 0.25). Every event
`defaultPrevented` true. The zoom-out stops at 1 (clamped); the image returns to its start bbox.

| Step | Avatar zoom / image / `aria-valuetext` | Geometry zoom / image / `aria-valuetext` |
| --- | --- | --- |
| start | 1 / `[590, 233, 100, 150]` / `X 0, Y 50`, 100 % | 1 / `[540, 228, 200, 100]` / `X 100, Y 0`, 100 % |
| −100 #1 | 1.1 / `[582.5, 228, 110, 165]` / `X 14, Y 55`, 110 % | 1.1 / `[527.5, 225.5, 220, 110]` / `X 114, Y 5`, 110 % |
| −100 #2 | 1.2 / `[575, 223, 120, 180]` / `X 25, Y 58`, 120 % | 1.2 / `[515, 223, 240, 120]` / `X 125, Y 8`, 120 % |
| −100 #3 | 1.3 / `[567.5, 218, 130, 195]` / `X 35, Y 62`, 130 % | 1.3 / `[502.5, 220.5, 260, 130]` / `X 135, Y 12`, 130 % |
| +100 #1 | 1.2 / `[575, 223, 120, 180]` / `X 25, Y 58` | 1.2 / `[515, 223, 240, 120]` / `X 125, Y 8` |
| +100 #2 | 1.1 / `[582.5, 228, 110, 165]` / `X 14, Y 55` | 1.1 / `[527.5, 225.5, 220, 110]` / `X 114, Y 5` |
| +100 #3–#5 | 1 / `[590, 233, 100, 150]` / `X 0, Y 50` | 1 / `[540, 228, 200, 100]` / `X 100, Y 0` |

### Keys (selection focused)

`prevented` is true for every key except `Alt+ArrowRight` (false, no move). Image bbox and
`aria-valuetext` (X, Y, zoom %) after each key.

| Key | Avatar | Geometry |
| --- | --- | --- |
| start | `[590, 233, 100, 150]` X 0, Y 50, 100 % | `[540, 228, 200, 100]` X 100, Y 0, 100 % |
| `+` | `[585, 225.5, 110, 165]` X 9, Y 59, 110 % | `[530, 223, 220, 110]` X 109, Y 9, 110 % |
| `+` | `[580, 218, 120, 180]` X 17, Y 67, 120 % | `[520, 218, 240, 120]` X 117, Y 17, 120 % |
| `+` | `[575, 210.5, 130, 195]` X 23, Y 73, 130 % | `[510, 213, 260, 130]` X 123, Y 23, 130 % |
| `Shift+ArrowRight` | `[585, 210.5, …]` X 8, Y 73 | `[520, 213, …]` X 108, Y 23 |
| `Shift+ArrowRight` | `[590, 210.5, …]` X 0, Y 73 (clamped) | `[530, 213, …]` X 92, Y 23 |
| `Shift+ArrowRight` | `[590, 210.5, …]` X 0, Y 73 | `[540, 213, …]` X 77, Y 23 |
| `Shift+ArrowRight` | `[590, 210.5, …]` X 0, Y 73 | `[550, 213, …]` X 62, Y 23 |
| `ArrowUp` | `[590, 209.5, …]` X 0, Y 75 | `[550, 212, …]` X 62, Y 25 |
| `Control+ArrowLeft` | `[560, 209.5, …]` X 46, Y 75 | `[500, 212, …]` X 138, Y 25 |
| `Meta+ArrowLeft` | `[560, 209.5, …]` X 46, Y 75 (clamped) | `[450, 212, …]` X 215, Y 25 |
| `Alt+ArrowRight` | not prevented, no move | not prevented, no move |
| `-` | `[570, 217.077, 120, 180]` X 33, Y 68, 120 % | `[464.615, 217.077, 240, 120]` X 209, Y 18, 120 % |
| `-` | `[580, 224.654, 110, 165]` X 18, Y 61, 110 % | `[479.231, 222.154, 220, 110]` X 201, Y 11, 110 % |
| `-` | `[590, 232.231, 100, 150]` X 0, Y 52, 100 % | `[493.846, 228, 200, 100]` X 192, Y 0, 100 % |

### Drag

| Scenario | DS observed |
| --- | --- |
| Geometry, mouse drag +40 px from the selection centre (5 steps) | image `[540, 228, 200, 100]` → `[580, 228, 200, 100]`; `X 100, Y 0` → `X 20, Y 0` |
| Avatar, `+` until the percent stops (31 presses, 400 %), drag +500/+200 | image `[440, 8, 400, 600]` → `[590, 208, 400, 600]` (clamped to the frame's top-left); `X 75, Y 125` → `X 0, Y 25` |
| Then a right-button and a middle-button press + move −30/−30 | image unchanged `[590, 208, 400, 600]` (no pan) |
| Focus on Save, then a left press on the selection | focus → `cropper--selection` |

### Pinch (CDP, both touches in one `touchStart`)

Avatar at zoom 1.5 (`+` ×5), touches at the frame centre ±20 px, spread ×1.5 in 5 moves (44, 48,
52, 56, 60 px apart).

| Step | DS observed |
| --- | --- |
| each move | zoom 150 % (no zoom); `data-panning` on; image x 565 → 563, 561, 559, 557, 555 (finger 1's −2 px per move) |
| lift finger 1 (a `touchMove` listing only finger 2) | image unchanged, `data-panning` **still on** |
| finger 2 moves +30 px | image x 555 → **590** (pans, clamped), `data-panning` on |

So DS treats a two-finger gesture as a one-finger pan of the first finger. **Correction (Task 8):**
the two "lift" rows above did not lift finger 1. A CDP `touchMove` that lists fewer points releases
nothing (no `pointerup` fires); only `touchEnd` listing the released point lifts it. With a real lift
(Task 8, § Final rerun P9) DS ends its pan and finger 2 does not move the image. The lab pinches instead (OB-IC15), and a pinch that drops to
one pointer ends with no pan (spec §3.1 Gesture); that difference is covered by OB-IC15.

### Export (e2e `ImageCropper.e2e.ts:68-191` replayed, `readResult` values)

| Scenario | DS observed |
| --- | --- |
| Geometry centred | image ratio 2; 64 × 64; TL `[0,255,0,255]`, TR `[0,0,255,255]`, BL `[0,255,0,255]` |
| Geometry dragged +40 | 64 × 64; TL `[255,0,0,255]`, TR `[0,255,0,255]`, BL `[255,0,0,255]` |
| Geometry thumb `End` (zoom 4), dragged +500/+200 | 64 × 64; TL, TR, BL all `[255,0,0,255]` |
| Geometry `End`, then `cropper-replace` | zoom 4 → 1; image ratio 0.5; 64 × 64; TL `[0,255,0,255]`, TR `[0,255,0,255]`, BL `[0,0,255,255]` |
| Avatar | 256 × 256; TL `[201,217,236,255]`, TR `[201,217,236,255]`, BL `[86,116,155,255]` |
| Landscape | 320 × 180; TL `[130,156,161,255]`, TR `[244,188,104,255]`, BL `[63,103,114,255]` |
| With File Upload, `broken.png` then an 80 × 40 purple PNG | alert `This image could not be opened. Choose another file.`, Save disabled; after the PNG: no alert, 256 × 256, TL/TR/BL `[128,0,128,255]` |
| Landscape at a 240 × 600 viewport | selection 208 × 117 (aspect 1.7778), zoom 1; 320 × 180; TL `[130,156,161,255]`, TR `[244,188,104,255]`, BL `[51,93,104,255]` |

### Controlled

| Scenario | DS observed |
| --- | --- |
| e2e `:236-251`: start, slider `ArrowRight`, selection `+` | thumb `aria-label` `Zoom image`; 1.5 → 1.6 → 1.7 |
| e2e `:253-277`: lock, thumb `Home`, selection `+`, wheel −100 at frame (0.75, 0.25) | thumb 1.5 after each; image bbox `{x 430, y −33, w 420, h 630}` unchanged throughout |
| **Accepted** wheel −100 ×2 at frame (0.75, 0.25) = P `(710, 212)`, unlocked | 1.5 → 1.6 → 1.7; image `[430, −33, 420, 630]` → `[411.333, −49.333, 448, 672]` → `[392.667, −65.667, 476, 714]`; the source fraction under P stays `[0.6667, 0.3889]`: **the pointer anchor holds** (R185); text `X 33, Y 83, 150 %` → `X 40, Y 85, 160 %` → `X 45, Y 87, 170 %` |

### Resize

Landscape loaded at a 240 × 720 viewport: frame `[16, 249.5, 208, 117]` (aspect 1.7778), selection
the same box, viewport `[3, 249.5, 234, 117]`.

### Timing (image `load` → Save enabled)

A capture-phase `load` listener on the cropper image and a MutationObserver on the Save `disabled`
attribute, both with `performance.now()`. Three runs each: Avatar 24.3 / 9.7 / 29.4 ms, Landscape
29.8 / 29.3 / 26.1 ms, Geometry 11.0 / 10.4 / 7.4 ms.

### Attribute dump (after ready, default viewport)

Per part: tag, attributes (`role`, `aria-*`, `data-*`, `tabindex`, `id`, `dir`, `class`, `style`), the
computed `transform`, `cursor`, `visibility`, `overflow`, `touch-action`, `user-select`,
`pointer-events`, `border-radius`, `background-color`, `position`, and the bbox `[x, y, w, h]`. The
Ark ids (`image-cropper:_r_0_…`), `data-scope`, `data-part`, `data-ownedby`, `dir` and `aria-live` are
DS-only by design (spec §3.2, OB-IC10, OB-IC14).

#### avatar

```json
{"part":"cropper","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"root","id":"image-cropper:_r_0_","dir":"ltr","role":"group","aria-roledescription":"Image cropper","aria-label":"Image cropper","aria-description":"Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 25px from the top with a size of 100px by 100px.","aria-live":"polite","aria-controls":"image-cropper:_r_0_:viewport image-cropper:_r_0_:selection","data-fixed":"","data-shape":"rectangle","data-slot":"image-cropper","data-testid":"cropper","data-state":"loaded","class":"min-w-0 flex flex-col items-center gap-24","style":"--crop-width: 100px; --crop-height: 100px; --crop-x: 0px; --crop-y: 25px; --image-zoom: 1; --image-rotation: 0; --image-offset-x: 0px; --image-offset-y: 0px;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[488,258,304,204]}
{"part":"cropper--frame","tag":"DIV","attrs":{"data-slot":"image-cropper-frame","data-testid":"cropper--frame","class":"relative max-w-full overflow-hidden rounded-12 bg-bg-surface-2 w-[100px] rounded-[32px]","style":"aspect-ratio: 1 / 1;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"hidden","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"32px","background-color":"rgb(255, 255, 255)","position":"relative"},"box":[590,258,100,100]}
{"part":"cropper--viewport","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"viewport","id":"image-cropper:_r_0_:viewport","role":"presentation","data-ownedby":"image-cropper:_r_0_","data-disabled":"","data-slot":"image-cropper-viewport","data-testid":"cropper--viewport","class":"absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing","style":"position: relative; overflow: hidden; touch-action: none; user-select: none; width: 100px; height: 150px;"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"hidden","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[590,233,100,150]}
{"part":"cropper--image","tag":"IMG","attrs":{"data-scope":"image-cropper","data-part":"image","id":"image-cropper:_r_0_:image","role":"presentation","aria-hidden":"true","data-ownedby":"image-cropper:_r_0_:viewport","data-slot":"image-cropper-image","data-testid":"cropper--image","data-state":"loaded","class":"block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible","style":"pointer-events: none; user-select: none; object-fit: fill; transform: matrix(1, 0, 0, 1, 0, 0); transform-origin: center center; will-change: transform;","data-ready":""},"css":{"transform":"matrix(1, 0, 0, 1, 0, 0)","cursor":"grab","visibility":"visible","overflow":"clip","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[590,233,100,150]}
{"part":"cropper--selection","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"selection","id":"image-cropper:_r_0_:selection","tabindex":"0","role":"slider","aria-label":"Crop image","aria-roledescription":"2d slider","aria-valuemin":"0","aria-valuemax":"100","aria-valuenow":"50","aria-valuetext":"Image position X 0, Y 50 pixels. Zoom 100%.","aria-description":"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.","data-disabled":"","data-shape":"rectangle","data-slot":"image-cropper-selection","data-testid":"cropper--selection","class":"outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary","style":"position: absolute; top: var(--crop-y); left: var(--crop-x); width: var(--crop-width); height: var(--crop-height); touch-action: none;","data-measured":""},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[590,258,100,100]}
{"part":"cropper--grid","tag":"DIV","attrs":{"aria-hidden":"true","data-slot":"image-cropper-grid","data-testid":"cropper--grid","class":"pointer-events-none absolute inset-0"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[590,258,100,100]}
```

#### landscape

```json
{"part":"cropper","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"root","id":"image-cropper:_r_0_","dir":"ltr","role":"group","aria-roledescription":"Image cropper","aria-label":"Image cropper","aria-description":"Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 18px from the left and 0px from the top with a size of 280px by 158px.","aria-live":"polite","aria-controls":"image-cropper:_r_0_:viewport image-cropper:_r_0_:selection","data-fixed":"","data-shape":"rectangle","data-slot":"image-cropper","data-testid":"cropper","data-state":"loaded","class":"min-w-0 flex flex-col items-center gap-24","style":"--crop-width: 280px; --crop-height: 157.5px; --crop-x: 17.5px; --crop-y: 0px; --image-zoom: 1; --image-rotation: 0; --image-offset-x: 0px; --image-offset-y: 0px;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[488,229.25,304,261.5]}
{"part":"cropper--frame","tag":"DIV","attrs":{"data-slot":"image-cropper-frame","data-testid":"cropper--frame","class":"relative max-w-full overflow-hidden rounded-12 bg-bg-surface-2 w-[280px] rounded-12","style":"aspect-ratio: 1.77778 / 1;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"hidden","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"12px","background-color":"rgb(255, 255, 255)","position":"relative"},"box":[500,229.25,280,157.5]}
{"part":"cropper--viewport","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"viewport","id":"image-cropper:_r_0_:viewport","role":"presentation","data-ownedby":"image-cropper:_r_0_","data-disabled":"","data-slot":"image-cropper-viewport","data-testid":"cropper--viewport","class":"absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing","style":"position: relative; overflow: hidden; touch-action: none; user-select: none; width: 315px; height: 157.5px;"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"hidden","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[482.5,229.25,315,157.5]}
{"part":"cropper--image","tag":"IMG","attrs":{"data-scope":"image-cropper","data-part":"image","id":"image-cropper:_r_0_:image","role":"presentation","aria-hidden":"true","data-ownedby":"image-cropper:_r_0_:viewport","data-slot":"image-cropper-image","data-testid":"cropper--image","data-state":"loaded","class":"block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible","style":"pointer-events: none; user-select: none; object-fit: fill; transform: matrix(1, 0, 0, 1, 0, 0); transform-origin: center center; will-change: transform;","data-ready":""},"css":{"transform":"matrix(1, 0, 0, 1, 0, 0)","cursor":"grab","visibility":"visible","overflow":"clip","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[482.5,229.25,315,157.5]}
{"part":"cropper--selection","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"selection","id":"image-cropper:_r_0_:selection","tabindex":"0","role":"slider","aria-label":"Crop image","aria-roledescription":"2d slider","aria-valuemin":"0","aria-valuemax":"67","aria-valuenow":"33","aria-valuetext":"Image position X 33, Y 0 pixels. Zoom 100%.","aria-description":"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.","data-disabled":"","data-shape":"rectangle","data-slot":"image-cropper-selection","data-testid":"cropper--selection","class":"outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary","style":"position: absolute; top: var(--crop-y); left: var(--crop-x); width: var(--crop-width); height: var(--crop-height); touch-action: none;","data-measured":""},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,229.25,280,157.5]}
{"part":"cropper--grid","tag":"DIV","attrs":{"aria-hidden":"true","data-slot":"image-cropper-grid","data-testid":"cropper--grid","class":"pointer-events-none absolute inset-0"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,229.25,280,157.5]}
```

#### with-file-upload

```json
{"part":"cropper","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"root","id":"image-cropper:_r_0_","dir":"ltr","role":"group","aria-roledescription":"Image cropper","aria-label":"Image cropper","aria-description":"Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 70px from the top with a size of 280px by 280px.","aria-live":"polite","aria-controls":"image-cropper:_r_0_:viewport image-cropper:_r_0_:selection","data-fixed":"","data-shape":"rectangle","data-slot":"image-cropper","data-testid":"cropper","data-state":"loaded","class":"min-w-0 flex flex-col items-center gap-24","style":"--crop-width: 280px; --crop-height: 280px; --crop-x: 0px; --crop-y: 70px; --image-zoom: 1; --image-rotation: 0; --image-offset-x: 0px; --image-offset-y: 0px;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[488,138,304,384]}
{"part":"cropper--frame","tag":"DIV","attrs":{"data-slot":"image-cropper-frame","data-testid":"cropper--frame","class":"relative max-w-full overflow-hidden rounded-12 bg-bg-surface-2 w-[280px] rounded-12","style":"aspect-ratio: 1 / 1;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"hidden","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"12px","background-color":"rgb(255, 255, 255)","position":"relative"},"box":[500,138,280,280]}
{"part":"cropper--viewport","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"viewport","id":"image-cropper:_r_0_:viewport","role":"presentation","data-ownedby":"image-cropper:_r_0_","data-disabled":"","data-slot":"image-cropper-viewport","data-testid":"cropper--viewport","class":"absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing","style":"position: relative; overflow: hidden; touch-action: none; user-select: none; width: 280px; height: 420px;"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"hidden","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,68,280,420]}
{"part":"cropper--image","tag":"IMG","attrs":{"data-scope":"image-cropper","data-part":"image","id":"image-cropper:_r_0_:image","role":"presentation","aria-hidden":"true","data-ownedby":"image-cropper:_r_0_:viewport","data-slot":"image-cropper-image","data-testid":"cropper--image","data-state":"loaded","class":"block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible","style":"pointer-events: none; user-select: none; object-fit: fill; transform: matrix(1, 0, 0, 1, 0, 0); transform-origin: center center; will-change: transform;","data-ready":""},"css":{"transform":"matrix(1, 0, 0, 1, 0, 0)","cursor":"grab","visibility":"visible","overflow":"clip","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[500,68,280,420]}
{"part":"cropper--selection","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"selection","id":"image-cropper:_r_0_:selection","tabindex":"0","role":"slider","aria-label":"Crop image","aria-roledescription":"2d slider","aria-valuemin":"0","aria-valuemax":"100","aria-valuenow":"50","aria-valuetext":"Image position X 0, Y 50 pixels. Zoom 100%.","aria-description":"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.","data-disabled":"","data-shape":"rectangle","data-slot":"image-cropper-selection","data-testid":"cropper--selection","class":"outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary","style":"position: absolute; top: var(--crop-y); left: var(--crop-x); width: var(--crop-width); height: var(--crop-height); touch-action: none;","data-measured":""},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,138,280,280]}
{"part":"cropper--grid","tag":"DIV","attrs":{"aria-hidden":"true","data-slot":"image-cropper-grid","data-testid":"cropper--grid","class":"pointer-events-none absolute inset-0"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,138,280,280]}
```

#### controlled

```json
{"part":"cropper","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"root","id":"image-cropper:_r_0_","dir":"ltr","role":"group","aria-roledescription":"Image cropper","aria-label":"Image cropper","aria-description":"Image cropper preview, 1.50x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 70px from the top with a size of 280px by 280px.","aria-live":"polite","aria-controls":"image-cropper:_r_0_:viewport image-cropper:_r_0_:selection","data-fixed":"","data-shape":"rectangle","data-slot":"image-cropper","data-testid":"cropper","data-state":"loaded","class":"min-w-0 flex flex-col items-center gap-24","style":"--crop-width: 280px; --crop-height: 280px; --crop-x: 0px; --crop-y: 70px; --image-zoom: 1.5; --image-rotation: 0; --image-offset-x: 0px; --image-offset-y: 0px;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[488,142,304,384]}
{"part":"cropper--frame","tag":"DIV","attrs":{"data-slot":"image-cropper-frame","data-testid":"cropper--frame","class":"relative max-w-full overflow-hidden rounded-12 bg-bg-surface-2 w-[280px] rounded-12","style":"aspect-ratio: 1 / 1;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"hidden","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"12px","background-color":"rgb(255, 255, 255)","position":"relative"},"box":[500,142,280,280]}
{"part":"cropper--viewport","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"viewport","id":"image-cropper:_r_0_:viewport","role":"presentation","data-ownedby":"image-cropper:_r_0_","data-disabled":"","data-slot":"image-cropper-viewport","data-testid":"cropper--viewport","class":"absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing","style":"position: relative; overflow: hidden; touch-action: none; user-select: none; width: 280px; height: 420px;"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"hidden","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,72,280,420]}
{"part":"cropper--image","tag":"IMG","attrs":{"data-scope":"image-cropper","data-part":"image","id":"image-cropper:_r_0_:image","role":"presentation","aria-hidden":"true","data-ownedby":"image-cropper:_r_0_:viewport","data-slot":"image-cropper-image","data-testid":"cropper--image","data-state":"loaded","class":"block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible","style":"pointer-events: none; user-select: none; object-fit: fill; transform: matrix(1.5, 0, 0, 1.5, 0, 0); transform-origin: center center; will-change: transform;","data-ready":""},"css":{"transform":"matrix(1.5, 0, 0, 1.5, 0, 0)","cursor":"grab","visibility":"visible","overflow":"clip","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[430,-33,420,630]}
{"part":"cropper--selection","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"selection","id":"image-cropper:_r_0_:selection","tabindex":"0","role":"slider","aria-label":"Crop image","aria-roledescription":"2d slider","aria-valuemin":"0","aria-valuemax":"167","aria-valuenow":"83","aria-valuetext":"Image position X 33, Y 83 pixels. Zoom 150%.","aria-description":"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.","data-disabled":"","data-shape":"rectangle","data-slot":"image-cropper-selection","data-testid":"cropper--selection","class":"outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary","style":"position: absolute; top: var(--crop-y); left: var(--crop-x); width: var(--crop-width); height: var(--crop-height); touch-action: none;","data-measured":""},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,142,280,280]}
{"part":"cropper--grid","tag":"DIV","attrs":{"aria-hidden":"true","data-slot":"image-cropper-grid","data-testid":"cropper--grid","class":"pointer-events-none absolute inset-0"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[500,142,280,280]}
```

#### geometry

```json
{"part":"cropper","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"root","id":"image-cropper:_r_0_","dir":"ltr","role":"group","aria-roledescription":"Image cropper","aria-label":"Image cropper","aria-description":"Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 50px from the left and 0px from the top with a size of 100px by 100px.","aria-live":"polite","aria-controls":"image-cropper:_r_0_:viewport image-cropper:_r_0_:selection","data-fixed":"","data-shape":"rectangle","data-slot":"image-cropper","data-testid":"cropper","data-state":"loaded","class":"min-w-0 flex flex-col items-center gap-24","style":"--crop-width: 100px; --crop-height: 100px; --crop-x: 50px; --crop-y: 0px; --image-zoom: 1; --image-rotation: 0; --image-offset-x: 0px; --image-offset-y: 0px;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[488,228,304,204]}
{"part":"cropper--frame","tag":"DIV","attrs":{"data-slot":"image-cropper-frame","data-testid":"cropper--frame","class":"relative max-w-full overflow-hidden rounded-12 bg-bg-surface-2 w-[100px] rounded-[32px]","style":"aspect-ratio: 1 / 1;"},"css":{"transform":"none","cursor":"default","visibility":"visible","overflow":"hidden","touch-action":"auto","user-select":"auto","pointer-events":"auto","border-radius":"32px","background-color":"rgb(255, 255, 255)","position":"relative"},"box":[590,228,100,100]}
{"part":"cropper--viewport","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"viewport","id":"image-cropper:_r_0_:viewport","role":"presentation","data-ownedby":"image-cropper:_r_0_","data-disabled":"","data-slot":"image-cropper-viewport","data-testid":"cropper--viewport","class":"absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing","style":"position: relative; overflow: hidden; touch-action: none; user-select: none; width: 200px; height: 100px;"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"hidden","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[540,228,200,100]}
{"part":"cropper--image","tag":"IMG","attrs":{"data-scope":"image-cropper","data-part":"image","id":"image-cropper:_r_0_:image","role":"presentation","aria-hidden":"true","data-ownedby":"image-cropper:_r_0_:viewport","data-slot":"image-cropper-image","data-testid":"cropper--image","data-state":"loaded","class":"block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible","style":"pointer-events: none; user-select: none; object-fit: fill; transform: matrix(1, 0, 0, 1, 0, 0); transform-origin: center center; will-change: transform;","data-ready":""},"css":{"transform":"matrix(1, 0, 0, 1, 0, 0)","cursor":"grab","visibility":"visible","overflow":"clip","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"static"},"box":[540,228,200,100]}
{"part":"cropper--selection","tag":"DIV","attrs":{"data-scope":"image-cropper","data-part":"selection","id":"image-cropper:_r_0_:selection","tabindex":"0","role":"slider","aria-label":"Crop image","aria-roledescription":"2d slider","aria-valuemin":"0","aria-valuemax":"200","aria-valuenow":"100","aria-valuetext":"Image position X 100, Y 0 pixels. Zoom 100%.","aria-description":"Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.","data-disabled":"","data-shape":"rectangle","data-slot":"image-cropper-selection","data-testid":"cropper--selection","class":"outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary","style":"position: absolute; top: var(--crop-y); left: var(--crop-x); width: var(--crop-width); height: var(--crop-height); touch-action: none;","data-measured":""},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"none","user-select":"none","pointer-events":"auto","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[590,228,100,100]}
{"part":"cropper--grid","tag":"DIV","attrs":{"aria-hidden":"true","data-slot":"image-cropper-grid","data-testid":"cropper--grid","class":"pointer-events-none absolute inset-0"},"css":{"transform":"none","cursor":"grab","visibility":"visible","overflow":"visible","touch-action":"auto","user-select":"none","pointer-events":"none","border-radius":"0px","background-color":"rgba(0, 0, 0, 0)","position":"absolute"},"box":[590,228,100,100]}
```
## Kernel

Kernel behavior is pinned by the Rstest suites of Tasks 1–5 (`packages/behaviors/src/image/`,
`packages/behaviors/src/primitives/imageCropper/`); the browser rows are in § Final rerun.

## Lab ImageCropper

### Stories smoke check (Task 7, `$SP/step12/probes/stories.mjs`, `extras7.mjs`)

Lab story `behaviors-lab-components-imagecropper--<story>` vs the DS half embedded on the same page (1280 px viewport).

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| Avatar viewport / root box | 100×150 / 304×204 | 100×150 / 304×204 | equal | DS `ImageCropper.stories.tsx:58-186` |
| Landscape viewport / root box | 315×157.5 / 304×261.5 | 315×157.5 / 304×261.5 | equal | same |
| With File Upload viewport / root box | 280×420 / 304×384 | 280×420 / 304×384 | equal | same |
| Controlled viewport / root box | 280×420 / 304×384 | 280×420 / 304×384 | equal | same |
| Geometry viewport / root box | 200×100 / 304×204 | 200×100 / 304×204 | equal | same |
| Initial selection `aria-valuetext`, all five | e.g. Controlled "X 33, Y 83 … Zoom 150%" | identical strings | equal | Attribute dump above |
| Save enabled after load, click → `cropper-result` natural size + Download text | 256², 320×180, 256², 256², 64² | 256², 320×180, 256², 256², 64² | equal | e2e `ImageCropper.e2e.ts:68-191` |
| `+` `+` ArrowLeft, then Reset | `api.reset()` re-centres | remount re-centres: valuetext and image `transform` equal the initial ones | spec §4 row 3 (Reset is a remount) | DS story Reset button |
| With File Upload: a non-image `.png` picked | alert "This image could not be opened. Choose another file." | same text, Save disabled | equal | DS story `onError` |
| Controlled: Lock zoom, then `+` on the selection and ArrowRight on the slider | zoom stays 150% | zoom stays 150%, slider 1.5; unlocked ArrowRight → 160% | equal | e2e controlled rows |
| Controlled: zoom to 170% and pan, Lock zoom, Reset (review round 1, `$SP/step12/probes/review7.mjs`) | stays "X 42, Y 91 … Zoom 170%": Zag `context.set('zoom', initial)` is rejected by the locked `onZoomChange`, `useCropperMachine` restores zoom and offset | stays "X 42, Y 91 … Zoom 170%", slider 1.7: `handleReset` returns while locked; unlocked Reset → "X 33, Y 83 … Zoom 150%" on both | equal | DS story Reset + lock |
| Geometry: Switch source orientation | portrait viewport | 100×200, "X 0, Y 100 … Zoom 100%" | equal | e2e geometry rows |
| Console errors, all five | none | none | equal | — |


## Final rerun

Task 8, on `d1fc98e2` (the whole step 12 tree). Probe: scratchpad `step12/probes/final.mjs`, the
baseline probe plus the Task 8 sections, run once per side: `MODE=ds` loads
`inputs-imagecropper--<story>`, `MODE=lab` loads `behaviors-lab-components-imagecropper--<story>`
with the DS half and the "Lab" label hidden by an init stylesheet, so the lab cropper sits where
the DS story's does (every bbox below is in the same page coordinates). Output
`step12/final-ds.json` / `final-lab.json`, diffed by `compare.mjs`; shots in `step12/shots/`,
pixels by `pixdiff.mjs`. Chromium 153.0.8010.12, 1280×720 unless a row says otherwise. Not
committed (R97).

**Summary.** Every row below is equal or carries its named item. No
regression from a later task was found, so Step 2 changed no code. New named items: T8-R1 (a wheel
burst before one commit compounds) and T8-R2 (no `src`). Two cross-widget findings belong to the
lab Slider, not the cropper (§ Cross-widget). The thumb `aria-valuenow` reads `1.2000000000000002`
where Ark shows `1.2` (the lab Slider shows a controlled value unsnapped); the rows below compare
the cropper's own reads (image bbox, selection ARIA, `Zoom N%`) and mark that thumb noise "S1".

### P1 Pixels and boxes

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| Avatar frame, loaded, idle, animations off | 100×100 shot | 0 changed pixels | equal | baseline § Attribute dump |
| Geometry frame | 100×100 shot | 0 changed pixels | equal | same |
| Landscape frame | 280×158 shot | 517 changed pixels, max Δ 1 per channel, all on the vertical grid lines; **0** once the zoom Slider is hidden (`visibility: hidden`) on both sides | equal (cropper); the 1-level blend comes from the lab Slider's compositing layer, § Cross-widget S2 | same |
| Story boxes: root, frame, Slider, Save (Avatar, Landscape, Geometry) | e.g. Landscape root `[488, 229.25, 304, 261.5]`, Slider `[488, 410.75, 304, 20]`, Save `[547.688, 454.75, 107.078, 36]` | identical for all four boxes in all three stories | equal | Task 7 smoke rows |

### P2 Attributes (dump of every part, all five stories)

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| DS-only attributes | `data-scope`, `data-part`, `image-cropper:` ids, root `dir="ltr"`, root `aria-live="polite"`, `data-fixed`, `data-shape`, `data-ownedby`, `data-ready`, `data-measured`, viewport and selection `data-disabled`, root `--crop-*` / `--image-*` vars | absent | spec §4 row 7 (OB-IC2, OB-IC10, OB-IC14 now **reproduced** by this dump) | baseline § Attribute dump |
| Ids and `aria-controls` | `image-cropper:_r_0_:viewport …` | `_r_0_-viewport _r_0_-selection`, matching the parts' ids | R199 | Task 6 tests |
| Inline style strings | Zag's (`object-fit: fill`, `transform-origin: center center`, `position: relative`, `var(--crop-*)`) | the kernel's (R198) and px geometry (R160) | equal computed style: every computed `cursor`, `visibility`, `overflow`, `touch-action`, `user-select`, `pointer-events`, `border-radius`, `background-color`, `position` and every bbox is the same | baseline § Attribute dump |
| Computed `transform`, Landscape image | `matrix(1, 0, 0, 1, 0, 0)` | `matrix(1, 0, 0, 1, -2.84217e-14, 0)` | equal within 1e-9 px (R186 keeps floats; 0 changed pixels, P1) | Task 2 equivalence test |
| `data-panning` (`extraAttrs`) | root, selection | root, selection, viewport | OB-IC1 | baseline OB-IC1 |

### P3–P5 Export and source swap (e2e `ImageCropper.e2e.ts:68-191`)

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| Geometry centred: image ratio, size, TL / TR / BL | 2; 64×64; green, blue, green | same | equal | e2e `:68-84` |
| P3 Geometry dragged +40 | 64×64; red, green, red | same | equal | e2e `:86-99` |
| P4 Geometry zoom 4 (`End`), dragged +500/+200 | 64×64; all red | same | equal | e2e `:101-122` |
| P5 Geometry zoom 4 → replace | thumb 1 right after the click; ratio 0.5; green, green, blue | same | equal | e2e `:124-141`, baseline OB-IC11 |
| P5 With File Upload at zoom 2, `broken.png` (thumb log) | `2 loaded` → `2 loading` → `1 loading` → `1 error` + alert | same sequence (zoom read 2.000000000000001, S1) | equal; lab reason `image-load` pinned by Task 6 tests | baseline OB-IC11 (timing) |
| Avatar / Landscape output | 256×256 / 320×180, pixel triples as baseline | Avatar equal; Landscape BL `[51,93,104]` vs DS `[63,103,114]` | OB-IC8 (P19) | e2e `:143-160` |
| Unreadable file, then an 80×40 purple PNG | alert "This image could not be opened. Choose another file.", Save disabled; then no alert, 256×256 purple | same | equal | e2e `:162-191` |
| Landscape at 240×600 | selection 208×117 (1.7778), zoom 1, 320×180 | same | equal | baseline § Export |

### P6 Keys (selection focused; Avatar and Geometry)

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| `+` ×3, Shift+→ ×4, ↑, Ctrl+←, Meta+←, Alt+→, `-` ×3: image bbox, `aria-valuetext`, `valuenow`, `valuemax`, `prevented` after each | baseline § Keys | identical on every row (both stories) | equal (S1 on the thumb) | baseline § Keys, DS `ImageCropper.test.tsx` keys cases |
| Ctrl+`=`, Meta+`=`, Ctrl+`-`, Alt+`=` | 110, 120, 110, 120 %, all prevented | 100 % throughout, none prevented | OB-IC4 | baseline OB-IC4 |
| RTL page, `+` ×5, ArrowRight | root `dir="ltr"`; image x 565 → 566, X 33 → 32 | no root `dir`; image x 565 → 564, X 33 → 35 | OB-IC14 | baseline OB-IC14 |
| During a mouse pan: `+`, ArrowRight | prevented, no change (`X 80, Y 0`, 100 %) | 120 % (`X 98, Y 17`), then `X 97, Y 17` | OB-IC15 | baseline OB-IC15 (b) |

### P7 Wheel

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| −100 ×3 then +100 ×5 at frame (0.75, 0.25), Avatar and Geometry | baseline § Wheel | identical bboxes and text on every step | equal | baseline § Wheel |
| Wheel −1; then Ctrl + wheel −3 (tall page, cropper centred) | 110 %, 120 %; prevented; `scrollY` 1140 → 1140 | same | equal (OB-IC13 copied) | spec §2 wheel table |
| `deltaX` only (40, 0) at 110 % | 100 %, prevented | 110 %, prevented | OB-IC3 | baseline OB-IC3 |
| Wheel −100 during a mouse pan | no zoom, not prevented, page scrolled 1110 → 1010 | 110 %, prevented, no scroll | OB-IC15 | baseline OB-IC15 (b) |

### P8 Controlled (story Controlled, starts at 1.5)

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| Sync: slider ArrowRight, selection `+` | 1.5 → 1.6 → 1.7 | same (S1) | equal | e2e `:236-251` |
| Reject: lock, thumb Home, `+`, wheel −100 | thumb 1.5, image `[430, −33, 420, 630]` throughout | same | equal | e2e `:253-277` |
| Accepted wheel −100 ×2 at P (710, 212) | `[411.333, −49.333, 448, 672]` → `[392.667, −65.667, 476, 714]`, source under P `[0.6667, 0.3889]` | same bboxes, same anchor | equal (R185) | baseline § Controlled |
| Three wheel −100 in one task (one `page.evaluate`) | 1.6, `[411.333, −49.333, 448, 672]` (one step applied) | 1.8, `[374, −82, 504, 756]`, anchor `[0.6667, 0.3889]` held | **T8-R1**: the lab compounds as spec §2/§3.3 R185 asks; DS keeps reading the controlled prop until the commit | spec §2 Controlled zoom |

### P9 Pinch (CDP touch, Avatar at 1.5)

A CDP `touchMove` listing fewer points releases nothing; a lift is a `touchEnd` listing the lifted
point (correction to Task 0's pinch table). "Anchor" is the source fraction under the midpoint.

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| Finger 1, +2 px, finger 2, spread ×1.5 in 5 steps | 150 % throughout; the image follows finger 1 (567 → 557); anchor drifts 0.4867 → 0.5667 | 182, 216, 254, 294, 338 % (Zag's curve per event); anchor 0.5001–0.5002 | OB-IC15 (zoom), OB-IC5 (anchor); curve code-verified (R187) | baseline OB-IC15 (a) |
| Both touches in one `touchStart` | 150 %, finger-1 pan | same zoom steps as above, anchor 0.5001–0.5002 | OB-IC15 | baseline § Pinch |
| Second touch 150 px right of the frame centre (outside the viewport) | pan only | pan only, the same bboxes (550 after the spread) | equal: the named OB-IC15 limit | spec §3.1 Gesture |
| Lift finger 1 (`touchEnd`), move finger 2 +30 | pan ended, no move | pinch ended, no move | equal (Task 0's "DS keeps panning" was the CDP artefact) | spec §3.1 Gesture |
| Page scrolled 30 px mid-pinch, fingers still, then 3 more spread steps | 150 %; anchor Y 0.5 → 0.6333 (content moved under the fingers), X keeps drifting | 254 → 338 %; new anchor `[0.5006, 0.5926]` held on every later step | OB-IC5 | code (`machine.mjs:551,563`) |
| `data-panning` during a pinch | on (its finger-1 pan) | off (a pinch is not a pan) | OB-IC15 | — |

### P10–P19

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| P10 Landscape, zoom 2, ArrowRight ×5, viewport → 260 px | zoom 1, `X 33, Y 0 … 100%` | zoom 2, `X 162, Y 75 … 200%` | OB-IC7 | baseline OB-IC7 |
| P10 Landscape loaded at 240 px | frame `[16, 249.5, 208, 117]`, aspect 1.7778 | same | equal | baseline § Resize |
| P11 Mouse press on the selection (Geometry) | focus on the selection, `:focus-visible` true, ring `0 0 0 3px inset` | same; ring shot 0 changed pixels | equal | baseline § Drag |
| P12 Avatar ARIA at zoom 1 and 2.3 (root `aria-description`, selection `now` / `max` / `aria-valuetext` / `aria-description`) | baseline § Avatar ARIA literals | identical strings | equal | baseline § Avatar ARIA |
| P12 With File Upload swap to a good PNG: root description sequence | old sentence → `0px … 0px` sentence → new sentence | old sentence → `Image cropper preview loading` → new sentence | OB-IC16 | baseline OB-IC16 |
| P13 After `broken.png` | `aria-busy`, `data-state=error`, image `error`, Save disabled, selection `0` / `0` / `X 0, Y 0 … 100%`, thumb 1; root keeps a sentence | the same except the root says `Image cropper preview loading` | OB-IC16 | baseline § Before ready and after an error |
| P13 Before ready (src held by the probe) | root `loading` | root `data-state=error` (the probe strips the `src` attribute while React's prop is set: see T8-R2); every other field equal, and equal after release | T8-R2 | baseline § Before ready |
| P14 `touchCancel` mid-pan, then a buttonless mouse move | `data-panning` kept; the image moves to `[500, 38]` | `data-panning` off; the image stays `[460, 8]` | OB-IC6 | baseline OB-IC6 |
| P15 Image `load` → Save enabled (ms, 3 runs each) | Avatar 7.4 / 24.3 / 20, Landscape 27 / 17.5 / 21.4, Geometry 10.1 / 9.2 / 7.7 | −5.0 to −5.4 in every run: Save enables before the `load` event (the kernel reads the decoded image at bind and in a microtask, R196) | lab ≤ DS | baseline § Timing |
| P16 Right and middle press + move at zoom 4 | no pan | no pan | equal | baseline § Drag |
| P16 Synthetic touch `pointerdown` with `isPrimary=false` + moves | no pan | no pan | equal | spec §3.1 Gesture |
| P17 `data-analytics-id` on Viewport and Selection | lands on the viewport and the slider node | same | equal: no story forwards it, so pinned by DS `ImageCropper.test.tsx:101-116` and lab `ImageCropper.test.tsx:292-314` | metrics contract |
| P18 Computed cursor during a pan | viewport and hit node `grab` | `grabbing`; `grab` after release on both | OB-IC1 | baseline OB-IC1 |
| P19 Landscape export rect (frame 280×157.5, viewport 315×157.5) | equals the rounded rect `[33.33, 0, 533.33, 299.05]` (diff 0; exact form max Δ 87) | equals the exact rect `[33.33, 0, 533.33, 300]` (diff 0; rounded max Δ 87) | OB-IC8 | baseline OB-IC8 |
| P20 Console errors and warnings, every row | 0 | 0 | equal | — |

### Cross-widget

| Scenario | DS | Lab | Verdict | Oracle row |
| --- | --- | --- | --- | --- |
| S1 Slider thumb `aria-valuenow` after `+` ×2 | `1.2` | `1.2000000000000002` (the cropper emits `1 + 0.1 + 0.1`, as Zag does; Ark snaps a controlled value to `step`, the lab Slider shows it as given) | lab Slider gap, not the cropper (zoom is exact, R186). Fixed in Task 8 fix round 1: the lab Slider snaps a controlled value as zag `normalize`; re-probed, the thumb reads `1.2` | — |
| S2 Landscape grid lines with the zoom Slider shown | reference | 1 level on 517 pixels; 0 with both Sliders hidden | lab Slider compositing, not the cropper; open as lab Slider OB-SL1 (`Slider/API.md`, `MIGRATION.md` § At the swap) | P1 |
| Lab ImageCropper inside a lab Dialog, Escape during a pan | — | manual row: no story composes it. Escape closes the dialog, the unmount ends the pan; the listener cleanup is pinned by Task 4's disconnect test | manual | Task 4 tests |

### Deferred

- iOS Safari pinch: a manual device row (Pointer Events pinch with `touch-action: none`).
- OB-IC13 wheel curve (±0.1 per event, trackpads race): the user's call after the swap (R190).
- OB-IC12 ancestor transforms (`transform: scale` on an ancestor): copied, unsupported.
- A `crop` triad (controlled crop), additive later (R184).
- `onCropCommit` (one callback per gesture end).
- Box mode (a resizable selection), rotation and flip.
- The per-commit `onCropChange` count against DS (Task 5 review minor): DS has no crop callback to
  count, so there is no oracle; the lab sends one per commit (Task 5 tests).
