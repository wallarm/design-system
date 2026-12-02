# Behaviors Lab step 12 (ImageCropper): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** an Ark/Zag-free lab twin of DS ImageCropper on the kernel. That means a `cropImage` export, a pure crop geometry module in source pixels, and an `imageCropper` primitive with React parts, plus `packages/design-system/src/lab/ImageCropper/`. The twin behaves and looks 1:1 like DS (Zag fixed-crop-area mode), except for named oracle bugs. Its public API follows `packages/design-system/src/lab/API_CONVENTIONS.md`. Every break against DS is a row in `packages/design-system/src/lab/MIGRATION.md` under `image-cropper-api`. The DS components are not touched.

**Architecture:**
- **Kernel** (`packages/behaviors/src`):
  - `image/cropImage.ts` (a UI SDK `foundation/image/crop.ts` port with DS `exportCrop` semantics);
  - `primitives/imageCropper/imageCropperGeometry.ts` (pure; source-px model; Zag numbers);
  - `primitives/imageCropper/imageCropperPrimitive.ts` (a UI SDK frame-mode port, controller dropped);
  - `primitives/imageCropper/ImageCropper.tsx` (React parts);
  - root and `react` exports, and a primitive story in `packages/design-system/src/lab/primitives/`.
- **Lab** (`packages/design-system/src/lab/ImageCropper/`): the root, the viewport (frame + viewport), the image and the selection. `ImageCropperGrid` is re-exported from DS's Ark-free `ImageCropperGrid.tsx`. Also `index.ts`, `API.md`, `ImageCropper.test.tsx`, `ImageCropper.stories.tsx` and the `MIGRATION.md` section.
- **Order (R183):** Task 0 oracle baseline; Task 1 `cropImage`; Task 2 geometry; Tasks 3–5 the primitive (3: state, lifecycle, paint, ARIA, React parts and exports; 4: pointer pan and pinch, wheel, keys; 5: the R185 controlled transaction and the aspect change, conventions, notices and the primitive story); Task 6 lab twin; Task 7 lab stories; Task 8 final probes and README. Task 1 and Task 2 are independent and may run side by side. Every other task runs in order. Each task ends with green gates and its own commit.

**Tech stack:** TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook on `:6007`, `playwright-core` for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-image-cropper-design.md`.
- §2 is the oracle contract, §3 the final APIs, §4 the break table, and §7 rulings R183–R194.
- The oracle-bug ids OB-IC1…OB-IC14 are the spec's unified ones (its header table maps them to the recon ids).
- Earlier rulings (R97, R132–R182) come from the step 1–11 specs in the same folder.
- `packages/design-system/src/lab/API_CONVENTIONS.md` is binding (R133).
- The task **Interfaces** blocks below override the spec §3.1 signatures where they differ.
- **Task 0 verdicts bind every later task.** For an OB-IC id whose bug Task 0 records as not reproduced, implement the observed DS behavior, change that id's test to assert DS parity, and drop the id from `API.md`, the README and the measurements summary. The verdicts are in the measurements doc, "Oracle baseline" section, decisive rows.

**Recon:** `$RECON/{image-cropper,kernel-fit}.md`, where `$RECON` is `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-recon` (copied into the repo by Task 0; the originals are in `$SP/step12-recon/`). `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. The UI SDK clone, the probe scripts (R97: never committed) and the probe outputs live there. Where the recon files disagree, or where they conflict with the spec, the spec wins (header corrections, R184, R187, R189, R192). Line numbers are against commit `2b3149d1`. If a line has moved, find it by its code.

**UI SDK clone:** `$SP/uisdk` at `220c1a0`.
- Cropper files: `packages/core/src/components/image-cropper/{image-cropper,image-cropper-api,image-cropper-geometry,image-cropper-parts}.ts` and `packages/core/src/foundation/image/{crop,image,index}.ts`.
- Test: `packages/core/test/image-cropper.test.ts`. React: `packages/react/src/image-cropper.tsx`.
- If a file is missing, re-clone: `git clone https://github.com/vercel-labs/ui "$SP/uisdk-220c1a0" && git -C "$SP/uisdk-220c1a0" checkout 220c1a0`.

**Engine (read, never import in non-test code, never copy):** Zag `node_modules/.pnpm/@zag-js+image-cropper@1.43.3/node_modules/@zag-js/image-cropper/dist/` (`image-cropper.machine.mjs`, `image-cropper.connect.mjs`, `image-cropper.dom.mjs`, `utils/crop.mjs`, `utils/transform.mjs`).

**DS oracle:** `packages/design-system/src/components/ImageCropper/`:
- `ImageCropper.tsx`, `ImageCropperViewport.tsx`, `ImageCropperImage.tsx`, `ImageCropperSelection.tsx`, `ImageCropperGrid.tsx`, `useCropperMachine.ts`;
- `lib/{geometry,exportCrop}.ts` and their tests;
- `ImageCropper.test.tsx`, `ImageCropper.e2e.ts`, `ImageCropper.stories.tsx`, `stories/fixtures.ts`.

**Consumer:** `~/Projects/wallarm/core-frontend/apps/host/src/features/profile/components/AboutSection/AvatarRow/AvatarCropDialog/{AvatarCropDialog,AvatarCropDialogContent}.tsx` (read only).

**Ledger:** `.superpowers/sdd/2026-12-02-behaviors-lab-step12-image-cropper/progress.md`.

## Global Constraints

- **Commits.**
  - Types: refactor, test or docs only. The header is at most 100 characters; the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push. Never run a bare `git stash`. Use `git add -f` for files under `docs/superpowers`.
- **Untouched files.**
  - No diff under `packages/design-system/src/components/**` or `packages/design-system/src/theme/**`: `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme` must print nothing.
  - Also untouched (swap-time): `packages/migrator`, `packages/claude-design`, `packages/gen-ui`, `packages/mcp`, `src/guidelines/**`, `*.figma.ts`, `packages/design-system/src/index.ts`, `packages/design-system/package.json`, `src/patternBaseline.test.tsx` and its snapshot.
- **No Ark, no Zag source, no new dependencies.**
  - `lab/noArk.test.ts` stays green: no Ark, Zag or `@tanstack/*` reachable from `packages/behaviors/src` or `src/lab` sources.
  - The twin does not import `@radix-ui/react-compose-refs`. Use `useMergedRef` / `mergeRefs` from `@wallarm-org/behaviors/react` (`packages/behaviors/src/react/mergeProps.ts:25,40`).
  - No new runtime dependency in either package.
  - DS files are imported by file path, never through a DS `index.ts`, and only if they are Ark-free (the gate checks it).
    - Known clean: `components/ImageCropper/ImageCropperGrid.tsx`, `components/ImageCropper/stories/fixtures.ts` (stories only), `components/FileUpload/useFilePreviewUrl` (through `lab/FileUpload`), `Button`, `utils/cn`, `utils/testId`.
    - Known dirty (copy the look, never import): `ImageCropper.tsx`, `ImageCropperViewport.tsx`, `ImageCropperImage.tsx`, `ImageCropperSelection.tsx`, `ImageCropperContext.tsx`, `ImageCropperProvider.tsx` and `useCropperMachine.ts`.
    - `lib/geometry.ts` and `lib/exportCrop.ts` are Ark-free, but the kernel cannot import DS. Their code is ported into the kernel (it is our own code, so it needs no notice).
  - Zag numbers (zoom step, nudge tiers, pinch curve, clamp, the `aria-*` wording) are written fresh from the spec §2 and recon tables. They are cited in comments as behavior sources (`// Behavior: Zag updateZoom (machine.mjs:460-536)`), and they carry no header.
- **Ported code (R194).** Every file with UI SDK code starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md`, in the format "`src/<file>` and `<test>`, from `packages/core/src/<file>` and `packages/core/test/<file>`". UI SDK names are kept (`cropImage`, `CropImageOptions`, `ImageCrop`, `ImageSource`, `imageCropper`).
- **Geometry (R186).**
  - The state is in source px. `zoom` is stored exactly and never derived from a width. The crop size is always `fullCrop/zoom`. Floats are never rounded, except in ARIA text.
  - The viewport-px paint is derived through the spec §3.1 closed form.
  - No viewport-px offset is stored.
- **Conventions (`lab/API_CONVENTIONS.md`).**
  - Callbacks are `on<Key>Change(value, details)`, in property syntax.
  - Cancelable zoom details are the kernel `ChangeDetails` object passed through as is (never spread or copied). The lab narrows the kernel reason union with one typed cast per callback (R134, R135).
  - `onCropChange` is a notification: `{ reason, event? }`, with no `cancel`.
  - Reason spellings (R188): `wheel`, `pinch`, `zoom-key`, `image-load`, `image-error`, `drag`, `step-key`, `zoom-input` (new), `aspect-ratio-change` (new), `imperative` (kernel only). No synonyms.
  - **`MIGRATION.md` placement.** "Insert `## image-cropper-api (ImageCropper)`" means: add the section before `## Existing lab overlays without a section`. "In 'At the swap'" means: add bullets to the existing `## At the swap (DS-internal edits)` section at the end, each prefixed `image-cropper-api: …`.
- **Behavior and look 1:1 with DS.** Any deviation is a named item (an `OB-IC*` id or a ruling number) in `lab/ImageCropper/API.md` and in the measurements doc.
- **Markup.**
  - No `data-scope`, `data-part`, `dir` or Zag ids. Dropping the root `dir="ltr"` is a break (spec §4 row 7, OB-IC14): children now inherit the page direction. `data-slot` goes on every part, with the DS names (`image-cropper`, `image-cropper-frame`, `image-cropper-viewport`, `image-cropper-image`, `image-cropper-selection`, `image-cropper-grid`) through the `createParts` slot override (`{ as, slot }`).
  - Lab inline `style` only for runtime geometry (R160): the frame `aspect-ratio`, the viewport width/height, the image `transform`, and the selection `left/top/width/height`. Zag's static inline styles are emitted by the kernel slots as `style` from pure state (R198), never as lab classes and never as Tailwind in the kernel.
  - No hand memoization (`useMemo`, `useCallback`, `React.memo`), no ref reads or writes in render, no new React Compiler bailouts.
