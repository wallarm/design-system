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
- Each row: scenario, DS result, lab result, verdict ("equal" or the named item), oracle row. The
  lab column is empty in this section; Task 8 fills it.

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

So DS treats a two-finger gesture as a one-finger pan of the first finger, and the remaining finger
keeps panning after the first lifts. The lab pinches instead (OB-IC15), and a pinch that drops to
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
