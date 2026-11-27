# Task 5 report: kernel file rules and the `fileInput` primitive

Commit: `af84d597` refactor(behaviors): add file rules and a file input primitive ported from UI SDK

## Built

- `packages/behaviors/src/behaviors/files.ts`: the file rules. They are UI SDK `foundation/forms/files.ts` with Zag's results.
  - Exports: `FileRejectionReason`, `FileRejection`, `FileRules`, `parseAccept`, `acceptsFile(file, accept)` and `validateFiles(incoming, held, rules)`.
  - Dropped: folder paths, `acceptsType`/`dragStatus` and `formatFileSize`.
- `packages/behaviors/src/primitives/fileInput/fileInputPrimitive.ts` and `FileInput.tsx`: the primitive (`fileInput`) and its parts `Root`, `Input`, `Trigger` and `Dropzone`, plus `useFileInputState`.
  - **API:** `open()`, `addFiles(files, reason, event)` (runs the rules), `remove(file)`, `setFiles(files, reason)`, `clearRejected()` and `bindInput` (internal).
  - **Slots:** each one has the brief's attributes, plus the Zag ids `view.id('input'|'trigger'|'dropzone')` so the lab can hand the Field control id to the input via `ids`.
  - **Form behavior:** a form reset goes back to the first value (reason `reset`). A canceled picker writes the files back into the input.
- Exports were added in `src/index.ts`, `src/react/primitives.ts` and `src/react/index.ts`. `react/index.ts` too, so the lab is not left with `undefined`: Task 4 found that gap.
- `THIRD_PARTY_NOTICES.md` lists both ported pairs. Every new file starts with the UI SDK header.
- The Zag `VISUALLY_HIDDEN` style moved out of `selectPrimitive.ts` into `behaviors/formControl.ts` and is exported, so select and the file input share it.

## Test evidence

- `src/behaviors/files.test.ts`: 13 tests.
  - UI SDK's accept and validateFiles cases, with Zag's results.
  - The R74 cases: a case-insensitive extension, exact and wildcard MIME, MIME guessed from the extension, `x-moz-file` and an empty accept.
  - The Zag-vs-UI-SDK differences, each named: a typeless HEIC, no `*/*`, MIME parameters, a whole batch rejected as too-many-files, and validate running on every file.
  - `duplicates are file-exists` (also in single mode) and `too-many-files past maxFiles`.
- `src/primitives/fileInput/FileInput.test.tsx`: 16 tests. They cover:
  - every brief case: single mode replaces and an all-rejected pick keeps the held file; duplicates; too-many-files; the dropzone's click/Enter/Space but not from an inner button; drop with dragging; the hidden input holding the files at mount (U2) and after a rejected pick (U4); a click clearing the input and a re-pick firing; disabled and read-only being inert;
  - and also the attributes, multiple, `rejected`/`clearRejected`, a hidden-input click not reaching the dropzone, form reset, controlled mode, `cancel()`, allowDrop false and drags with no files, and invalid.
- Mutation check: I removed the inner-control guard and the post-pick write, and 3 tests failed. Then I restored both.
- **Gates:**
  - `rstest run` (behaviors): 65 files, 1172 tests pass.
  - `tsc --noEmit`: clean.
  - `check:types`: 100 .d.ts files clean.
  - `biome check src`: clean.
  - design-system `src/lab/noArk.test.ts`: 6/6.
  - No Zag/Ark imports.

## Rulings