- **Tests.**
  - Rstest only. Locate by `data-testid`; `getByRole` is fine for a11y assertions. Never `data-slot`, `data-scope` or `data-part`.
  - jsdom measuring copies the DS mock: `getBoundingClientRect` returns `style.width` / `style.height` or 100 (`ImageCropper.test.tsx:13-21`). Images complete via `completeImage(el, w, h)` (`:30-37`). Canvas `getContext` / `toBlob` are mocked as in `lib/exportCrop.test.ts`.
  - jsdom has no `PointerEvent`. Build pointer events the way `packages/behaviors/src/behaviors/drag.test.ts:11-21` does (`pointer` / `ev`): a `MouseEvent` with `bubbles`, `cancelable`, `clientX/Y` and `buttons`, then `Object.assign(e, { pointerId, pointerType, isPrimary })`. Dispatch the press on the element (React's delegated `onPointerDown` sees it) and the moves on `document`.
  - Every DS unit test and every DS e2e scenario of ImageCropper is ported as an Rstest test on the twin, by test id. A DS test that pins Zag internals (the `--image-zoom` / `--image-offset-x` / `--crop-x` CSS variables) is replaced by an assertion on the image `transform` and the selection ARIA, and the replacement is named in a comment. Pixel-export e2e scenarios become geometry assertions on the emitted `crop` (the region a canvas would draw); their pixel form is probe P3–P5.
  - Type tests (R132): `Equals` from `lab/testing/typeEquals.ts` pins each changed prop and callback, each public reason union, and each removed prop (`// @ts-expect-error` on a JSX use, or `Equals<Extract<keyof P, 'x'>, never>`). It pins `Equals` against DS for each unchanged key (`minZoom`, `maxZoom`, `zoom`, `defaultZoom`, the part HTML props).
  - Exports test: a runtime `Object.keys` test of `lab/ImageCropper/index.ts` against the exact value-name list (`ImageCropper`, `ImageCropperGrid`, `ImageCropperImage`, `ImageCropperSelection`, `ImageCropperViewport`, `cropImage`), and a compile-time `import type { …every exported type… } from './index'`.
  - `lookParity` (`lab/testing/lookParity.tsx`) on a loaded and measured fixture, expecting `''`. No `labOnlyClasses` (Zag's static styles are kernel `style`, R198). `ignoreAttrs` for `data-disabled` on `image-cropper-viewport` and `image-cropper-selection` (OB-IC2), and for `dir` on `image-cropper` (OB-IC14). `extraAttrs: ['data-panning']`.
  - `patternProblems(cropperRoot, 'slider')` (exported from `@wallarm-org/behaviors/testing`, awaited, with `act` as `src/patternBaseline.test.tsx:40-49` does), pinned with `toEqual([...])`. Expected problems are certain (ArrowRight moves the image right, so `aria-valuenow` falls; there is no Home/End); each entry carries a comment naming it as copied oracle structure. `checkPattern` throws on the first problem, so it cannot be used here.
- **Stories (R193).**
  - Title `Behaviors Lab/Components/ImageCropper` (ids `behaviors-lab-components-imagecropper--<story>`). One lab story per DS story with the same names: `Avatar`, `Landscape`, `With File Upload` (export `WithFileUpload`), `Controlled`, `Geometry`. The lab half sits above the DS half, which is embedded unchanged through `import * as DsStories from '../../components/ImageCropper/ImageCropper.stories'`.
  - No wrapper components. No inline arrow callbacks in JSX: handlers are named before `return`. The DS test ids are kept.
  - Primitive story: `lab/primitives/ImageCropper.stories.tsx`, titled `Behaviors Lab/Primitives/ImageCropper`, unstyled.
- **Probes.**
  - Headless `playwright-core` against `http://localhost:6007`, DS story vs lab story. Scripts go in `$SP/step12/probes/` and shots in `$SP/step12/shots/`, never in the repo. Do not start or stop Storybook. If a new story is missing (an indexer break), report it to the controller.
  - Never run the repo e2e or e2e:docker suites, and commit no screenshots (R97).
  - Record results in `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md` (Task 0 creates it). Each row gives the scenario, the DS result, the lab result, "equal" or the named item, and the oracle row (a DS test or e2e `file:line`, or a recon row).
- **K-gates (kernel).** Run from the repo root unless shown. `pnpm test` is watch mode; do not use it.
  - `cd packages/behaviors && npx rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`, 0 bailouts
  - `pnpm exec biome check <changed files>`
  - `pnpm --filter @wallarm-org/behaviors build` (DS resolves `@wallarm-org/behaviors` types through `dist`)
  - `cd packages/design-system && npx rstest run src/lab/noArk.test.ts` (it also scans `packages/behaviors/src`)
  - A task that adds a `lab/primitives/*.stories.tsx` also runs `pnpm --filter @wallarm-org/design-system typecheck` and `pnpm exec biome check` on that story.
- **L-gates (lab).**
  - `cd packages/design-system && npx rstest run src/lab src/patternBaseline.test.tsx`
  - `pnpm --filter @wallarm-org/design-system typecheck`
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, no new bailouts under `src/lab` (the bailout in `src/utils/syncLayerZIndex.ts` already exists)
  - `pnpm exec biome check <changed files>` (the 2 warnings in `lab/FileUpload` already exist)
  - `git diff --stat 96729bcc -- packages/design-system/src/components packages/design-system/src/theme`, which prints nothing

## Review Focus

1. **Pixel parity of the paint (R186).** The image transform, viewport size and selection rect come from the source-px state through the closed form, and they equal DS within 1e-9 px in the equivalence test and 0 px in the probe. No stored viewport offset. Pinned in Tasks 2, 3 and 8.
2. **Controlled zoom (R185, R195).**
   - An accepted wheel or pinch keeps its pointer anchor, also for two events before one commit.
   - A rejected request or `details.cancel()` moves nothing (zoom and position).
   - A later unrelated prop change re-centres.
   - The transaction runs in an `onOptions` listener, never in `sync`; `pending` is settled at the commit after its request (no timer), and `onCropChange` fires once per commit, also under StrictMode.
   - Pinned in Tasks 5 and 6, and probed in Task 8 (P8).
3. **Gesture correctness (R187).**
   - The document follow has no capture.
   - A mouse needs button 0. A non-primary touch is ignored.
   - A second pointer on the viewport ends the pan and starts a pinch with Zag's curve, clamped once per move (`pinchStep`), and the live anchor (OB-IC5, OB-IC15). The last distance and midpoint update on every move.
   - The remaining finger does not pan.
   - A wheel, key zoom or nudge during a pan works and rebases the pan (OB-IC15).
   - `pointercancel` ends the gesture (OB-IC6).
   - A consumer `onPointerDown` that prevents skips both focus and pan (R197).
   - Listeners are removed on disconnect (StrictMode).
   - Pinned in Task 4.
4. **Keys and wheel.**
   - ±0.1 steps; the nudge tiers 1/10/50; Alt+arrow unhandled.
   - Ctrl/Meta/Alt + `+`/`-` pass through (OB-IC4).
   - `deltaY === 0` is ignored (OB-IC3); the wheel always calls `preventDefault`.
   - RTL swaps (OB-IC14).
   - A consumer `preventDefault` vetoes (OB-IC9).
   - Pinned in Tasks 2 and 4.
5. **Lifecycle.**
   - A cached image loads at bind (`el.currentSrc === el.src`, DOM properties), and `onCropChange` fires in that mount commit (R196).
   - A src change sends `null` then the centred crop, once per src.
   - A resize keeps the crop (OB-IC7); an aspect change re-centres at the same zoom, once.
   - A source change asks for `clamp(defaultZoom)` at the change, before load (DS timing, OB-IC11); the first src asks for nothing.
   - An error sends `null` with `image-error`.
   - Pinned in Tasks 3, 5 and 6.
6. **Export (R189).** `cropImage` keeps DS semantics (exact size, `high` smoothing, `null` on any failure, PNG 0.92 defaults) and accepts an img, a Blob or a string, which decode through an `<img>`. The emitted crop exports the same region DS's `getCropData` would, except OB-IC8. Pinned in Tasks 1 and 6, and probed in Task 8 (P3–P5).
7. **Analytics and test ids.**
   - `ref` and rest props land on the viewport, the img and the selection. `className` and `style` go on the frame.
   - The test-id cascade matches DS, with nothing derived when the root has no test id.
   - The root `id` is used verbatim and seeds the part ids; a part `id` registers with the root (R199), so `aria-controls` matches.
   - Pinned in Task 6.

---

### Task 0: Recon into the repo and the oracle baseline (R191, run first)

**Context:** read the plan's Global Constraints, spec §2 (with the header corrections), the spec's oracle-bug table, R191, and the parity sections of both recon files (`image-cropper.md` §6, `kernel-fit.md` §6). DS stories: `packages/design-system/src/components/ImageCropper/ImageCropper.stories.tsx` (`inputs-imagecropper--avatar|landscape|with-file-upload|controlled|geometry`). DS e2e helpers: `ImageCropper.e2e.ts:1-52` (`waitForImage`, `readResult`, `save`).

**Files:**
- Create `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-recon/` holding exact copies of `$SP/step12-recon/image-cropper.md` and `$SP/step12-recon/kernel-fit.md`.
- Create `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md` (header, method, an "Oracle baseline" section, and empty sections "Kernel", "Lab ImageCropper", "Final rerun").
- Create `.superpowers/sdd/2026-12-02-behaviors-lab-step12-image-cropper/progress.md` (task list, one line per task, with status).
- No source files.

**Interfaces:** none produced. The measurements doc is the input of every later probe step.

- [ ] **Step 1. Copy the recon.** `mkdir -p docs/superpowers/specs/2026-12-02-behaviors-lab-step12-recon && cp $SP/step12-recon/{image-cropper,kernel-fit}.md docs/superpowers/specs/2026-12-02-behaviors-lab-step12-recon/`. Then `diff` each copy against its source: no output.
- [ ] **Step 2. Run the decisive probes first** (`$SP/step12/probes/baseline.mjs`, DS only, viewport 1280×720, Chromium headless). For each, record the observed DS behavior. A named fix whose bug does not reproduce is recorded as "not reproduced"; Tasks 3–6 then implement the DS behavior for it (see "Task 0 verdicts" above).
  - **OB-IC1:** Geometry. `mouse.down` on the viewport centre, move +20 px, then read `getComputedStyle(viewport).cursor` before `mouse.up`. `grab` confirms the bug.
  - **OB-IC3:** Avatar. `page.mouse.wheel(40, 0)` (a pure `deltaX`) over the viewport after a `+` key. Read the thumb or `aria-valuetext` zoom percent. A drop confirms the bug.
  - **OB-IC4:** focus the selection and press `Control+=`. Read the zoom percent and whether `defaultPrevented` (patch a capture-phase document listener that records it).
  - **OB-IC5:** Avatar inside a scrolled page. Set `document.scrollingElement.scrollTop` after load (wrap with a tall body via `page.addStyleTag`), then pinch via CDP `Input.dispatchTouchEvent` with **both touches in one `touchStart`** (two touches spreading 40 → 80 px about a point P). Record whether it zoomed at all and which viewport point stayed still. If DS does not zoom (OB-IC15 below), record OB-IC5 as code-verified only (`machine.mjs:551,563`), not reproduced in a browser, and keep the live-rect fix: it costs nothing and DS has no reachable pinch to be equal to.
  - **OB-IC15:** Avatar. (a) CDP touch: a first `touchStart` on the viewport centre, one `touchMove` of 2 px, then a second `touchStart` adding a touch 60 px away, then 5 `touchMove`s spreading the pair ×1.5. Record the zoom percent after each step (DS: unchanged expected) and the image bbox (DS: the pan jitters between the two fingers' points). (b) Geometry: `mouse.down` on the viewport, move 10 px, `page.mouse.wheel(0, -100)`, read the zoom percent and `window.scrollY` (DS: no zoom; the page may scroll), then press `+` and `ArrowRight` with the selection focused (DS: no change, `defaultPrevented` true), then `mouse.up`.
  - **OB-IC16:** With File Upload. After the first image loads, record the root `aria-description`; then upload a broken file and record it during loading and after the error (DS: the old sentence expected, not the loading text).
  - **OB-IC6:** CDP touch `touchStart` → `touchMove` +20 → `touchCancel`, then move a mouse with no button. Record whether the image keeps moving or the root keeps `data-panning`.
  - **OB-IC7:** Landscape. Zoom to 2 with `+` ×10, nudge with ArrowRight ×5, then `page.setViewportSize({ width: 260, height: 720 })`. Record the zoom percent and `aria-valuetext` after the ResizeObserver tick.
  - **OB-IC8:** Landscape at the default 1280×720 viewport (its `w-[280px]` frame is `280 × 157.5`, the cover viewport `315 × 157.5`; no resize). Save, then read the result pixels at the 4 band edges with the e2e `readResult` routine, and compute the source rect DS drew from `getCropData` (`page.evaluate` on the Ark API is unavailable, so infer the rect from the band boundaries in `stories/fixtures.ts`). Compare it with the exact closed form (spec §3.1 `paint` inverse).
  - **OB-IC11:** no DS story combines a controlled zoom with a source change, so this row is **code-verified**, not probed: `image-cropper.machine.mjs:665-671` (RESET → `context.initial('zoom')`) plus `useCropperMachine.ts` (a controlled first value is the initial). Record that verdict with the citation. Probe only the uncontrolled half: in Geometry, `+` ×5, then `cropper-replace` → zoom 1 (the mount-time zoom). Also record the timing: in With File Upload, zoom with `+` ×5, then upload a broken file, and read the Slider value before the error appears and after (DS: back to 1 at the change, spec §2 Lifecycle).
  - **OB-IC14:** Avatar inside `dir="rtl"` (`page.evaluate` sets `document.documentElement.dir = 'rtl'` before load). Focus the selection and press ArrowRight. Record the `aria-valuetext` X change sign.
- [ ] **Step 3. Baseline rows** (same script, DS only, also kept as the expected values for Task 8):
  - **Attribute dump** of root, frame, viewport, image, selection and grid on each story after ready: role, every `aria-*`, `tabindex`, every `data-*`, `id`, `dir`, the computed `transform`, `cursor`, `visibility`, `overflow`, `touch-action`, `user-select`, `pointer-events`, `border-radius`, `background-color`, and the bounding boxes.
  - **Avatar ARIA literals** for Task 2: the root `aria-description` and the selection `aria-valuenow` / `aria-valuemax` / `aria-valuetext` at zoom 1 and after `+` ×13 (zoom 2.3), copied verbatim.
  - **Before ready** (block the image request with `page.route` and fulfil it after the dump): root `aria-busy`, selection `tabindex` / `aria-disabled` / `aria-valuenow` / `aria-valuemax` / `aria-valuetext`, the root `aria-description` loading text. The same selection values after a broken-file error in With File Upload.
  - **Wheel:** `deltaY −100` at frame (0.75, 0.25) ×3, then `+100` ×5. Record the image bbox and `aria-valuetext` after each.
  - **Keys:** `+` ×3, `Shift+ArrowRight` ×4, `ArrowUp`, `Control+ArrowLeft`, `Meta+ArrowLeft`, `Alt+ArrowRight` (prevented? moved?), `-` ×3. Record the image bbox and `aria-valuetext` after each.
  - **Drag:** Geometry, a mouse drag of +40 px. Avatar at `End` zoom (`+` until the percent stops), drag +500/+200. Then right and middle mouse presses (no pan expected), with focus on the selection after a left press.
  - **Pinch** (CDP, two touches in one `touchStart`, spread ×1.5 in 5 steps about the frame centre): zoom per step and the image bbox, then lift one finger and move it 30 px (pan or not). Expected from OB-IC15: no zoom, a pan.
  - **Export:** replay every e2e pixel scenario (`ImageCropper.e2e.ts:68-191`) and record the `readResult` values.
  - **Controlled:** the e2e `:236-277` sequence (slider 1.5 → 1.6, `+` → 1.7; lock; Home, `+`, wheel → bbox unchanged). Also an **accepted** wheel at frame (0.75, 0.25): record the image bbox, which shows whether the pointer anchor held (R185).
  - **Resize:** Landscape at a 240 px viewport (page resized). Record the frame aspect.
  - **Timing:** ms from the image `load` event to Save enabled (a `MutationObserver` on the button's `disabled`).
- [ ] **Step 4. Write the measurements doc:** a header (date, commit, Storybook `:6007`, Chromium version, viewport, method), the "Oracle baseline" section with every row above (decisive rows first, each marked reproduced or not), and the empty sections.
- [ ] **Step 5. Commit:** `docs(behaviors): record the step 12 image cropper recon and oracle baseline` (`git add -f` for both docs paths).

### Task 1: Kernel `cropImage` (R189, R194)

**Context:** read the plan's Global Constraints and Review Focus 6, spec §3.1 `image/cropImage.ts`, and R189. UI SDK `packages/core/src/foundation/image/{crop,image,index}.ts` (`load`, `outputSize`, `encode`, `drawCrop`, and `cropImage`, documented from `crop.ts:200`; find it by name) and `packages/core/test/image-cropper.test.ts` (any `cropImage` cases). DS `components/ImageCropper/lib/exportCrop.ts` and `exportCrop.test.ts` (the mocks and the three cases), and `lib/geometry.ts:12-16` (`validateOutputSize`). Kernel `src/index.ts`, `src/index.test.ts`, `THIRD_PARTY_NOTICES.md`.

**Files:**
- Create `packages/behaviors/src/image/cropImage.ts` and `packages/behaviors/src/image/cropImage.test.ts`.
- Modify `packages/behaviors/src/index.ts`, `src/index.test.ts` and `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
```ts
// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
export type ImageCrop = { x: number; y: number; width: number; height: number };   // source px, floats
export type ImageSource = HTMLImageElement | Blob | string;
export type CropImageOptions = {
  width?: number;             // default Math.round(crop.width); positive safe integer, else RangeError
  height?: number;            // default Math.round(crop.height); same rule
  type?: 'image/png' | 'image/jpeg' | 'image/webp';   // default 'image/png'
  quality?: number;           // default 0.92
};
export function cropImage(source: ImageSource, crop: ImageCrop, options?: CropImageOptions): Promise<Blob | null>;
```
- `crop.width <= 0 || crop.height <= 0`, or a non-finite crop field → `RangeError` (UI SDK). An invalid `width` / `height` → `RangeError` with DS's message shape. Both are thrown synchronously in the async function, so they reject the promise.
- `HTMLImageElement` source: it returns `null` unless `complete && naturalWidth && naturalHeight` (DS). It never re-decodes.
- `Blob` source: `URL.createObjectURL`, then a new `Image` from the source's realm (`globalThis.Image`), `decode()`, then draw, then `URL.revokeObjectURL` in `finally`. `string` source: a new `Image` with `crossOrigin = 'anonymous'`, `src`, `decode()`. A decode failure gives `null`.
- Draw: `canvas = (img.ownerDocument ?? document).createElement('canvas')`, sized exactly. It returns `null` when the browser clamps the size (the DS check), `null` with no `2d` context, `imageSmoothingEnabled = true`, `imageSmoothingQuality = 'high'`, `drawImage(img, x, y, w, h, 0, 0, W, H)`, and `toBlob(resolve, type, quality)`. Any throw (a tainted canvas) gives `null`.
- Dropped and listed in the file's header comment: rotation, flip, circle, `name` / `File`, `ImageBitmap` / `OffscreenCanvas`.

- [ ] **Step 1. Write the failing tests** (`cropImage.test.ts`, jsdom, with the canvas mocked as in DS `exportCrop.test.ts`):
  - the three DS cases ported verbatim against `cropImage(img, rect, { width, height })`: not loaded → `null`; a cross-origin `getContext` / `toBlob` throw → `null`; canvas creation or encoding failure → `null`;
  - exact draw arguments: a crop `{ x: 10.5, y: 20.25, width: 100.5, height: 50.25 }` with `{ width: 256, height: 128 }` calls `drawImage(img, 10.5, 20.25, 100.5, 50.25, 0, 0, 256, 128)`, `imageSmoothingQuality === 'high'`, `toBlob(…, 'image/png', 0.92)`;
  - defaults: no `width` / `height` → canvas `101 × 50` (rounded crop size);
  - validation, the DS `lib/geometry.test.ts` `validateOutputSize` cases ported onto `cropImage` options: `width` and `height` each of `0`, `-1`, `NaN`, `Infinity`, `1.5` reject with `RangeError`, and `{ width: 1024, height: 512 }` is accepted; plus `crop.width: 0` and `crop.x: NaN` reject with `RangeError`;
  - a size clamp (the mocked canvas keeps `width` at 0) → `null`;
  - `Blob` source: `URL.createObjectURL` / `revokeObjectURL` stubbed and `Image.prototype.decode` resolved with a natural size defined. The draw happens and revoke is called once, also on a decode rejection (→ `null`);
  - `string` source: the created image has `crossOrigin === 'anonymous'`, and a decode rejection gives `null`;
  - `options.type: 'image/webp', quality: 0.9` pass through to `toBlob`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Exports:** add `cropImage`, `CropImageOptions`, `ImageCrop` and `ImageSource` to `src/index.ts` (explicit names). In `src/index.test.ts` add one `it('exports cropImage from the root')` asserting `root.cropImage` is the `./image/cropImage` export (the file has per-feature `it` blocks, not one pinned list), and pin the three types with a type-only import in that test file.
- [ ] **Step 4. Notices:** add "`src/image/cropImage.ts` and `cropImage.test.ts`, from `packages/core/src/foundation/image/crop.ts`".
- [ ] **Step 5. Run the K-gates. Commit:** `refactor(behaviors): add cropImage for exact client-side crops`.

### Task 2: Kernel crop geometry in source pixels (R186, R187)

**Context:** read the plan's Global Constraints and Review Focus 1 and 4, spec §2 (Wheel, Pinch, Keys, Pan), §3.1 `imageCropperGeometry.ts`, and R186. The measurements doc `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md` ("Oracle baseline": the decisive rows and the Avatar ARIA literals). Zag `image-cropper.machine.mjs:460-536` (`updateZoom`), `:540-577` (pinch), `utils/crop.mjs:329-353` (`clampOffset`, fixed branch, rotation 0), `:484-507` (nudge), `utils/transform.mjs:3-21` (matrix). DS `ImageCropper.tsx:104-142` (the source-rect closed form and the selection values), `lib/geometry.ts`. UI SDK `components/image-cropper/image-cropper-geometry.ts` (`largest`, `centered`, `zoomCrop`).

**Files:**
- Create `packages/behaviors/src/primitives/imageCropper/imageCropperGeometry.ts` and `imageCropperGeometry.test.ts`.
- Modify `THIRD_PARTY_NOTICES.md` (the `fullCrop` / `cropAt` port).

**Interfaces (produces):**
```ts
// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.  (fullCrop/cropAt; the rest is Zag-derived, cited)
import type { ImageCrop } from '../../image/cropImage';
export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export const ZOOM_STEP = 0.1;           // Zag zoomStep
export const MIN_PINCH_DISTANCE = 1;    // Zag
export function coverSize(natural: Size, frame: Size): Size;                 // DS getCropperGeometry().viewport
export function fullCrop(natural: Size, aspect: number): ImageCrop;          // largest centred crop of `aspect`
export function cropAt(natural: Size, aspect: number, zoom: number, center: Point): ImageCrop; // size fullCrop/zoom, clamped inside
export function clampCrop(crop: ImageCrop, natural: Size): ImageCrop;
export function zoomAbout(crop: ImageCrop, natural: Size, aspect: number, nextZoom: number, anchor: Point): ImageCrop; // anchor in source px stays still
export function panBy(crop: ImageCrop, natural: Size, delta: Point, scale: number, zoom: number): ImageCrop; // delta in viewport px; image follows the pointer
export function pinchStep(crop: ImageCrop, natural: Size, aspect: number, zoom: number, nextZoom: number, anchor: Point, panDelta: Point, scale: number): ImageCrop; // Zag order: anchor + pan unclamped, then one clamp
export function paint(crop: ImageCrop, zoom: number, natural: Size, frame: Size): { viewport: Size; selection: ImageCrop; offset: Point };
export function viewportToSource(point: Point, crop: ImageCrop, zoom: number, natural: Size, frame: Size): Point;
export function stepZoom(zoom: number, direction: 1 | -1, min: number, max: number): number;   // ±ZOOM_STEP, clamped
export function pinchZoom(zoom: number, distance: number, lastDistance: number, min: number, max: number): number; // Zag curve
export function nudge(event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>, rtl: boolean): Point | null; // viewport px the image moves; null = not handled
export function selectionValues(crop: ImageCrop | null, natural: Size | null, zoom: number): { now: number; max: number; text: string };
export function rootDescription(zoom: number, selection: ImageCrop | null): string;   // DS/Zag root aria-description, viewport px rounded
```
- `paint`: `viewport = coverSize(natural, frame)`, `s = natural.width / viewport.width`, `selection = { x: (vw − fw)/2, y: (vh − fh)/2, width: fw, height: fh }`, `offset.x = selection.x − vw/2 − zoom·(crop.x/s − vw/2)` (and the same for y). The transform is `matrix(zoom,0,0,zoom,offset.x,offset.y)`.
- `pinchStep`: one pinch move. The anchor (source px, from the midpoint) stays still under `nextZoom` and the crop moves by `panDelta` (viewport px), both unclamped; then `clampCrop` once. Zag's `updateZoom` always clamps when there is a `panDelta` (`machine.mjs:509-530`). It also covers the pan-only case `nextZoom === zoom`.
- `selectionValues`: for `crop === null` (or `natural === null`) → `{ now: 0, max: 0, text: 'Image position X 0, Y 0 pixels. Zoom ${round(zoom·100)}%.' }` (DS's loading / error fallback, spec §2). Otherwise `hRange = max(0, natW − crop.width)`, `vRange` likewise; `now = max(0, round(hRange >= vRange ? crop.x : crop.y))`; `max = round(max(hRange, vRange))`; `text = 'Image position X ${max(0, round(crop.x))}, Y ${max(0, round(crop.y))} pixels. Zoom ${round(zoom·100)}%.'` (DS `ImageCropper.tsx:132-142`).
- `rootDescription(zoom, null)` = `'Image cropper preview loading'`. Otherwise it gives the Zag sentence with `zoom.toFixed(2)`, `0 degrees rotation`, and the rounded selection rect.
- `nudge`: ArrowRight `+x`, ArrowLeft `−x`, ArrowDown `+y`, ArrowUp `−y`; step 50 if Ctrl or Meta, else 10 if Shift, else 1. In `rtl`, Left and Right swap. Alt → `null`. Other keys → `null`.
- `pinchZoom`: if `|distance − lastDistance| <= MIN_PINCH_DISTANCE`, scale = 1; else `scale = clamp(distance/lastDistance, 0.5, 2)`, and the result is `clamp(zoom · scale², min, max)`.

- [ ] **Step 1. Write the failing tests** (`imageCropperGeometry.test.ts`):
  - the 3 DS `lib/geometry.test.ts` cover cases (landscape and portrait in a square frame, a rectangular frame) ported onto `coverSize` and `paint().selection` (the other two DS cases test `validateOutputSize` and live in Task 1);
  - `fullCrop`: 400×200 at aspect 1 → `{ x: 100, y: 0, width: 200, height: 200 }`; 600×300 at 16/9 → width 533.33…, centred;
  - `zoomAbout` keeps the anchor still and stays inside on zoom-out at an edge, and zoom-in about an interior anchor never needs clamping;
  - `nudge`: every key/modifier row (1, 10, 50, 50 with Meta, Alt null, RTL swap, `Enter` null);
  - `stepZoom` clamps at min and max; `pinchZoom` follows the threshold, the clamp at 0.5 and 2, the square, and min/max;
  - `selectionValues` and `rootDescription` text, character for character, for the Avatar fixture (`PORTRAIT` 200×300 in a 100 px square frame) at zoom 1 and 2.3. The expected strings are the Task 0 "Avatar ARIA literals", pasted into the test as literals (never recomputed with the formulas under test); `selectionValues(null, null, 1)` equals the Task 0 before-ready values;
  - **Zag equivalence (R186).** In the test file, write a reference **viewport-px model** from the cited Zag lines: state `{ zoom, offset }`; `updateZoom` with `point` / `panDelta` / clamp-on-zoom-out / always-clamp-with-panDelta; fixed `clampOffset`; the nudge adds `step` to the offset; the pan sets `offsetStart + Δ` clamped. Drive it and the source-px model (`zoomAbout`, `panBy`, `stepZoom`, and `pinchZoom` + `pinchStep` for the pinch, the exact functions Task 4 calls) through 200 seeded random sequences of {wheel at a random frame point, pan by a random delta, nudge, `+`/`-`, pinch step with a random spread and midpoint} on three fixtures (landscape, portrait and square sources; frames 100², 280×157.5, 64²; min/max 1/4). After each step, assert the `paint().offset` and the zoom equal the reference within `1e-9`, and that the DS closed form (`ImageCropper.tsx:110-119`) applied to the reference gives back `crop.x/y` within `1e-9`;
  - `pinchStep` vs `zoomAbout` then `panBy`: a zoom-out that overshoots an edge while the pan pulls back gives the reference result with `pinchStep`, and a different one with the double clamp (the test documents why `pinchStep` exists);
  - no rounding: a pan by 0.3 px at zoom 4 moves `crop.x` by exactly `−0.3·s/4`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** add "`src/primitives/imageCropper/imageCropperGeometry.ts` (`fullCrop`, `cropAt`), from `packages/core/src/components/image-cropper/image-cropper-geometry.ts`".
- [ ] **Step 4. Run the K-gates. Commit:** `refactor(behaviors): add image cropper geometry in source pixels`.

### Task 3: Kernel `imageCropper` primitive, part 1: state, lifecycle, paint, ARIA and React parts (R186, R188, R194, R196, R198)

**Context:** read the plan's Global Constraints, Review Focus 1 and 5, spec §2, §3.1 (the primitive and React bullets), R188, R196 and R198. The measurements doc ("Oracle baseline", decisive rows: an OB-IC id recorded as not reproduced is implemented as DS behaves, see "Task 0 verdicts").
- UI SDK: `components/image-cropper/{image-cropper,image-cropper-api,image-cropper-parts}.ts` (the frame-mode subset: options and state, the `cropFor === src` once-per-src rule `image-cropper-api.ts:286-298`, the viewport slot `image-cropper-parts.ts:114-160`, the image `bind` cached-image check `:185-200`), and `packages/react/src/image-cropper.tsx`.
- Zag (behavior source): `image-cropper.connect.mjs:150-322`, `image-cropper.machine.mjs:163-170,665-671`.
- DS: `ImageCropper.tsx:40-170` (the reset at a source change, the selection fallback values), `ImageCropperImage.tsx:28-46` (the cached-image rule, `node.currentSrc === node.src`).
- Kernel: `kernel/definePrimitive.ts` (`sync` is pure; `options`; `onOptions`), `kernel/createChange.ts`, `react/createParts.tsx` (slot override `{ as, slot }`; `def.props` are filtered off the DOM; the DEV `id` check), `react/usePrimitive.ts`, `react/mergeProps.ts`, `primitives/avatar/avatarPrimitive.ts` (`imageStatus`, the `watchImage` pattern; its image slot reads `src` from `view.props`), `primitives/canvas/canvasPrimitive.ts:263-300` (a native non-passive wheel in `bind`, kernel-owned static styles).
- Consumes Task 1 (`ImageCrop`) and Task 2 (geometry).

**Files:**
- Create in `packages/behaviors/src/primitives/imageCropper/`: `imageCropperPrimitive.ts`, `ImageCropper.tsx`, `ImageCropper.test.tsx`.
- Modify `react/primitives.ts`, `react/index.ts` (if it re-exports primitives explicitly), `src/index.ts`, `src/index.test.ts`.

**Interfaces (produces):**
```ts
export type ImageCropperZoomReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative';
export type ImageCropperCropReason = 'image-load' | 'image-error' | 'drag' | 'pinch' | 'wheel' | 'step-key'
  | 'zoom-key' | 'zoom-input' | 'aspect-ratio-change' | 'imperative';
export interface ImageCropperOptions {
  aspectRatio?: number;                 // default 1; finite > 0, else RangeError (thrown from sync, which only validates)
  zoom?: number; defaultZoom?: number;  // default 1; clamped to [minZoom, maxZoom]; a non-finite controlled zoom throws RangeError (DS)
  onZoomChange?: (zoom: number, details: ChangeDetails<ImageCropperZoomReason>) => void;
  minZoom?: number; maxZoom?: number;   // 1 / 5; throws unless 1 <= minZoom <= maxZoom, both finite (DS)
  onCropChange?: (crop: ImageCrop | null, details: { reason: ImageCropperCropReason; event?: Event }) => void;
}
export interface ImageCropperState {
  src: string | null; status: 'loading' | 'loaded' | 'error'; natural: Size | null; frame: Size | null;
  zoom: number; crop: ImageCrop | null; panning: boolean; pinching: boolean;
}
export const imageCropper;   // name 'image-cropper'; controlled: ['zoom']; options: ['aspectRatio', 'minZoom', 'maxZoom']
// slots: root, frame, viewport, image (no slot props), selection, grid
// api: { getCrop(): ImageCrop | null; getZoom(): number; isReady(): boolean } + internal handlers
```
- **Config.**
  - `options: ['aspectRatio', 'minZoom', 'maxZoom']`, so `createParts` keeps them off the root `<div>`.
  - `sync` is pure and only validates (throws `RangeError`). It runs inside every part's snapshot read and under StrictMode twice; it never fires a callback, reads or clears closure state, or computes a crop. Without a validation need it can be left out.
  - The kernel applies a defined controlled `zoom` raw after `sync` (`optionState`), so the primitive reads the zoom through one clamping selector `zoomOf(state, options)` wherever it uses it.
- **Ready** = `status === 'loaded' && natural && frame && crop` (a selector). The root gets `aria-busy="true"` while not ready. The selection gets `tabindex` 0 / −1 and `aria-disabled` while not ready.
- **Static styles (R198)**, emitted as slot `style` from pure state, merged under the consumer's:
  - viewport `overflow:hidden; touch-action:none; user-select:none`;
  - image `pointer-events:none; user-select:none; will-change:transform`;
  - selection `position:absolute; touch-action:none`, plus `visibility:hidden` while `frame` is null.
- **root** attrs:
  - `role=group`, `aria-label='Image cropper'`, `aria-roledescription='Image cropper'`, `aria-description = rootDescription(zoom, ready ? paint().selection : null)`. The loading text whenever not ready, also during a swap and after an error (OB-IC16).
  - `aria-controls = '${viewportId} ${selectionId}'` from the kernel ids (the root `ids` option overrides them; Task 6 feeds it).
  - `data-state` = status, `data-panning` while panning.
  - No `aria-live` (OB-IC10), no `dir`, no CSS variables (R192).
- **frame:**
  - `bind` measures with `getBoundingClientRect` now and on each `ResizeObserver` tick (guarded by `el.ownerDocument.defaultView?.ResizeObserver`), and writes `frame` only when it changed. Writing a new `frame` changes **no** zoom or crop (OB-IC7) and fires no callback.
  - Inline `aspect-ratio: aspectRatio`.
- **viewport:** `role=presentation`, `data-panning`, inline `width`/`height` = `coverSize` (once `natural && frame`), and the static style. Its gesture handlers come in Task 4.
- **image** (no slot props; `src` is a normal attribute the consumer passes, as the avatar image slot does):
  - `role=presentation`, `aria-hidden=true`, `draggable=false`.
  - `data-state = state.src === view.props.src ? state.status : 'loading'` (pure; the DS keying).
  - Inline `transform: matrix(zoom,0,0,zoom,ox,oy)` once `ready`.
  - `bind`:
    - It reads the element's `src`. If it differs from `state.src`, it sets `{ src, status: 'loading', natural: null, crop: null }` and calls `onCropChange(null, 'image-load')` if the crop was non-null. If an earlier src existed (`state.src !== null`), it also requests zoom `clamp(defaultZoom)` with reason `image-load` through `requestZoom` (below) at once, so the zoom resets before the new image loads and also when it then fails (DS timing, spec §2 Lifecycle; OB-IC11). The **first** src requests nothing, so a controlled first value stands and `onZoomChange` never fires on mount.
    - It checks a cached image at once and once more in a microtask: `imageStatus` from `avatarPrimitive.ts`, plus DS's `el.currentSrc && el.currentSrc === el.src` (both DOM properties: a relative `src` attribute resolves to the absolute URL that `currentSrc` reports). It also listens for `load` / `error` and uses a `MutationObserver` on `src` / `srcset`, as `avatar.watchImage` does.
  - **On load:** it sets `natural` and `status: 'loaded'`, then `crop = cropAt(natural, aspect, zoom, centre)` at the **current** zoom, and calls `onCropChange(crop, 'image-load')` once per src (`cropFor === src` guard, so a StrictMode re-bind does not repeat it). The load requests no zoom. For a cached image this fires inside the mount commit (R196).
  - **On error:** `status: 'error'`, `crop: null`, `onCropChange(null, 'image-error')`.
- **selection** (attrs only here; its handlers come in Task 4):
  - `role=slider`, `aria-roledescription='2d slider'`, `aria-label='Position image'` (a consumer value wins through `mergeProps`), `aria-valuemin=0`, `aria-valuenow` / `aria-valuemax` / `aria-valuetext` from `selectionValues(crop, natural, zoom)`, defined for `crop === null` too (a consumer `aria-valuetext` wins), `aria-description` = the DS instructions, `data-panning`.
  - Inline `left/top/width/height` = `paint().selection` once `ready`.
- **`requestZoom(next, anchoredCrop, reason, event)`** (one function; Task 5 adds the controlled transaction):
  - If `next === zoom` and the crop is unchanged, it does nothing.
  - It calls `change('zoom', next, { reason, event })`. In uncontrolled mode an accepted change writes `zoom` and, when `anchoredCrop` is non-null, `crop = anchoredCrop` with `onCropChange(anchoredCrop, reason)`. `cancel()` writes nothing. In controlled mode the store is not written.
  - Every `zoomAbout`, `cropAt` and `pinchStep` call is guarded on `crop` / `natural` being non-null.
- **React:** `ImageCropperRoot`, `ImageCropperFrame`, `ImageCropperViewport`, `ImageCropperImage`, `ImageCropperSelection`, `ImageCropperGrid` and `useImageCropperState` (the api is the selector's second argument, as `useCalendarState`). Export them from `react/primitives.ts`.
- **Root exports:** add `imageCropper`, `ImageCropperOptions`, `ImageCropperState`, `ImageCropperZoomReason` and `ImageCropperCropReason` to `src/index.ts`. In `src/index.test.ts` add `it('exports imageCropper from the root')` asserting `root.imageCropper` against its module, the `ImageCropper*` parts in the existing react-parts block, and a type-only import of the four types.

- [ ] **Step 1. Write the failing tests** (`ImageCropper.test.tsx`, kernel parts, unstyled, with the DS `getBoundingClientRect` mock and `completeImage`):
  - port the frame-mode api cases of UI SDK `test/image-cropper.test.ts` that apply to this part (load, crop change, once-per-src), updated to Zag numbers;
  - options: the root element has no `aspectratio`, `minzoom` or `maxzoom` attribute, and no React unknown-prop warning;
  - `sync` purity: render a loaded cropper under `<StrictMode>` with a spy `onCropChange` and `onZoomChange`; re-render with unchanged props 3 times → no call;
  - before load: root `aria-busy="true"`, `data-state=loading`, selection `tabindex=-1` + `aria-disabled` + `visibility: hidden`, `aria-valuenow="0"`, `aria-valuemax="0"`, `aria-valuetext="Image position X 0, Y 0 pixels. Zoom 100%."`, image `data-state=loading`, root description `'Image cropper preview loading'`; with no `Date`/`window` reads in attrs (an SSR render through `renderToString` throws nothing and matches the first client render);
  - static styles: the viewport has inline `overflow: hidden`, `touch-action: none`, `user-select: none`; the image `pointer-events: none`; the selection `touch-action: none`;
  - a cached image with a **relative** `src='/landscape.png'` (`complete` + natural size + `currentSrc` = the resolved absolute URL before mount) is ready without a `load` event, and `onCropChange(crop, 'image-load')` fired once by the end of the mount commit (R196); one with a different `currentSrc` waits;
  - load: `onCropChange` once with the centred `fullCrop` and reason `image-load`; StrictMode double mount → still once; `onZoomChange` not called (the first src requests nothing, also for a controlled `zoom={1.5}` with no `defaultZoom`);
  - the transform equals `matrix(z,0,0,z,ox,oy)` with Task 2's `paint` for Avatar-like (400×200 in a 100² frame) at zoom 1 (and at a `defaultZoom` of 2);
  - resize: change the mocked frame size and fire the `ResizeObserver` callback → crop, zoom unchanged, no callbacks, transform recomputed (OB-IC7);
  - source change from zoom 2 (a controlled `zoom={2}` whose owner accepts; the uncontrolled path, reached with `+` keys, is tested in Task 4): at the change, `onCropChange(null, 'image-load')` and `onZoomChange(1, { reason: 'image-load' })` both fire **before** any load event; then on load the centred crop at zoom 1 (OB-IC11); a change followed by an error → `onZoomChange(1, image-load)` was already called, then `onCropChange(null, 'image-error')`, `data-state=error`; after the error the selection values are the null fallback and the root description is the loading text (OB-IC16);
  - validation: `aspectRatio: 0`, `minZoom: 0.5`, `maxZoom < minZoom`, `zoom: NaN` throw `RangeError`.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Run the K-gates. Commit:** `refactor(behaviors): add the image cropper primitive state and parts`.

### Task 4: Kernel `imageCropper` primitive, part 2: pointer pan and pinch, wheel and keys (R187, R197)

**Context:** read the plan's Global Constraints, Review Focus 3 and 4, spec §2 (Pan, Wheel, Pinch, Keys, the header corrections), §3.1 Gesture / Keys / Wheel, OB-IC3–OB-IC6, OB-IC9, OB-IC14, OB-IC15, R187 and R197. The measurements doc ("Oracle baseline", decisive rows).
- UI SDK `components/image-cropper/image-cropper-api.ts`: the pointer map `:390-500`, wheel `:503-530`, keydown `:533`, `begin()` rebase `:650`. UI SDK listens on the element and cancels on Escape (`:474-497`); the lab follows the document and has no Escape (spec §5).
- Zag: `image-cropper.connect.mjs:196-209` (the viewport pan press), `:268-322` (selection press and keys), `image-cropper.machine.mjs:460-536` (`updateZoom`), `:540-578` (pinch), `:704-786` (effects).
- DS `ImageCropperSelection.tsx:31-42` (the focus-on-press rule).
- Kernel `behaviors/viewport.ts:261-317` (pointer map), `behaviors/drag.test.ts:11-21` (pointer event helpers), `react/createParts.tsx:320-335` (consumer first; a `defaultPrevented` event skips built-ins).
- Consumes Tasks 2 and 3.

**Files:** modify `imageCropperPrimitive.ts` and `ImageCropper.test.tsx` in `packages/behaviors/src/primitives/imageCropper/`.

**Interfaces (produces):** the viewport `on.pointerdown` slot handler, the viewport `bind` wheel, the selection `on.pointerdown` and `on.keydown`. No new exports.

- **Press routing (R197):**
  - The pan starts from a **React** `pointerdown` slot handler on the viewport (`on: { pointerdown }`), as Zag's `getViewportProps().onPointerDown` is a React prop in DS. The kernel runs the consumer's `onPointerDown` first and skips the built-in once the event is `defaultPrevented`.
  - The selection's built-in `pointerdown` only focuses: if ready, `button === 0` and `isPrimary !== false`, it calls `focus({ preventScroll: true })`. It does not call `preventDefault` and does not stop propagation.
  - The viewport's pan handler calls `preventDefault()` after it starts the pan when the target is inside the selection (always, as in Zag fixed mode), which is the `preventDefault` Zag's selection makes.
  - So a plain press focuses and pans; a consumer `onPointerDown` that calls `preventDefault` on the Selection skips the focus and, because the event bubbles already prevented, the pan; one on the Viewport skips the pan.
- **Wheel** (a native `wheel` in the viewport `bind`, `{ passive: false }`, because React wheel listeners are passive; removed on unbind): always `preventDefault`. It does nothing if not ready or `deltaY === 0` (OB-IC3). Otherwise `next = stepZoom(zoom, deltaY < 0 ? 1 : -1)`, the anchor is `viewportToSource(pointer − live viewport rect)`, and it calls `requestZoom(next, zoomAbout(...), 'wheel', event)`. It works during a pan (OB-IC15) and rebases the pan.
- **Pointer map** (R187):
  - `pointerdown` is ignored if not ready, if a mouse uses `button !== 0`, or if a touch has `isPrimary === false` while no pinch can start (a second touch while one pointer is down starts the pinch).
  - On the first pointer, it records `start = { point, crop }`, sets `panning`, and adds document `pointermove`, `pointerup` and `pointercancel` (no capture).
  - Each move: `crop = panBy(start.crop, natural, point − start.point, s, zoom)`, then `onCropChange(crop, 'drag', event)`. There is no rAF coalescing.
  - A zoom (wheel, key) or a nudge during a pan rebases `start` to the current crop and the last pointer point (UI SDK `begin()`), so the next move continues from the new crop with no jump.
  - A second pointer pressed on the viewport clears `panning`, sets `pinching`, and records the distance and the midpoint. Only pointers pressed on the viewport count (OB-IC15 names this limit; no document `pointerdown` listener).
  - Each pinch move, with the live rect (OB-IC5): `next = pinchZoom(zoom, distance, lastDistance, min, max)`, the anchor is the current midpoint, `panDelta` = the midpoint delta, and `nextCrop = pinchStep(crop, natural, aspect, zoom, next, anchor, panDelta, s)`.
    - If `next === zoom`, it pans only: write `nextCrop`, `onCropChange(nextCrop, 'pinch')`.
    - Otherwise `requestZoom(next, nextCrop, 'pinch', event)`.
    - Then, whether or not the move passed the 1 px threshold, it stores the current distance and midpoint as the last ones (Zag `machine.mjs:562-578`), so a slow pinch never accumulates sub-threshold moves into a zoom.
  - When one pointer is lifted from a pinch, the pinch ends, and the remaining pointer is ignored until a new press (what Zag's unreachable branch would do).
  - `pointerup` / `pointercancel` of the last pointer ends everything (OB-IC6, no revert).
  - A disconnect removes the document listeners and clears `panning` / `pinching`.
- **Keys** (selection `keydown`): it returns if `defaultPrevented` or not ready.
  - `+`/`=`/`-`/`_` with no Ctrl, Meta or Alt (OB-IC4): `stepZoom`, anchored at the crop centre, reason `zoom-key`, then `preventDefault`. Works during a pan (OB-IC15).
  - Arrows: `nudge(event, rtl)` with `rtl = getComputedStyle(el).direction === 'rtl'` (OB-IC14). `null` → return. Otherwise `panBy` with the nudge delta, reason `step-key`, then `preventDefault`. Works during a pan and rebases it.

- [ ] **Step 1. Write the failing tests** (in `ImageCropper.test.tsx`; pointer events built as `drag.test.ts:11-21` does):
  - port the frame-mode wheel, keys and pinch cases of UI SDK `test/image-cropper.test.ts`, updated to Zag numbers;
  - wheel `deltaY: −100` at (25, 25) → zoom 1.1, `onZoomChange(1.1, { reason: 'wheel' })`, the anchor source point unchanged; `deltaY: 0, deltaX: 40` → `defaultPrevented`, no change (OB-IC3); before ready → `defaultPrevented`, no change; the wheel listener is non-passive (a spy on `addEventListener` sees `{ passive: false }`);
  - keys: `+` `=` `-` `_` (±0.1 about the centre), `Control+=` / `Meta+-` / `Alt+=` not prevented and no change (OB-IC4); ArrowRight / Shift / Ctrl / Meta → `crop.x` moves by `−1·s/z`, `−10·s/z`, `−50·s/z`, `−50·s/z`; Alt+ArrowRight not prevented; with `dir="rtl"` on an ancestor ArrowRight moves `crop.x` by `+1·s/z` (OB-IC14); a consumer `onKeyDown` that calls `preventDefault` vetoes (OB-IC9);
  - pan: mouse `pointerdown` button 0 + document `pointermove` +40 → `crop.x` moves by `−40·s/z`, clamped at the edge; button 2 → nothing; a non-primary touch → nothing; `pointercancel` ends `panning` and a later bare `pointermove` moves nothing (OB-IC6); the root and viewport have `data-panning` during the pan (OB-IC1); no `setPointerCapture` call;
  - uncontrolled source change after `+` ×10 (zoom 2) → `onZoomChange(1, { reason: 'image-load' })` at the change, before load (OB-IC11);
  - during a pan (OB-IC15): a wheel zooms, then a move continues from the zoomed crop with no jump (the rebase); `+` zooms and ArrowRight nudges likewise;
  - pinch: two touch pointers spreading 40 → 60 → zoom `clamp(1·1.5²)` = 2.25 about the midpoint; the 0.5 / 2 scale clamp; a spread under 1 px only pans by the midpoint delta; **ten 0.9 px spread steps → no zoom change** (the last distance updates every move); a zoom-out step at an edge with a pull-back pan equals `pinchStep`, not the double clamp; the first pointer's pan ends when the second goes down; after one lift, moving the remaining pointer changes nothing; after `window.scrollY` changes (mock `getBoundingClientRect` offset), the anchor uses the new rect (OB-IC5);
  - selection press (R197): a plain `pointerdown` focuses with `preventScroll` (spy), the pan starts, and the event is `defaultPrevented` after dispatch; a consumer selection `onPointerDown={handlePreventPointerDown}` that calls `preventDefault` → no focus and no pan; a consumer viewport `onPointerDown` that prevents → no pan;
  - disconnect mid-pan (unmount) removes the document listeners (a spy on `removeEventListener`).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Run the K-gates. Commit:** `refactor(behaviors): add image cropper pan, pinch, wheel and keys`.

### Task 5: Kernel `imageCropper` primitive, part 3: the controlled transaction, aspect change, conventions, notices and story (R185, R188, R194, R195)

**Context:** read the plan's Global Constraints, Review Focus 2 and 5, spec §2 "Controlled zoom", §3.1 "Controlled zoom with an anchor" and "Source change", R185 and R195. DS `useCropperMachine.ts` (the transaction this replaces). Kernel `kernel/definePrimitive.ts:60-92` (`onOptions` runs after `setOptions` stores the options), `react/usePrimitive.ts:33-50` (`setOptions` in a layout effect on every root render), precedents `primitives/select/selectPrimitive.ts:1104` and `primitives/scrollArea/scrollAreaPrimitive.ts:448` (`ctx.onConnect(() => ctx.onOptions(...))`). `lab/API_CONVENTIONS.md` §4. The measurements doc (the Controlled baseline rows). Consumes Tasks 3 and 4.

**Files:**
- Modify `imageCropperPrimitive.ts`, `ImageCropper.tsx` and `ImageCropper.test.tsx` in `packages/behaviors/src/primitives/imageCropper/`, `THIRD_PARTY_NOTICES.md`, and `packages/design-system/src/lab/API_CONVENTIONS.md` §4.
- Create `packages/design-system/src/lab/primitives/ImageCropper.stories.tsx`.

**Interfaces (produces):** no new exports. The kernel React `ImageCropperRoot` gains an internal request counter (not a public prop).

- **Pending.** In controlled mode `requestZoom` stores `pending = { zoom: next, crop: anchoredCrop, reason, event }` before it calls `change('zoom', ...)`. While `pending` exists, the next request computes from `pending.zoom` / `pending.crop` instead of the store, so back-to-back events before one commit compound as in DS (spec §2).
- **A commit after every request.** The kernel React `ImageCropperRoot` keeps a request counter in React state and wraps `onZoomChange`: each controlled request bumps the counter in the same event, right before the owner's callback. Both updates land in the same lane and commit, so the root re-renders and `setOptions` runs after every request, accepted or rejected. A store write would not do: `useSyncExternalStore` renders it in the sync lane, one commit ahead of the owner's continuous-lane update from a native wheel or document pointer listener. The counter reaches the primitive as an internal option (listed in `options`, kept off the DOM), so a root re-render is guaranteed.
- **Settling, in an `onOptions` listener** (registered with `ctx.onConnect(() => ctx.onOptions(listener))`; it remembers the previous committed `zoom` (clamped) and `aspectRatio`, seeded at connect). Never in `sync`.
  - Controlled zoom, with `pending`:
    - next zoom `=== pending.zoom` → if `pending.crop` is non-null, `store.set({ crop: pending.crop })` and `onCropChange(pending.crop, pending.reason, pending.event)`;
    - next zoom unchanged → a rejection: nothing moves, no callback;
    - any other value → `crop = zoomAbout(crop, …, next, crop centre)` (guarded on `crop`), `onCropChange(crop, 'zoom-input')`;
    - then clear `pending`.
  - Controlled zoom changed, no `pending` (a slider) → re-scale about the crop centre, `onCropChange(crop, 'zoom-input')` (no callback while `crop` is null).
  - `aspectRatio` changed → `crop = cropAt(natural, aspect, zoom, current centre)` (guarded), `store.set`, `onCropChange(crop, 'aspect-ratio-change')` once, no zoom reset (OB-IC7).
  - The store write re-renders before paint (the listener runs in the root's layout effect).
  - `pending` is also cleared by a pan move, a pinch pan-only step, a nudge, and on disconnect. There is no timer.
  - A source-change request (Task 3) has `pending.crop = null`: an accepted value only moves the zoom; the crop stays `null` until load.
- **`onCropChange(…, 'image-load')` counts** (pinned): a source change sends exactly one `(null, 'image-load')` and, on load, exactly one `(crop, 'image-load')`, whether the controlled owner accepts or rejects the reset zoom. The load crop is at the zoom in force at load (the reset value if accepted, the old controlled value if rejected).

- [ ] **Step 1. Write the failing tests:**
  - controlled zoom (R185): `zoom={1}` + an accepting `onZoomChange` → a wheel at (25, 25) moves to 1.1 **with the anchor kept** (the transform equals the uncontrolled result); a rejecting one → zoom and crop unchanged, `onZoomChange` called once with 1.1;
  - **two wheel events before React commits** (both dispatched with no `act` between them, then one `act` flush) with an accepting owner → zoom 1.2 and the anchor kept (equal to two uncontrolled wheels);
  - a rejected wheel, then the owner later sets `zoom` 1.1 from a slider-like button → re-centred about the crop centre with crop reason `zoom-input` (the rejection was settled at its commit);
  - an owner that applies the accepted zoom inside `startTransition` → re-centred with `zoom-input`, as DS does (spec §2), and no stale anchor;
  - StrictMode: a controlled zoom change from the owner fires `onCropChange` exactly once; an `aspectRatio` 1 → 2 change fires `onCropChange(…, 'aspect-ratio-change')` exactly once and keeps the zoom;
  - `details.cancel()` uncontrolled → nothing moves;
  - a pan after a rejected request clears `pending`: a later owner value equal to the rejected one re-centres;
  - source change, controlled: accept → one `(null, 'image-load')`, `onZoomChange(1, image-load)` before load, then one `(crop at 1, 'image-load')`; reject → one `(null, 'image-load')`, then one `(crop at the old zoom, 'image-load')`;
  - unmount with `pending` set → no callback afterwards.
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Notices:** add "`src/primitives/imageCropper/imageCropperPrimitive.ts` (frame mode, controller dropped) and the ported cases of `ImageCropper.test.tsx`, from `packages/core/src/components/image-cropper/{image-cropper-api,image-cropper,image-cropper-parts}.ts` and `packages/core/test/image-cropper.test.ts`". Check the file header of `imageCropperPrimitive.ts` and `ImageCropper.test.tsx`.
- [ ] **Step 4. `API_CONVENTIONS.md` §4:** append `zoom-input` and `aspect-ratio-change` to the vocabulary list (UI SDK spellings; one sentence: "`zoom-input` is a zoom set from outside the crop surface, such as a slider driving a controlled `zoom`").
- [ ] **Step 5. Primitive story** `lab/primitives/ImageCropper.stories.tsx`: one story, unstyled parts with minimal Tailwind for visibility, the `LANDSCAPE` fixture from `components/ImageCropper/stories/fixtures.ts`, a named `handleCropChange` that writes the crop into an `<output>`. With the kernel-owned static styles (R198) a touch pan works there too.
- [ ] **Step 6. Run the K-gates (with the primitive-story checks). Commit:** `refactor(behaviors): add the image cropper controlled zoom transaction`.

### Task 6: Lab ImageCropper (`image-cropper-api`)

**Context:** read the plan's Global Constraints and Review Focus 2, 5, 6 and 7, spec §2, §3.2, §4, the oracle-bug table, R184, R185, R189, R192, R196, R197, R198 and R199. The measurements doc `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md` ("Oracle baseline": each OB-IC verdict; a not-reproduced id is dropped here). DS `components/ImageCropper/*` (all files; the look, the testid / analytics routing, `useImageCropperPartId`), `ImageCropper.test.tsx` (8 cases), `ImageCropper.e2e.ts` (13 scenarios). Lab precedents: `lab/Avatar/Avatar.tsx` (kernel parts + DS classes + `TestIdProvider`), `lab/Calendar/` (kernel root + parts + typed cast at the boundary), `lab/Field/Field.tsx:70-95` (part ids registered with the root through a lab-private context), `lab/Drawer/internal/parts.ts:33` (`seedIds`), `lab/Select` (`ids={{ trigger: () => id }}`), `lab/testing/{lookParity,typeEquals}.ts(x)`, `lab/MIGRATION.md` (section shape), `lab/API_CONVENTIONS.md` §1, §11, §12, §15. The consumer files (read only). Consumes Tasks 1–5.

**Files:**
- Create in `packages/design-system/src/lab/ImageCropper/`: `ImageCropper.tsx`, `ImageCropperViewport.tsx`, `ImageCropperImage.tsx`, `ImageCropperSelection.tsx`, `index.ts`, `API.md`, `ImageCropper.test.tsx`.
- Modify `lab/MIGRATION.md` (insert `## image-cropper-api (ImageCropper)`, and bullets in "At the swap") and `lab/API_CONVENTIONS.md` §15 (a ledger row).

**Interfaces (produces):**
```ts
export interface ImageCropperProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>, TestableProps {
  aspectRatio?: number;
  zoom?: number; defaultZoom?: number; minZoom?: number; maxZoom?: number;
  onZoomChange?: (zoom: number, details: ImageCropperZoomChangeDetails) => void;
  onCropChange?: (crop: ImageCropperCrop | null, details: ImageCropperCropChangeDetails) => void;
  ref?: Ref<HTMLDivElement>;
}
export type ImageCropperCrop = ImageCrop;                                    // kernel
export type ImageCropperZoomChangeReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load';
export type ImageCropperZoomChangeDetails = ChangeDetails<ImageCropperZoomChangeReason>;
export type ImageCropperCropChangeReason = 'image-load' | 'image-error' | 'drag' | 'pinch' | 'wheel' | 'step-key' | 'zoom-key' | 'zoom-input' | 'aspect-ratio-change';
export type ImageCropperCropChangeDetails = { reason: ImageCropperCropChangeReason; event?: Event };
export interface ImageCropperViewportProps extends HTMLAttributes<HTMLDivElement>, TestableProps { ref?: Ref<HTMLDivElement> } // className + style → frame
export interface ImageCropperImageProps extends ImgHTMLAttributes<HTMLImageElement>, TestableProps { ref?: Ref<HTMLImageElement> }
export interface ImageCropperSelectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps { ref?: Ref<HTMLDivElement> }
export { ImageCropperGrid, type ImageCropperGridProps } from '../../components/ImageCropper/ImageCropperGrid';
export { cropImage, type CropImageOptions } from '@wallarm-org/behaviors';
```
- **Root:**
  - It validates as the kernel does and renders kernel `ImageCropperRoot` with the slot override `image-cropper`, the DS classes `flex min-w-0 flex-col items-center gap-24` + `className`, `data-testid`, the rest props and `ref`. The root `id` is used verbatim.
  - **Part ids (R199).** It keeps `partIds` state (`{ viewport?, selection? }`) and a setter in a lab-private context (not exported, so conventions §12 holds; lab Field precedent). It passes kernel `ids={{ viewport: () => partIds.viewport ?? seeded.viewport, selection: () => partIds.selection ?? seeded.selection }}`, where `seeded` is `${id}-viewport` / `${id}-selection` when the root has an `id` (conventions §11, as Dialog / Drawer `seedIds`), else the kernel's `useId()` ids (omit the key). So `aria-controls` and the element ids always agree.
  - It wraps the children in `TestIdProvider value={testId}`.
  - It passes `onZoomChange` / `onCropChange` through, with one typed cast each.
- **Viewport:**
  - The kernel `ImageCropperFrame` (slot `image-cropper-frame`) takes `data-testid={useTestId('frame')}`, DS classes `relative w-[240px] max-w-full overflow-hidden rounded-12 bg-bg-surface-2` + `className`, and `style`.
  - Inside it, the kernel `ImageCropperViewport` (slot `image-cropper-viewport`) takes the rest props **minus `id`**, `ref`, `data-testid={useTestId('viewport', own)}`, and the DS classes `absolute! top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab data-panning:cursor-grabbing` (no stand-in classes: the kernel emits `overflow:hidden; touch-action:none; user-select:none`, R198).
  - It registers its `id` with the root from a layout effect (and unregisters on unmount). The kernel throws in DEV when a non-root part that emits an `id` gets a consumer `id`, so it never passes one.
- **Image:** the kernel part (slot `image-cropper-image`) takes `alt=''` by default, `{...props}` (including `src` and `id`: the image slot emits no id), `ref` and `data-testid={useTestId('image', own)}`. Classes: DS `block size-full select-none data-[state=loading]:invisible data-[state=error]:invisible` + `className`. The consumer's `onLoad` / `onError` are chained by `mergeProps`.
- **Selection:** the kernel part (slot `image-cropper-selection`) takes the rest props minus `id`, `ref` and `data-testid={useTestId('selection', own)}`, and registers its `id` like the Viewport. Classes: DS `outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-focus-primary` + `className`.
- **`API.md`:**
  - Props and types.
  - The consumer recipe (spec §4 row 1, AvatarCropDialog before → after, with `cropImage(source, crop, { width: 512, height: 512, type: 'image/webp', quality: 0.9 })`).
  - "Differs from DS": each OB-IC id (OB-IC1…OB-IC16), with "fixed" or "copied" and its Task 0 reproduction verdict; ids recorded as not reproduced are dropped.
  - The rulings R184–R199. R196 is quoted in full (`onCropChange` is a load notification and fires in the mount commit for a cached image).
- **`MIGRATION.md`:**
  - The spec §4 table as rows `image-cropper-api` #1–#8 (columns id / Before → after / Codemod / Consumer uses), the "Not breaking" line, and the full consumer before → after snippet.
  - "At the swap" bullets from spec §4.
- **`API_CONVENTIONS.md` §15 row:** `image-cropper-api` | ImageCropper | `ImageCropperContext` / `ImageCropperApi` removed → `zoom` triad + `onCropChange` + `cropImage`; `outputSize` → `aspectRatio`; `ImageCropperExportOptions` → `CropImageOptions`; Zag markup gone (root `dir="ltr"` included) | `aspectRatio` from a literal or same-file const; rename the type; report the rest.

- [ ] **Step 1. Write the failing tests** (`lab/ImageCropper/ImageCropper.test.tsx`, DS mocks copied):
  - **DS unit cases ported** (by test id; replacements named in comments):
    1. cascades test ids and starts unavailable until measured. `crop` stays `null` until load, then non-null. `aria-busy` is cleared once measured.
    2. a source change and a failure send `null` (`image-load`, then `image-error`), and the transform resets. This replaces the `--crop-x` assertion with the image `transform`.
    3. composes `onLoad` / `onError` with the internal state.
    4. forwards attributes and refs to the selection and viewport (DS `:95-125`): `data-analytics-id`, `aria-*`, `id='custom-viewport'` / `id='custom-selection'` / `id='custom-image'`, `ref`, `onKeyDown` / `onPointerDown`, rendered with no DEV throw. Also asserts the root `aria-controls === 'custom-viewport custom-selection'` (R199).
    5. controlled zoom reports `(zoom, details)` and follows the prop.
    6. omits derived test ids without a root test id.
    7. a rejected controlled zoom keeps zoom and position for a prop request, keyboard and wheel. DS drives the "prop request" leg through `api.setZoom(2)`, which the lab removes (spec §4 row 1): here a lab Slider drives the request (the owner's `onZoomChange` rejects every value, so the Slider's `onValueChange` → `setZoom` never lands), plus `+` and the wheel. This replaces the CSS-variable assertions with the image `transform` and `aria-valuetext`.
    8. a pressed selection is focused, and arrow keys change `aria-valuetext`.
  - **Ids:** a root `id='crop'` → viewport `crop-viewport`, selection `crop-selection`, root `aria-controls='crop-viewport crop-selection'`; a part `id` wins over the seeded one; no root `id` → kernel ids, still matching `aria-controls`.
  - **DS e2e scenarios ported as jsdom tests** (with the crop as the export region; the pixels are probe P3–P5):
    - centred landscape crop = `fullCrop`;
    - a drag of +40 moves the crop by `−40·s/z`;
    - at max zoom, a drag past the edge is clamped inside the image;
    - a portrait switch resets to zoom 1, keeps the image box ratio, and the crop is portrait-centred;
    - `cropImage(img, crop, { width: 512, height: 256 })` draws at that size (mocked canvas);
    - an unreadable file → `null` and `data-state=error`, then a good file recovers;
    - a 240 px frame keeps the aspect;
    - click focus + Shift+Arrow ×4 → `crop.x` moves by `−40·s/z`;
    - `aria-valuetext` changes after a nudge;
    - controlled keyboard sync (1.5 → `+` → 1.6);
    - controlled reject (Home on a lab Slider is not part of the twin: drive `+` and the wheel) → transform unchanged.
  - **Named fixes** (each only if Task 0 reproduced it; otherwise the test asserts DS parity): OB-IC1 (`data-panning` on the viewport during a pan), OB-IC2 (no `data-disabled` on the viewport or selection), OB-IC7 (a resize keeps the crop), OB-IC10 (no `aria-live`), OB-IC11 (a source change → `onZoomChange(1, image-load)` from 2, before load), OB-IC14 (no root `dir`), OB-IC16 (loading description during a swap).
  - **R185:** an accepted controlled wheel keeps the anchor (the transform equals the uncontrolled run).
  - **R196:** a cached image fires `onCropChange(crop, 'image-load')` within the mount commit, once (the test names R196 in a comment).
  - **Type tests:**
    - `Equals<Parameters<NonNullable<ImageCropperProps['onZoomChange']>>, [number, ImageCropperZoomChangeDetails]>`;
    - `Equals<Parameters<NonNullable<ImageCropperProps['onCropChange']>>, [ImageCropperCrop | null, ImageCropperCropChangeDetails]>` with a comment naming R196;
    - each reason union equals its listed members;
    - `// @ts-expect-error` on `outputSize`;
    - `Equals<Extract<keyof typeof import('./index'), 'ImageCropperContext'>, never>`;
    - `Equals` against DS for `minZoom`, `maxZoom`, `zoom`, `defaultZoom` and the part HTML props.
  - **Exports test:** the runtime `Object.keys` list plus a compile-time `import type`.
  - **`lookParity`** (Avatar-like and Landscape-like fixtures, loaded and measured, DS vs lab) = `''`, with no `labOnlyClasses`, `ignoreAttrs` `{ 'image-cropper': ['dir'], 'image-cropper-viewport': ['data-disabled'], 'image-cropper-selection': ['data-disabled'] }` (OB-IC14, OB-IC2), and `extraAttrs: ['data-panning']`.
  - **`patternProblems(cropperRoot, 'slider')`** pinned with `toEqual([...])`, each entry commented as copied oracle structure (Global Constraints, Tests).
- [ ] **Step 2. Run them and see them fail. Implement. Run them and see them pass.**
- [ ] **Step 3. Write `API.md`, the `MIGRATION.md` section with its "At the swap" bullets, and the `API_CONVENTIONS.md` §15 row.**
- [ ] **Step 4. Run the K-gates (the kernel build only, if the kernel was touched) and the L-gates. Commit:** `refactor(design-system): add the lab ImageCropper on the kernel cropper`.

### Task 7: Lab ImageCropper stories (R193)

**Context:** read the plan's Global Constraints ("Stories"), spec §3.2 Stories, R193. DS `ImageCropper.stories.tsx` (all five stories, their args, the docs text, and the `Example` wrapper `:58-186`, whose markup is inlined per story, not copied as a component), `stories/fixtures.ts`. Lab precedents: `lab/Calendar/Calendar.stories.tsx` (lab half above the DS half via `import * as DsStories`), `lab/Slider`, `lab/FileUpload` (`useFilePreviewUrl`). Consumes Task 6.

**Files:**
- Create `packages/design-system/src/lab/ImageCropper/ImageCropper.stories.tsx`.

**Interfaces:** none produced.

**The `Example` markup, inlined in every story** (DS `ImageCropper.stories.tsx:58-186`; every story renders through it):
- Wrapper `<div className='flex w-[304px] max-w-[calc(100vw-32px)] flex-col gap-24'>`.
- `<ImageCropper {...args} aspectRatio={…} zoom={zoom} onZoomChange={handleZoomChange} onCropChange={handleCropChange} data-testid='cropper' className='flex flex-col items-center gap-24'>`. Every lab story holds `zoom` in state (the Slider needs it), so the cropper is always controlled.
- `<ImageCropperViewport className=…>`: `'w-[100px] rounded-[32px]'` for Avatar and Geometry, `'w-[280px] rounded-12'` for Landscape, With File Upload and Controlled.
- `<ImageCropperImage src=… alt='Image to crop' onLoad={handleImageLoad} onError={handleImageError} />`: `handleImageLoad` clears the error, `handleImageError` sets `'This image could not be opened. Choose another file.'` (verbatim).
- `<ImageCropperSelection aria-label='Crop image'><ImageCropperGrid /></ImageCropperSelection>`.
- A lab Slider `data-testid='cropper-zoom'`, `className='w-full'`, `value={[zoom]}`, `min={args.minZoom ?? 1}`, `max={args.maxZoom ?? 4}`, `step={0.1}`, `disabled={crop === null}`, `onValueChange={handleSliderChange}`, with a thumb `aria-label='Zoom image'`.
- `<div className='flex items-center gap-8'>` with Button `data-testid='cropper-save'` `disabled={crop === null}` `onClick={handleSave}` "Save image", and Button `variant='secondary' color='neutral'` `onClick={handleReset}` "Reset".
  - `handleSave` calls `cropImage(source, crop, { width: W, height: H })` in a `try`. A blob → `setResult(new File([blob], 'cropped-image.png', { type: blob.type }))` and clear the error; `null` or a throw → `'The image could not be exported. Try a local image file.'` (verbatim).
  - `handleReset` replaces `api.reset()` (spec §4 row 3): it bumps a `cropperKey` counter used as the ImageCropper `key` (a remount re-centres) and sets `zoom` back to the story's initial value.
- After the cropper, in order: the upload block (With File Upload only), the replace button (Geometry only), `{error && <p role='alert' className='text-sm text-text-danger'>{error}</p>}`, and `{resultUrl && …}` with `<img data-testid='cropper-result' src={resultUrl} alt='Saved crop' className='max-h-[200px] max-w-full object-contain' />` and `<a href={resultUrl} download='cropped-image.png' className='text-sm text-text-link-default'>Download {W} × {H}</a>` inside `<div className='flex flex-col items-center gap-8'>`. `resultUrl = useFilePreviewUrl(result)` (lab FileUpload).

**Per story:**

| Story | Source | Viewport class | `aspectRatio` | Export W × H | Initial zoom | Extra |
| --- | --- | --- | --- | --- | --- | --- |
| Avatar | `PORTRAIT` | `w-[100px] rounded-[32px]` | 1 | 256 × 256 | 1 | |
| Landscape | `LANDSCAPE` | `w-[280px] rounded-12` | 320 / 180 | 320 × 180 | 1 | |
| With File Upload | `useFilePreviewUrl(files[0]) ?? PORTRAIT`; Save passes the `File` when there is one (R189), else the URL | `w-[280px] rounded-12` | 1 | 256 × 256 | 1 | lab FileUpload `data-testid='cropper-upload'`, `accept='image/png,image/jpeg,image/webp'`, `maxFileSize={10 * 1024 * 1024}`, trigger "Select file" (`variant='secondary' color='neutral'`) and `FileUploadError`; `handleFilesChange` sets the files and clears the result |
| Controlled | `PORTRAIT` | `w-[280px] rounded-12` | 1 | 256 × 256 | 1.5 | a `locked` toggle Button `data-testid='cropper-lock-zoom'` (`variant='secondary' color='neutral'`, "Lock zoom" / "Unlock zoom") below the Example, in `<div className='flex flex-col items-center gap-16'>`; `handleZoomChange` ignores changes while locked |
| Geometry | `WIDE_BANDS`, or `TALL_BANDS` after the switch | `w-[100px] rounded-[32px]` | 1 | 64 × 64 | 1 | Button `data-testid='cropper-replace'` "Switch source orientation" with `handleSwitchSource` |

- Every handler is named before `return`; there is no wrapper component, and the docs text says `onCropChange` + `cropImage` instead of `ImageCropperContext`. `args`: `minZoom: 1`, `maxZoom: 4` (DS meta). The DS test ids are copied exactly: `cropper`, `cropper-zoom`, `cropper-save`, `cropper-upload`, `cropper-replace`, `cropper-result`, `cropper-lock-zoom` (`ImageCropper.stories.tsx:91-227`).

- [ ] **Step 1. Write the stories** as specified above.
- [ ] **Step 2. Smoke-check in Storybook :6007** (`$SP/step12/probes/stories.mjs`): each lab story renders with the DS layout (frame box equal to the DS story's), Save becomes enabled, a click produces `cropper-result` and the Download link, Reset re-centres, a broken file in With File Upload shows the `role=alert` text "could not be opened", and the console has no errors. If a story is missing, report an indexer break to the controller.
- [ ] **Step 3. Run the L-gates. Commit:** `refactor(design-system): add lab ImageCropper stories`.

### Task 8: Final parity probes, measurements and lab README

**Context:** read the plan's Global Constraints and Review Focus, spec §3.3, R191, the measurements doc from Task 0, `lab/ImageCropper/API.md`, and `packages/design-system/src/lab/README.md` (the Widgets table at `:55`, "Differs from Ark" at `:113`, the step sections at `:572` and `:600`). `$SP` as above.

**Files:**
- Modify `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md`, `packages/design-system/src/lab/README.md`, and `lab/ImageCropper/API.md` if a verdict changes.
- No new source files. Scripts go in `$SP/step12/probes/final.mjs` (and helpers), shots in `$SP/step12/shots/`.

- [ ] **Step 1. Run the parity probes**, DS story vs lab story, the same args, viewport 1280×720 unless a row says otherwise. Use the expected values from Task 0's baseline.
  - **P1 Pixels:** element screenshots of the frame for Avatar, Landscape and Geometry, loaded and idle, with animations off. The changed-pixel count must be 0. The whole story box (wrapper, Slider, buttons) has the same bounding boxes.
  - **P2 Attributes:** the Task 0 attribute dump (including `dir`, `overflow`, `touch-action`, `user-select`, `pointer-events`) on both sides. Equal except the spec §4 row 7 items (root `dir="ltr"` among them) and `data-panning` on the viewport.
  - **P3 Drag export:** Geometry, drag +40, then Save. The pixels equal the DS e2e expectations.
  - **P4 Max zoom past the edge:** zoom to max, drag +500/+200, Save. The image is all red with no empty margins (e2e `:101-122`).
  - **P5 Source swap:** at zoom 4, replace → zoom 1, the image box ratio is 0.5, and `onZoomChange` fires (lab: reason `image-load`) at the change, before load, on both sides. Also the e2e output-size and unreadable-file recovery scenarios (`:143-191`), including the `role=alert` text, and: after zoom 2 in With File Upload, a broken file sends the Slider to 1 on both sides.
  - **P6 Keys:**
    - Shift+→ ×4, Ctrl+→ and Meta+→ (50 px), Alt+→ (not prevented, no move), `+` `=` `-` `_`: the image bbox and `aria-valuetext` equal DS after each key.
    - `Control+=`: DS zooms, the lab does not (OB-IC4).
    - RTL: DS does not swap, the lab does (OB-IC14).
    - During a mouse pan (button held), `+` and ArrowRight: DS no change, the lab zooms and nudges (OB-IC15).
  - **P7 Wheel:** −100 at (0.75, 0.25) ×3, then +100 ×5: equal bboxes. Wheel −1 and Ctrl+wheel −3: +0.1 each on both sides (OB-IC13 copied). `deltaX` only: DS zooms out and the lab does not (OB-IC3). The page does not scroll on either side. During a mouse pan, a wheel −100: DS does not zoom (and the page may scroll), the lab zooms and does not scroll (OB-IC15).
  - **P8 Controlled:**
    - The e2e sync and reject sequences: equal results.
    - An **accepted** wheel at (0.75, 0.25): the image bbox equals DS (R185 anchor).
    - Three wheel events dispatched in one `page.evaluate` (one task, before a commit): the zoom and bbox equal DS (compounding).
  - **P9 Pinch** (CDP touch, the first touch on the viewport, a 2 px move, then the second touch, then spread ×1.5 in 5 steps):
    - DS: no zoom (OB-IC15); record the jittering pan. Lab: the zoom per step follows Zag's curve, which is code-verified only (R187), and the anchor holds at the midpoint.
    - Both touches in one `touchStart`: DS no zoom; lab as above.
    - A second touch that lands outside the viewport: DS no zoom; lab pans only (the named OB-IC15 limit).
    - After lifting one finger and moving the other: lab no pan; DS records whatever its single pan does.
    - After `window.scrollBy(0, 200)`: the lab stays on-anchor (OB-IC5; DS has no reachable pinch to compare).
  - **P10 Resize:** Landscape at zoom 2 + nudged, viewport → 260 px. DS resets and the lab keeps the zoom and `aria-valuetext` (OB-IC7). The aspect is kept on both sides at 240 px.
  - **P11 Focus:** a mouse press on the selection focuses it on both sides. The `focus-visible` ring is in the same state (screenshot).
  - **P12 ARIA:** `aria-valuetext` / `valuenow` / `valuemax` after each P3 and P6 step are string-equal. The root `aria-description` is equal when ready. During a source swap in With File Upload, DS keeps the old sentence and the lab says loading (OB-IC16).
  - **P13 Error:** a broken file sets `aria-busy`, `data-state=error`, Save disabled and the image invisible on both sides, and recovery works. The selection `aria-valuenow` / `aria-valuemax` / `aria-valuetext` equal DS's fallback (`0`, `0`, `X 0, Y 0`, the zoom percent) on both sides, and the root description differs as OB-IC16 says.
  - **P14 Cancel:** CDP `touchCancel` mid-pan, then a pointer move. DS keeps `data-panning` and the lab does not (OB-IC6).
  - **P15 Timing:** image `load` → Save enabled. The lab time must be at most the DS time.
  - **P16 Buttons:** right and middle presses do not pan, and a touch with `isPrimary=false` is ignored, on both sides.
  - **P17 Analytics:** `data-analytics-id` on the Viewport and Selection lands on the gesture and slider nodes on both sides.
  - **P18 Cursor:** the computed cursor during a pan. DS shows `grab` and the lab `grabbing` (OB-IC1).
  - **P19 Export rect:** Landscape at the default 1280×720 viewport (frame `280 × 157.5`, cover viewport `315 × 157.5`; no resize). The lab rect is exact, and DS is off by its OB-IC8 shift (Task 0 numbers).
  - **P20 Console:** no lab warnings or errors beyond DS-equivalent ones.
  - **Cross-widget:** no story composes a lab ImageCropper inside a lab Dialog (the consumer's shape), so record it as a manual row: Escape closes the dialog during a pan, and the unmount leaves no `data-panning` and no document listeners. Task 4's disconnect test already pins the listener cleanup.
- [ ] **Step 2. Fix regressions.** A check that passed in its own task and fails now is a regression from a later task. Fix it in the owning code with a test, rerun its gates, then record it.
- [ ] **Step 3. Finish the measurements doc:**
  - a table per section (scenario, DS, lab, equal or named item, oracle row) and a summary line;
  - the deferred list: iOS Safari pinch as a manual device row, the OB-IC13 wheel curve as the user's call, OB-IC12 ancestor transforms, a `crop` triad, `onCropCommit`, box mode, rotation and flip.
- [ ] **Step 4. Update the lab README:**
  - **Widget row:** ImageCropper | `imageCropper` | `slider` (a 2D slider on the selection; the pinned `patternProblems` list from Task 6) | `components/ImageCropper` (Ark).
  - **"Differs" bullets** from `API.md`: OB-IC1–OB-IC16 (fixed or copied, minus any not reproduced), `aspectRatio`, `onCropChange` + `cropImage` in place of `ImageCropperContext`, R185 controlled anchoring, and R196 (`onCropChange` fires in the mount commit for a cached image, a named exception to conventions §1).
  - **An "Image cropper (step 12)" section** (after "Dates (step 11)"): the source-px model and its Zag-equivalence test, Pointer Events pinch with Zag's curve (DS's is unreachable, OB-IC15), the `onOptions` transaction (R195), kernel-owned static styles (R198), kernel `cropImage` (img / Blob / string → `Blob | null`), and the DS Grid file re-exported until the swap.
- [ ] **Step 5. Run the K-gates and the L-gates once more on the whole tree.** Also run:
  - the untouched-files diff (it prints nothing);
  - `grep -rn "data-scope\|data-part" packages/design-system/src/lab/ImageCropper packages/behaviors/src/primitives/imageCropper packages/behaviors/src/image | grep -v "test\|stories\|API.md"` (no runtime hit);
  - `grep -rn "@radix-ui\|@ark-ui\|@zag-js" packages/design-system/src/lab/ImageCropper packages/behaviors/src/primitives/imageCropper packages/behaviors/src/image | grep -v "\.test\."` (no hit).
- [ ] **Step 6. Commit:** `docs(behaviors): record step 12 parity probes and update the lab README` (`git add -f` for the measurements doc).
