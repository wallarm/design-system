# Whole-overlay skeleton: show a managed Dialog or Drawer as a skeleton while its code loads

Status: design, 2026-12-03. The user chose the approach. After a builder check and two adversarial reviews (spec consistency and code feasibility), the answers are folded in below.

Implemented 2026-12-03 on `feat/overlay-whole-skeleton`. Where the build differs from the text below, the build is right:

- **The reveal throttle.** react-dom 19.3 holds a shown fallback at least 300 ms. React 18.3, the Claude Design canvas, holds nothing for a framed cold open: it throttles only a reveal that leaves another boundary suspended (measured: a 30 ms load shows the panel at ~38 ms on 18.3, at ~310 ms on 19.3).
- **A failure mid-exit.** React 19 holds a failed retry's commit too, so an exit that ended inside the 300 ms dropped the report. The part records each failed lazy's error and reports it from a passive cleanup when the mount goes without having reported. A render error in that window is reported by the next open, which renders the same code.
- **A skeleton that throws** reports once in either order of the part's boundary and its Suspense: react-dom skips a boundary that already captured. The order matters for the exit only (see section 2).
- **The focus handoff** runs for framed panels only, and passes over a `data-autofocus` element that cannot take focus to the first tabbable one, as zag's trap does.
- **Nested providers.** A keyed provider closes its overlays past the guard; without a key, a guard's `confirm` runs on zag's cascade (see section 3).
- **`useOverlayGuard`** keeps its entry in `useRef`: React Compiler rejects a write to a value from `useState`. `OverlayGuard.confirm` declares `undefined`, for `exactOptionalPropertyTypes`.

It extends the overlay manager spec, `docs/superpowers/specs/2026-11-17-overlay-manager-design.md` (below: "the spec"). The parts it touches most are Skeleton while loading, Close guards, Lifecycle and Concurrency.

Paths are under `packages/design-system/src/` unless marked otherwise.

## Intent

The user asked: "хочется что бы можно весь Dialog/Drawer заменять скелетоном если это возможно". In English: make it possible to replace the whole Dialog or Drawer with a skeleton while it loads.