- Ruling: the state key is `value`, not the brief's `files` — the kernel ties `value`/`defaultValue`/`onValueChange` to the state key of the same name (`createChange`, and createParts `isOption` keeps them off the DOM) — cost if wrong: a rename.
- Ruling: `maxFiles` defaults to 1 in both `validateFiles` and the primitive (Zag). Single mode is `maxFiles <= 1`. Zag's `isFilesWithinRange` is copied exactly: in single mode one file may come and it replaces the held one; above that, a batch that would hold more than `maxFiles` is rejected whole — cost if wrong: one helper.
- Ruling: `acceptsFile` follows Zag `isValidFileType`, so `*/*` matches nothing and MIME parameters are not stripped, unlike UI SDK. Tests name both cases — cost if wrong: a consumer passing `*/*` or a parameterised type gets rejections.
- Ruling: the extension→MIME guess is a 16-row table (common types plus `wasm` and `heic`), not Zag's table of about 400. It is marked with a `ponytail:` comment — cost if wrong: a typeless file with an uncommon extension, checked against a MIME accept, is rejected where Zag accepts it.
- Ruling: `validate` has Zag's shape `(file) => string[] | null` and runs on every file. Its reasons come after type/size/file-exists (Zag order; the DS `checkFile` reports everything together). UI SDK runs it only on files that passed — cost if wrong: a costly validator runs more often.
- Ruling: `setFiles` sets the files as given, without the rules (UI SDK `setValue`). Rule-checked adds go through `addFiles` — the lab's multiple-mode Replace validates with `checkFile` first (R74) — cost if wrong: a caller has to call `validateFiles` itself.
- Ruling: the kernel reports `file-exists` in single mode too (Zag). The DS filters it out in single mode (FileUpload.tsx:137), and so will the lab — cost if wrong: none at the kernel level.
- Ruling: the hidden input listens to `input`, not `change` (Zag), so the DS tests' `fireEvent.input` pick helper ports unchanged — cost if wrong: none (browsers fire both).
- Ruling: the input is rewritten from the accepted list after every pick. The oracle bug U4 is not copied — cost if wrong: none for users.
- Ruling: a drop reads `dataTransfer.files`, not `webkitGetAsEntry()` (no folders, R73). As a result a synthetic Chromium drop and the DS jsdom `fileTransfer` stub both add files. This closes Task 1's open item on drop testing — cost if wrong: dropping a folder adds a 0-byte entry instead of nothing.
- Ruling: `open()` clicks the input synchronously. Zag does it in a rAF, and the DS tests await `nextFrame`, which still passes — cost if wrong: none seen.
- Ruling: Enter and Space on the dropzone both act on keydown, as in Zag, and the keydown is `preventDefault`ed. Zag does not prevent it, so the page scrolls on Space — cost if wrong: a Space keydown a consumer can no longer see as unprevented.
- Ruling: dragover and drop are `preventDefault`ed and `stopPropagation`ed (Zag), with `dropEffect='copy'`. Disabled, read-only or `allowDrop={false}` leave both alone. A dragover with no files does not set dragging — cost if wrong: one attribute.
- Ruling: read-only disables the hidden input and the trigger, and takes the dropzone's tabindex and adds `aria-disabled` (Zag, measured in U1 ReadOnly). Root and dropzone get `data-readonly` — cost if wrong: none for parity.
- Ruling: `onReject` fires after `onValueChange` (UI SDK order), so a handler that clears messages on a change keeps this batch's rejections — cost if wrong: a callback order diff.
- Ruling: `VISUALLY_HIDDEN` moved to `behaviors/formControl.ts`, which touches `selectPrimitive.ts` (outside the brief's file list). The alternative was to copy it or to import from the select primitive — cost if wrong: none (all select tests pass).

## Concerns

- No document-level drop guard and no "at the limit" disabling: both are DS-level (R73, U2, U3). The lab FileUpload task has to add them, as the DS does (FileUpload.tsx:249-281).
- The tests use a prototype stub of `HTMLInputElement.files` plus a `DataTransfer` stand-in to record what gets written. jsdom takes only a real FileList, and the behaviors package runs prebundled jsdom, so it cannot use the DS helper's `implForWrapper` trick. Real-browser writes have not been probed here.
- The `cancel` restore (the picker closed with no choice) has no test. jsdom fires no `cancel`.
- The open U1 item on `aria-label="dropzone"`: the kernel does not set it. Keeping it to match the oracle DOM is the lab's call; Task 1 suggested keeping it.

## Fix round 1

Finding 1 (no `change` after a write) — fixed.

- `setInputFiles` now returns whether it changed `input.files`; `write(notify = true)` dispatches a
  bubbling `change` on the hidden input after a write that changed the files (Zag
  `syncInputElement`, file-upload.machine.mjs:142-150). The primitive listens to `input`, so no loop.
- Covered: drop, remove, reset, controlled updates, a rejected pick's rewrite (every store-driven
  write and the `addFiles` rewrite).
- Not dispatched (deliberate, narrower than Zag): the mount write (`write(false)` in `bindInput`)
  and the canceled-picker restore (`cancel` -> `restore`), since nothing changed for the form there.
  Zag dispatches synchronously-after-microtask; the port dispatches synchronously after the write.
- Test: `FileInput.test.tsx` "a write fires a bubbling change for the form, but not at mount (Zag
  syncInputElement)" — React `<form onChange>` sees 0 calls at mount, 1 after a drop, 2 after a
  remove, target the hidden input. Verified it fails with the dispatch removed.
- Gates: behaviors rstest 65 files / 1174 tests pass; `tsc --noEmit` clean; biome clean on the folder.