**Today.** A managed overlay shows nothing while its code loads, unless it is split by hand with `lazyOverlayBody` (#541, branch `feat/overlay-manager-skeleton`). A split overlay shows its header at once and a skeleton below it.

**This work.** A definition can declare a frame and a skeleton instead.

- On a cold open, the real Dialog or Drawer opens at once.
- Inside it is a skeleton of the whole panel: header, body and footer.
- The loaded panel then takes the skeleton's place inside the same panel.

### Why

- **The split is a hand-made shell module per overlay.** The module holds:
  - the root with its props;
  - the header;
  - the guard state;
  - the form instance.

  It ships with the opener, and its definition calls `Part.preload()`. The usage doc needs eight rules for it (`components/OverlayManager/docs/usage.md`, "Show a skeleton while it loads").
- **The guard state pulls the form code into the opener's chunk.** The guard state stays next to the root's `onOpenChange`, so the form library, the schema and the save request sit in the shell and ship with the opener.
- **The following is inferred, not said by the user:**
  - A declaration on the definition is easier to adopt across about 100 core-frontend overlays than a hand-made shell for each.
  - A whole-panel skeleton gives feedback on the click for any heavy overlay, not only for those split below a header.

## What the research found (2026-11-30)

Three spikes were built on top of #541 and measured frame by frame in Chromium. The test matrix:

- Drawer and Dialog;
- loads of 30, 100, 250, 600 and 1500 ms;
- normal CPU and 4x CPU throttling;
- reduced motion.

An independent agent re-verified each spike, and three judges scored them.

**A. Swap the root.** The skeleton is its own Dialog or Drawer root, and the real root replaces it when the code arrives.

- With a Web Animations handoff it is visually seamless.
- The focused node is removed at the swap, so focus sits on `body` for 8–11 ms (37–53 ms at 4x CPU).
- A real Escape in that window closes the drawer with focus lost in 4 of 10 timings (7 of 10 at 4x).
- The dialog node is replaced, so a screen reader likely announces it twice (not measured).
- It needs 94 more lines in `DrawerRoot`, which every Drawer and Dialog runs.

**C. A visual placeholder, then one real root.**

- While loading there is no dialog semantics.
- Focus is lost on a click on the placeholder's × in 7 of 7 runs, on Tab in 5 of 8, and on a backdrop click in 6 of 6.

**B. One real root from the first frame, everything inside its content lazy.** All 30 runs were clean:

- one content node and one backdrop node;
- one enter animation that never restarts;
- no blank frames, no opacity drops, no move back;
- the scroll lock and `aria-hidden` written once, 12–85 ms after the click;
- focus and the dialog's name stable.

**Judges:** B scored 8/7/8, A 6/4/3, C 4/5.5/2.5.

Where the research lives (the `feat-modal-manager` worktree, git-ignored):

- `.superpowers/sdd/2026-11-30-whole-overlay-skeleton/`:
  - `synthesis.md`;
  - `workflow-result.json` with every measurement;
  - screenshots;
  - `design-check.json` with this doc's reviews.
- The B spike: branch `spike/whole-overlay-skeleton-B` (2192b89e, local only).
- The reviews' probes: in the session scratchpad under `design-check/`:
  - `hold.cjs` and `hold18.cjs` for the reveal hold;
  - `probe*.tsx` for the types;
  - `guard.tsx` for the React Compiler check;
  - `throttle-probe.cjs`.

## Goals

1. **Frame and skeleton.** A definition can declare a frame and a skeleton: `defineOverlay(load, { frame, skeleton })`. On a cold open:
   - The frame's real root opens with the skeleton inside its content. The first painted frame comes 32–49 ms after the click at normal CPU.
   - The loaded panel then replaces the skeleton inside the same content.
   - There is no second enter animation and no blank frame.
   - Focus stays inside the dialog, with one known zag window (see Known costs), and the dialog's name does not change.
2. **A lean opener chunk.** The panel (header, body, footer) and everything it imports stay out of the opener's chunk: the form library, the schema and the data hooks.
3. **`useOverlayGuard({ block, confirm })`.** It guards user dismissal from any component inside a managed overlay, without rendering or wrapping the root.
   - A framed panel, which renders no root, needs it.
   - Plain managed overlays can use it too.
4. **`DrawerSkeleton` and `DialogSkeleton`.** They render a whole-panel placeholder:
   - the DS header with the real title (and description) as text from the first frame;
   - body rows;
   - footer buttons.
5. **No skeleton on a warm open.** When the code is cached, for example after a hover preload, the overlay opens without a skeleton.
6. **No reveal in a closing overlay.** #541's `lazyOverlayBody` no longer shows the loaded part inside an overlay that has already started closing.

## Non-goals

- Swapping roots (A) or a placeholder that is not a dialog (C): rejected by the research above.
- Router-owned (controlled) drawers. They are not managed overlays. They keep using `lazyOverlayBody` inside their content by hand.
- Reduced motion for the Drawer and Dialog entrance (unchanged). The Skeleton shimmer under reduced motion is #544.
- A localizable `Loading` label: already a follow-up in the spec.
- Hiding the skeleton on fast loads. React keeps a shown fallback for at least 300 ms, so `preload()` is the answer.
- A fix for the double click on a cold Drawer opener. See Concurrency in section 2.
- A new data-loading API. See Data in section 2.
- Safari and Firefox measurements beyond what the CI e2e runs.

## Anti-goals

Any of these makes the work a failure even if it functions:

- At the swap: a second enter animation, a backdrop flash, or a panel that moves backwards.
- Focus on `body` during a cold open. The one exception is zag's window on a cold Drawer double click, which #541 and warm overlays share; see Known costs.
- A dialog announced twice.
- A new public prop on Drawer or Dialog for this, such as a skip-enter flag or a handoff.
- `/OverlayManager` importing a DS component, or a Drawer-private context (spec constraint 8).
- Any change in behaviour for:
  - existing overlays;
  - `defineOverlay(load)` without options;
  - `lazyOverlayBody` used by hand, except goal 6, which only stops a reveal inside a closing overlay.
- A Suspense boundary between a root and its content (a spec anti-goal). The panel's boundary sits inside the content.

## Constraints

- **Spec constraints:**
  - 5: zag looks for the content for about one frame, and links the title once, a frame after open.
  - 8: no DS component or Drawer-private context in `/OverlayManager`. Private modules reached from two subpaths can split.
  - 9: React Compiler purity.
  - 12: the manager also ships in Claude Design's React 18 canvas bundle, so no `use` and no `useEffectEvent`.
- **zag 1.43.3:**
  - **Initial focus** follows `getInitialFocus` in `@zag-js/dom-query`:
    1. the root's `initialFocusEl`;
    2. else `[data-autofocus],[autofocus]` inside the content;
    3. else the first tabbable element without `data-no-autofocus`;
    4. else the content node itself, which has `tabIndex -1`.
  - **The trap** applies initial focus once, in a requestAnimationFrame after open. It selects a selectable input it focuses, and refocuses only when the focused node itself is removed.
  - **Title and description ids** are `dialog:${rootId}:title` and `dialog:${rootId}:description`. A `Dialog.Title` rendered later under the same root gets the same id.
  - **The `rendered` flags** (`aria-labelledby` and `aria-describedby`) are set once, a frame after open.
  - **Dismissal.** Every user dismissal (Escape, an outside press, a focus moving outside, a close trigger) ends in `onOpenChange(false)` on a controlled root.
- **React:** a Suspense fallback that has been shown stays at least 300 ms on react-dom 19.3. The throttle also delays the panel's commit, not only its paint. React 18.3, the Claude Design canvas, throttles only a reveal that leaves another boundary suspended, so there the panel shows as soon as its code arrives (as built; this line first said 500 ms).
- **React Compiler pitfalls:**
  - A `try` without `catch` makes the compiler skip the function, and so does `?.` or `??` inside a `try`. Use `.then(onOk, onError)`.
  - `compiler:audit` ignores stories and docs; check those with the reference compiler.
  - The audit baseline (91 bailouts in 50 files) must not grow.
- **Dependencies:** `@zag-js/*` packages that the DS imports are direct dependencies pinned to the Ark version's zag (1.43.3).
- **TypeScript:** 7.0.2 in the DS and core-frontend catalogs (`NoInfer` is available).
- **Release:** the manager API has only been in RCs, so no migration. Its shape must be right before the first stable release.
- **Tests:** E2E runs only in CI. Baselines come from a `[update-screenshots]` commit, and the bot's commit is checked for unrelated snapshots.
- **Stories:**
  - They start closed.
  - Handlers are named and declared before `return`.
  - No wrapper components.
  - A story's source is the MCP usage example.

## Approach

**B**, chosen by the user on 2026-12-03 ("Вариант B давай делать"): one real root for the instance's whole life, and everything inside its content lazy behind the skeleton.

The scope of the public API is the designer's call. It was stated to the user before the choice and is settled by this doc's approval.

**Chosen: the full scope** — `frame` and `skeleton` options, `useOverlayGuard`, `DrawerSkeleton` and `DialogSkeleton`.

- Without the guard hook, a fully lazy panel cannot guard its form.
- The hook was already a spec follow-up, and it also simplifies plain overlays.

**Alternative: the minimum** — only `DrawerSkeleton` and `DialogSkeleton` now, about 100 lines in #541. They would be used with `lazyOverlayBody`, cut at the content level by hand.

- It adds no manager API.
- Every heavy overlay keeps the hand-made shell with its guard state.
- The frame and the hook can come later without a migration.

## Design

### 1. #541 fix: a closing overlay keeps its skeleton

In `OverlayManager/lazyOverlayBody.tsx` (`LazyBodyView`), on `feat/overlay-manager-skeleton`.

**The bug.** It was measured on #541's split drawer.

- The code lands 8–13 ms after an Escape.
- The form appears inside the closing drawer and fades with it over 7 frames, starting at full opacity.

**The rules.**

- **No reveal after closing starts.** Inside a managed overlay, a part whose instance starts closing (`controller.rootProps.open` turns `false`) before the part has been revealed is never revealed. The fallback stays until the instance is removed.
- **No swap back.** A part already on screen when the close starts stays on screen.
- **`onError` once per instance, also mid-exit.** It is still called exactly once per instance for a failed load or render, also when the failure lands mid-exit (the spec's settle-table row "A split overlay's heavy part fails to load or render"). It is never called after the instance is removed. (As built: on React 19, a failed load whose commit the removal would discard is reported as the instance is removed, from the part's unmount; a render error in that window waits for the next open. See Status.)
- **Outside a managed overlay nothing changes.** There is no instance context to read.

**Mechanism.** It is verified in jsdom on React 19.3.0 and 18.3.1 (`hold.cjs`, `hold18.cjs`), and React Compiler 1.0.0 compiles it without a bailout. A builder may use another mechanism only if it meets every rule above, including the race below.

- **Siblings after `<Body/>`.** Keep rendering `<Body/>`, and add two siblings after it inside the same `Suspense`:
  - **`Revealed`** — a layout effect that sets `revealed` state.
  - **`Hold`** — while `!controller.rootProps.open && !revealed`, it throws a promise that never settles, pinned per mount in state.
- **Why it holds.** `Body` renders first, so a failed load still throws into the part's existing boundary, which stays the only reporter. A loaded body stays behind the fallback until removal.
- **Do not report from the load promise.** That races with React's retry: a close that lands between the rejection and the retry loses the report, or doubles it.

**Unit tests.**

- Escape, then the code about 10 ms later: the part never commits, and the fallback stays until removal.
- A load that fails mid-exit calls `onError` once.
- A load that rejects before an Escape but is retried after it calls `onError` once.
- A part shown before the close stays during the exit.
- Under StrictMode, `onError` is still called once.

### 2. `defineOverlay(load, options?)`: frame and skeleton

```ts
declare function defineOverlay<Props>(
  load: () => Promise<ComponentType<Props> & OverlayComponentCheck<Props>>,
  options?: NoInfer<DefineOverlayOptions<Props>>,
): OverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>>;

// `children` is the frame's slot, so a framed overlay's props may not have one (any union member).
type DefineOverlayOptions<Props> = 'children' extends AllKeys<Props>
  ? { readonly '~error': 'a framed overlay reserves children for the frame' }
  : {
      /** Eager. The overlay's one root and its content; renders `children` inside DialogContent or DrawerContent. */
      frame: ComponentType<OverlayFrameProps<Props>>;
      /** Eager. Rendered as the frame's `children` while the panel's code loads. */
      skeleton: ComponentType<Props>;
    };

type OverlayFrameProps<Props> = Props & { children: ReactNode };
```

```tsx
// features/users/overlays.tsx: eager, ships with the opener (DS components only)
export const EditUserOverlay = defineOverlay(
  () => import('./EditUserPanel').then(m => m.EditUserPanel),
  {
    frame: ({ controller, children }) => (
      <Drawer {...controller.rootProps} width={720} data-testid='edit-user'>
        <DrawerContent>{children}</DrawerContent>
      </Drawer>
    ),
    skeleton: ({ userName }) => <DrawerSkeleton title='Edit user' description={userName} />,
  },
);
```

**Types.** The probe showed this with tsc 7.0.2 against the real `types.ts`.

- `Props` is inferred from the loader alone; an inline frame and skeleton are typed from it.
- A frame or skeleton whose props do not match fails, and so does `children` in a plain or a union payload.
- Discriminated-union payloads work.
- `OverlayComponentCheck` still fires.
- `NoInfer` wraps the whole options type: inside the conditional, a union `children` check stops distributing.
- `Parameters<typeof defineOverlay>['length']` becomes `1 | 2`, so `OverlayManager.types.test.ts:87` changes.

**Props.** The frame and the skeleton both receive the overlay's props: the payload plus `controller`. So payload-specific names, widths and test ids work. The spike passed only `controller` to the frame and took a static skeleton element; port it as `<Frame {...props}>` with `<Skeleton {...props}/>`.

**The frame.**

- It renders exactly one root and spreads `controller.rootProps` onto it.
- It declares the root's props once: width, test id, close options.
- It renders `children` inside `DialogContent` or `DrawerContent`.

**The panel.** With a frame, the loaded component is the panel.

- It renders only what goes inside the content (header, body, footer), never a root.
- It still takes `OverlayProps<Result>` and closes with `controller.close(result)`.
- `OverlayComponentCheck` still applies to it.
- Without options, the contract is unchanged: exactly one root.

**Opening.** The definition's internal `load` resolves at once to the framed component and starts the panel's load: `load: () => { part.preload(); return Promise.resolve(Framed); }`. It never rejects, so the store's load-failure path is not used for framed definitions.

- **Insertion.** The instance is inserted within the same task: 3 to 6 microtasks, then React's sync commit before paint.
- **Cold.** The first commit renders the frame with the skeleton in its content.
- **Warm.** The first commit renders the panel and no skeleton.

**Loading.** It reuses #541's `lazyOverlayBody` machinery, with the skeleton as the fallback:

- one `React.lazy` per definition, replaced after a failed load;
- a synchronous thenable once loaded;
- the lazy pinned per mount;
- `LoadingStatus`, an empty polite status that says "Loading" 100 ms later, with no `aria-busy`;
- the part's error boundary, which closes the instance and reports to `onError`;
- the section 1 fix.

**`preload()`.** For a framed definition it is the panel's preload.

- It resolves once the panel's code is in or its load has failed, and never rejects.
- After a failure, the next `preload()` loads again.
- `useOverlay`'s automatic preload inside a managed overlay therefore warms the panel.
- A hand split keeps #541's rule (spec :348, `usage.md`:372). The spike broke this: its `preload()` resolved at once and never retried.

**Failure.** If the panel fails, the skeleton stays and the overlay closes with its exit.

- `open()` resolves `undefined`.
- `onError` is called once for that instance.
- The next `open()` or `preload()` loads again.

**A frame or skeleton that throws.** It follows the row "Overlay throws while rendering": `onError` once, removed without its exit.

- The part's boundary handles only the panel's own errors. It must not re-render a skeleton that threw: it would render the skeleton again and close the overlay with the exit instead of removing it. (As built: react-dom 19.3 and 18.3 report once in either order, since a boundary that already captured is skipped.)
- For example, place the skeleton fallback outside the part's boundary.

**Focus handoff on a cold open.** Nothing in the skeleton is tabbable, so zag's trap focuses the content node, and it applies initial focus only once.

- When the panel is revealed (the `Revealed` sentinel of section 1) and `document.activeElement` is still this instance's content node, move focus where a warm open puts it:
  - use `getInitialFocus({ root: content })` from `@zag-js/dom-query`, added as a direct dependency pinned to 1.43.3 like the other `@zag-js/*` packages;
  - focus with `preventScroll`;
  - `select()` a selectable input, as the trap does.
- Find the content node through the DOM only, never through a Drawer context: `closest('[role=dialog],[role=alertdialog]')` from a node the fallback renders inside the content, such as `LoadingStatus`'s span.
- If focus has left the content node, the user moved it, so leave it.
- As built: only a framed panel hands focus off, so a hand split keeps its focus (the anti-goal), and a `data-autofocus` element that cannot take focus gives way to the first tabbable one, as the trap does on a warm open.
- Check in the browser that cold and warm opens land on the same element.

**Data.** No new API.

- A panel that starts its query itself starts it only when it commits, at least 300 ms after the skeleton appears, even when the code took 38 ms (`throttle-probe.cjs`).
- The docs therefore tell consumers to start the panel's data in the frame or in the opener's handler. The frame receives the payload, so it can call TanStack Query's `usePrefetchQuery`, or the opener can prefetch.
- The panel reads the data without suspending, and shows placeholder rows in its body until the data arrives. A read that suspends would close the overlay through the part's boundary on a data error.
- This replaces #541's rule that the shell fetches.

**Concurrency.** A framed instance is inserted within the click's task, so the replace rule covers calls in the same task only.

- On a cold Drawer opener, a second click 53–167 ms later lands on the entering backdrop and dismisses the drawer: 0 overlays, and the first `open()` resolves `undefined`.
- A Dialog keeps 1 overlay.
- Warm overlays and #541's split behave the same way.
- Moving an overlay from unframed to framed changes this, so `usage.md`:273 and the spec's Concurrency and Decisions (:330, :477) say so.

**Development warnings.** Each is gated per call site by `process.env.NODE_ENV !== 'production'` and prefixed `[OverlayManager]`. All are DOM-only.

- The dialog's `aria-labelledby` does not resolve about a frame after open: the skeleton has no `Dialog.Title`.
- No dialog content node contains the fallback about a frame after open: the frame rendered `children` outside its content, which puts the Suspense between the root and the content.
- If it can be detected cheaply: a framed panel rendered its own root.

**Naming.** `Framed` gets a `displayName` built from the frame's or the panel's name, so the store's removal-fallback warning names the overlay.

**The header-first variant.** A frame may also render the header (root, content and header), with a skeleton for the body and footer only.

- It is #541's split without a shell module.
- On a cold open, focus lands on the frame's ×, and a `data-autofocus` in the panel is not honoured. That is the same as #541 today.

### 3. `useOverlayGuard`

```ts
interface OverlayGuard {
  /** While true, a user dismissal does not close by itself. */
  block: boolean;
  /** Called on a blocked dismissal, one at a time; resolving true closes, so open() resolves undefined. */
  confirm?: (() => boolean | Promise<boolean>) | undefined;
}

declare function useOverlayGuard(guard: OverlayGuard): void;
```

```tsx
// Inside EditUserPanel: replaces onOpenChange={guard} on a root the panel no longer renders.
const handleConfirmLeave = async () => {
  const choice = await unsavedChanges.open(); // 'save' | 'leave' | undefined
  if (choice === 'save') await form.save(); // ends with controller.close(true)
  return choice === 'leave';
};

useOverlayGuard({
  block: form.isDirty || form.isSaving,
  confirm: form.isSaving ? undefined : handleConfirmLeave,
});
```

**What it guards.** User dismissal only: the instance's `rootProps.onOpenChange(false)`. Every Escape, outside press, ×, `DialogClose` and `DrawerClose` ends there, a call from the overlay's own code included.

- `controller.close()` bypasses it.
- So do a `closeOnChange` change, a provider unmount and a render error, as the spec's Close guards section says.

**Behaviour.**

- `block: false`, or no guard: a dismissal closes as it does today.
- `block: true` without `confirm`: the dismissal is ignored, for example while a request is pending.
- `block: true` with `confirm`:
  - `confirm()` runs. `true` closes; `false` keeps the overlay open.
  - While one confirm runs, further dismissals are ignored. This replaces the hand-written `guarding` flag.
  - Write it as `new Promise(resolve => resolve(confirm())).then(onOk, onError)`, never `try/finally`.
- A `confirm` that throws or rejects keeps the overlay open and goes to the provider's `onError`. An `onError` that throws there goes to `reportError`, as on the store's other non-render paths.

**Registration.**

- The latest `block` and `confirm` apply. They are written in a layout effect and read only in the dismissal handler.
- One guard per instance:
  - a second guard active at the same time warns in development;
  - a cleanup removes only its own guard.
- The hook reaches its instance only through a context that `OverlayScope` resets, so a remote below a scope cannot guard the host's overlay. Below a scope, or outside any managed overlay, it has no effect and warns in development.

**Hook or override, not both.** The override wraps `onOpenChange` on the root. Its "leave" branch calls `controller.rootProps.onOpenChange(false)`, which the hook's guard would then block. An override that coexists with a hook would have to leave with `controller.close()`; the docs simply say to use one.

**Nested providers.** When a drawer that holds a nested provider closes, zag also dismisses the managed overlays inside it (`keepOpenUnlessAncestorCloses`), through `onOpenChange(false)`. A blocking guard ignores that, as today's override does, and the overlay goes when the nested provider unmounts. Document this.

As built, that holds only for a guard without `confirm`, and only without a key. A provider keyed on the value that drives the drawer's `open` closes its overlays on the key change first, past the guard and with their exit. Without a key, a guard with `confirm` runs it over the closing drawer, and the overlay goes, unanswered, when the provider unmounts. The docs say to key the provider (`closeOnChange={open ? 'open' : null}` for a boolean).

**Testing.** A guarded overlay, and any framed panel, is tested inside a real `OverlayProvider`, opened through `useOverlay`. The controller-literal advice in `usage.md`:475 stays for unguarded, unframed overlays.

**Docs.**

- The hook becomes the recommended guard for every managed overlay.
- It replaces the override and its `guarding` flag in `usage.md` and in the stories, #514's `EditUserDrawer` included.
- The override still works.

### 4. `DrawerSkeleton` and `DialogSkeleton`

`DrawerSkeleton` lives in `/Drawer`. `DialogSkeleton` in `/Dialog` is the same component, as `DialogHeader` is `DrawerHeader`.

```ts
interface DrawerSkeletonProps extends TestableProps {
  /** A real title, shown as text: the dialog's accessible name from the first frame. */
  title: ReactNode;
  /** A real description; omit it when the panel's header has none. */
  description?: ReactNode;
  /** Body placeholder; default two field rows (a label bar and an input bar). */
  children?: ReactNode;
  /** Footer placeholder; default two button bars; `null` renders no footer. */
  footer?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}
```

**Where it renders.** Only inside a frame's content, before the panel arrives. A `Dialog.Title` outside a root fails.

**Root.**

- It takes the content's remaining space and lays its children out the way a panel does: `flex flex-1 min-h-0 flex-col`, or `contents`.
- The body fills, and the footer stays at the bottom.
- A plain wrapper would change the skeleton's height and bring back the Dialog re-centring.

**Header.**

- It reuses `DrawerHeader`, `DrawerTitle` and `DrawerDescription`, and copies no classes. The spike's copy had already lost `bg-bg-surface-2` and `outline-none`.
- The title and the description render as text, so the header does not change at the swap.
- **The ×.**
  - It is always an explicit `DrawerClose`, so `DrawerHeader` adds no automatic ×.
  - It has `tabIndex={-1}` and takes no focus on mousedown. zag skips negative tab indexes, and Ark's `asChild` merge keeps the child's `tabIndex`.
  - Mouse users can close during the load; keyboard users press Escape.
  - An automatic, tabbable × would take the initial focus and drop it to `body` at the swap.
- **Test ids.** The header sits under a `TestIdProvider` for `{id}--skeleton`, so its ids do not duplicate the panel's `{id}--header`.

**Body.**

- A plain element, never `DrawerBody` or a ScrollArea: their scroll viewport is tabbable until it measures no overflow. The trap's initial focus would land there and drop to `body`.
- Default: two rows. `children` replaces them.

**Footer.**

- `DrawerFooter`, with two button bars by default.
- `footer` replaces them, so a layout such as Delete on the left and Save on the right can be mirrored.
- `null` renders no footer.

**Nothing inside is tabbable.** The bars are hidden from assistive technology.

**Component rules** (`.claude/rules/component-development.md`):

- `data-slot='drawer-skeleton'`;
- `displayName`;
- `ref` to the root element;
- `cn()`;
- the root's id `{id}--skeleton` through the test-id cascade from the frame's root (`docs/test-id-pattern.md`).

### 5. Docs, stories and tests

**Spec (2026-11-17).** Add an amendment note on this design, then update:

- Goals 3 and 4: the frame and skeleton are eager, and a framed panel fails with its exit.
- The non-goal "A manager-level loading shell".
- The overlay component's contract: the panel rule next to "one root, always rendered".
- Public API and Types.
- Lifecycle:
  - step 1, where a framed instance is rendered while its code loads;
  - the settle table: the framed panel's failure, a throwing frame or skeleton, a guard confirm's error.
- Concurrency (the double click).
- Lazy loading and preload: the framed `preload()`, and "the manager shows nothing while loading", which no longer holds for framed definitions.
- Skeleton while loading: the root swap stays rejected, and a frame keeps one root.
- Close guards: the hook, and hook or override.
- Focus: a framed cold open moves focus into the content at once.
- Provider placement and Decisions (:355, :491): a guard confirm's `onError` throw goes to `reportError`.
- Decisions.
- Follow-ups: remove `useOverlayGuard` and the manager-level skeleton.

**`usage.md`.**

- **The frame recipe:**
  - whole skeleton, and the header-first variant;
  - the panel rule;
  - data started in the frame or the opener;
  - when to frame: heavy overlays. Small confirms stay whole and preload on hover, focus or menu open, since a framed cold open always shows the skeleton for at least 300 ms.
- **The guard sections** switch to the hook, with the "hook or override" rule.
- **Testing:**
  - guarded and framed overlays are tested in a real provider;
  - a test waits for an element of the panel, because `findByRole('dialog', { name })` already matches during the skeleton.
- **`lazyOverlayBody`** remains documented for router-owned drawers, inside their content by hand.
  - Do not recommend it for a heavy piece inside an open overlay. Its failure closes the whole overlay and bypasses the guard, so unsaved edits are lost.
  - Keep "Split only a managed overlay's own root" (`usage.md`:381).

**Elsewhere.**

- `docs/test-id-pattern.md` gets the skeleton's ids.
- The confirmation-dialogs guideline gets the guard.
- The MCP component texts and aliases.
- The Claude Design export: run `export`, then `test:export`.

**Stories.**

- **Convert #541's "Skeleton While Loading" in place** to the header-first framed variant. Keep its name and test ids, and move the guard into the form with the hook. This keeps its e2e tests, and probably its screenshot.
- **Add "Whole Skeleton":** a Drawer form with a guard. Its loader takes 1.5 s on the first load, like `SlowConfirmDeleteOverlay`.
- **Add "Whole Skeleton Dialog":** a dialog with a heavy body, not a plain confirm, to follow the when-to-frame rule.
- **Switch #514's guard story** to the hook.
- **Drawer and Dialog** get a story each for their skeleton.

All of them follow the story rules above.

**Unit tests (Rstest).**

- **Section 1:** the cases listed there.
- **A framed definition:**
  - under StrictMode, one content node across the swap, and the loader called once;
  - a warm open renders no skeleton;
  - a failed load closes with the exit, calls `onError` once, and the next open loads again;
  - a throwing skeleton calls `onError` once;
  - `preload()` waits and retries;
  - the focus handoff, including `data-autofocus` and a user who moved focus;
  - the content-node warning.
- **`useOverlayGuard`:**
  - Escape, the × and an outside press go through it;
  - a double Escape;
  - `confirm` resolving true, resolving false, or throwing, including an `onError` that throws;
  - two guards at once;
  - cleanup;
  - `close()` bypasses it;
  - below `OverlayScope` it has no effect.
- **`DrawerSkeleton`:**
  - the name and description are linked on a cold open;
  - nothing is tabbable, and the × has `tabindex=-1` and is not the initial focus;
  - the × closes;
  - the footer stays at the bottom.
- **Types:**
  - the frame and the skeleton receive the payload;
  - a mismatch fails;
  - `children` is reserved in plain and union payloads;
  - arity is `1 | 2`.

**E2E (CI only).** It holds the chunk with the existing `holdScripts` helper and checks:

- an ARIA snapshot during the skeleton: the dialog named, the status "Loading", no `aria-busy`;
- an ARIA snapshot after the swap;
- focus after the swap matches a warm open;
- Escape during the skeleton;
- the guard in the whole-skeleton drawer;
- screenshots of both skeletons.

## Delivery

**Part 1: section 1.** It goes on `feat/overlay-manager-skeleton` (#541) and is pushed without force.

**Part 2: sections 2–5.** It goes on a new branch from #541's head, after part 1.

- Branch: `feat/<JIRA>-overlay-whole-skeleton`.
- PR base: `feat/overlay-manager-skeleton`.
- Title: `feat(overlay-manager): … (<JIRA>)`.
- With no Jira key, it goes keyless, as #541 did.
- No migration is needed.
- `/vestige-audit` runs before `gh pr create`.

**Spike worktrees.**

- A and C and their branches are deleted once this doc is approved.
- B goes once its code is ported, without its `spike/` probe directory.

## Decisions

Made by the user:

- Approach B (2026-12-03).

Made by the designer (Claude), open to override:

- The full API scope now (see Approach).
- **The skeleton's header shows the real title and description as text, not as bars.** The name must be text from the first frame anyway. With a bar, the header grew 84 → 104 px at the swap and re-centred a Dialog by −10 px.
- **The names `frame` and `skeleton`.** The skeleton is a component that receives the overlay's props.
- **The guard's semantics.**
  - `{ block, confirm }`, with one confirm at a time.
  - A confirm error goes to `onError`, and an `onError` throw there to `reportError`.
  - One guard per instance.
  - Hook or override, not both.
- **Data loading gets no new API.** The docs start the panel's data in the frame or the opener.
- **When to frame:** heavy overlays only. Small confirms stay whole and are preloaded.
- **#541's split story** is converted in place to the header-first framed variant.
- **The focus handoff** reuses zag's `getInitialFocus` through a pinned `@zag-js/dom-query` dependency.
- **The fix goes in #541**, and the rest goes in a new PR stacked on it.
- **The double click** on a cold Drawer opener is documented, not fixed.
- **The skeleton's ×** works by mouse only.

## Left to the builder

- The file layout: the frame code in its own file, or in `lazyOverlayBody.tsx`.
- Internal names.
- How the skeleton receives the props: an internal context around the part's fallback, or an extended `LazyBodyView`.
- The placement of the part's boundary relative to the skeleton fallback, as long as the throwing-skeleton rule holds.
- The skeleton's inner test ids and default bar sizes.
- Whether "a framed panel rendered a root" can be detected cheaply.

## Known costs (accepted)

**Cold opens.**

- On React 19 the skeleton stays at least ~300 ms, even when the code arrives in 30 ms. React 18, the canvas, shows the panel as soon as its code arrives.
- At 4x CPU, the swap lands mid-entrance:
  - opacity goes from about 0.93 to 0.97;
  - a Drawer is still moving 3–7 px;
  - nothing replays.

**Double clicks.**

- A cold Drawer opener dismisses the drawer, as described in Concurrency in section 2.
- On a cold Drawer double click, there is a window of about 2 ms between the trap focusing the content and zag arming its outside-press listener. A second press in that window leaves the drawer open with focus on `body`.
  - It is zag's timing, which #541 and warm overlays share.
- Two instances that are both inserted and then both fail report one load failure twice: once per instance.

**A mismatched skeleton.** A centred Dialog re-centres by half the height difference: −10 px for +20 px. A text header and the `footer` slot remove most of it.

**New public API before the first stable release.**

- The definitions module becomes `.tsx` and imports `/Drawer`, `/Dialog` and `/Skeleton` eagerly.
- The title is written in both the skeleton and the panel.
- One more pinned dependency: `@zag-js/dom-query`.

**Tests.**

- Tests that find the dialog by role and name find it during the skeleton.
- The panel rule (no root with a frame) is not type-checked; it gets a development warning where that is cheap.
