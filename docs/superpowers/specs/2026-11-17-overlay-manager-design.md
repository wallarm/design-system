# Overlay manager: open the same Dialog or Drawer from anywhere, load it lazily

Status: design spec, 2026-11-17; implemented 2026-11-17 · branch `feat/modal-manager`. Amended 2026-11-27: a split overlay shows its header and a skeleton while its heavy part loads (`lazyOverlayBody`, branch `feat/overlay-manager-skeleton`; see Skeleton while loading). Paths are under `packages/design-system/src/` unless marked otherwise.

As built, the implementation differs from this spec in these places. `guidelines/rules.md` got no wrong → right line: the file has no room under its 2000-character cap. "The exit animation plays" and "Back closes both" are unit tests, not e2e: a 150 ms window would be flaky in e2e, and Storybook has no URL-driven drawer. The StrictMode cleanup test uses a Dialog only; a managed Drawer runs under StrictMode in the test where a Suspense boundary above the provider re-suspends. The double-click rule replaces an earlier `open()` until the store has inserted it, so it also covers two calls a microtask or two apart with the code cached; StrictMode's doubled mount effect relies on that. A nested provider without `onError` reports through the enclosing provider's. `defineOverlay` checks the inferred props after inference, because a constraint let a component without props through; the check also rejects a `key` prop. It was first a rest argument, and since 2026-11-30 sits on the loader's return type (see below). The stuck-exit checks: reduced motion is a Chromium e2e, and neither the drawer classes nor tw-animate-css react to `prefers-reduced-motion`, so the exit animates as usual; the hidden tab is a jsdom unit test, because headless Playwright cannot background a tab. Focus after a dialog opened from a menu item returns to the menu trigger, but lands on `body` when the item is picked in the same frame as its highlight, as automated clicks do; that is an open zag finding in the repo-root `docs/storybook-docs-findings.md`.

2026-11-30, API polish before the first stable release (no migration: the API was never in a stable release; only this branch's RCs had it). `closeOnChange` takes a `string | number` key. `OverlayDefinition`'s `'~types'` brand is required. A wrong component in `defineOverlay` fails with the rule in the message. In development the store warns when the 1 s fallback removes an instance and when a payload is a class instance. A promise passed to `close()` is followed, and its rejection resolves `undefined` and goes to `onError`, so `open()` never rejects. A `useOverlay` inside a managed overlay preloads its definition when it mounts. `OverlayScope` hides the host's providers from an embedded remote. A test pins the `useOverlay` result as stable across renders. Public API, Types, Navigation, Lazy loading, Provider placement, Decisions and Follow-ups below are updated to match. `components/OverlayManager/docs/usage.md` was rewritten rules first, with Testing and How it works sections.

2026-11-30, review fixes. `closeOnChange` also takes `null`, and declares `undefined` for `exactOptionalPropertyTypes`. `close` is a method, so `OverlayController<unknown>` takes any controller. An `OverlayDefinition<unknown, unknown>` no longer opens without its payload. An `onError` that throws on a load, payload or `close()` error goes to `reportError` instead of escaping `open()`. The fallback warning also names a root that never presented, and both warnings are gated at their call sites, so production builds drop them. Types, Lifecycle, Lazy loading, Provider placement, Navigation and Decisions below are updated to match.

2026-11-30, the skeleton after the API polish (`feat/overlay-manager-skeleton`, with `feat/modal-manager` merged in). `lazyOverlayBody(load, { fallback })` takes the skeleton as an option, and the part takes exactly the body's props. The part stays private to its shell's module, and openers preload only the definition. A throw from `onError` on a failed heavy part goes to `reportError`, and the overlay still closes with its exit. Public API, Skeleton while loading, Provider placement and Decisions below are updated to match.

2026-12-03, a fix on `feat/overlay-manager-skeleton`: a heavy part whose code lands after its overlay started closing never shows, and the skeleton stays until the instance is removed. Lifecycle and Skeleton while loading below are updated to match.

2026-12-03, the whole-overlay skeleton (`feat/overlay-whole-skeleton`, stacked on `feat/overlay-manager-skeleton`; design and research: `docs/superpowers/specs/2026-12-03-whole-overlay-skeleton-design.md`). `defineOverlay(load, { frame, skeleton })` opens the frame's real root at once with a skeleton of the whole panel in its content, and the loaded panel replaces the skeleton inside the same content. `useOverlayGuard({ block, confirm })` guards user dismissal from any component inside a managed overlay. `DrawerSkeleton` (`/Drawer`) and `DialogSkeleton` (`/Dialog`) render the whole-panel placeholder. `usage.md` now recommends a frame for heavy managed overlays and the hook for every guard, and documents `lazyOverlayBody` by hand for router-owned drawers only. Goals, Non-goals, the contract, Public API, Types, Lifecycle, Concurrency, Lazy loading, Skeleton while loading, Close guards, Focus, Provider placement, Decisions and Follow-ups below are updated to match.

The numbers below come from a recon with adversarial verification: DS overlay internals, core-frontend usage, the legacy console and standalone remotes, Chakra's `createOverlay` source, and other overlay libraries. The design then went through a builder check and three adversarial reviews (lifecycle and accessibility, module identity, API and developer experience), and each serious finding was verified independently.

## Intent

Let an app define a Dialog or Drawer once, markup and logic together, and open it with one call from any component. The overlay's code loads only when it is first needed. Inspiration: Chakra UI's overlay manager (`createOverlay`).

### Why

core-frontend today runs DS 4.16.0. 107 files import `/Dialog` or `/Drawer`, defining about 100 overlay components.

- Every overlay is controlled through `open`. `DialogTrigger` and `DrawerTrigger` are used zero times, so opening is already imperative, but each call site wires its own state.
- The same overlay is mounted from 2 to 14 files. Each copy has its own open state and often its own copy of the mutation logic: about 12 host confirm-dialog pairs, such as a delete confirm in a list's `XxxDialogs` container and again in the entity's detail drawer.
- Pages pass open and target state through `XxxDialogs` containers. `UsersDialogs` takes 17 props.
- 13 drawers keep a "last value" latch so content does not blank during the exit animation. `PolicyConfirmDialog` closes with `setTimeout(onClose, 150)`. Remotes mount overlays conditionally and lose the exit animation. The DS gives no exit-complete signal.
- No overlay is lazy-loaded; each ships in its page's route chunk.
- Teams have hand-written the same promise-returning overlay state machine 8+ times: `usePendingDrawerRequest` in core-frontend `packages/ip-acl` and rules-frontend `packages/rules-drawers`, plus the legacy console's host-action hooks. The copies already disagree on semantics.

## Goals

1. Define an overlay once: `defineOverlay(loader)`, with markup and logic in one component.
2. Open it from any component under the app's provider: `useOverlay(definition).open(payload)` returns a promise of the overlay's result.
3. Load the overlay's code on first open, or earlier with `preload()`. The opener's chunk does not include it, except a split overlay's light shell, or a framed overlay's frame and skeleton, which are eager (see Skeleton while loading).
4. The exit animation plays on every close path (close, dismissal, `closeOnChange`), and the payload stays intact until it ends. A provider unmount, an `<Activity>` hide or a render error drops the overlay without one, except a split overlay's failing heavy part or a framed overlay's failing panel, which closes it with the exit (see Skeleton while loading). No latches and no timers in a managed overlay's code.
5. For overlays that follow the component contract, every `open()` promise settles exactly once, on every path.
6. No DS module-level state. Each provider owns its store, so stories and tests are isolated. In Module Federation an app is isolated once it mounts its own provider; see "Provider placement" for why it is not automatic under `sharedDesignSystem`.

## Non-goals (v1)

- URL-driven detail drawers (`?user=`, `?role=`, deployment-management's path-param drawer) stay router-owned. Their deep links and Back-to-close already work, and a `?user=` link that carries another organization's `organizationId` first switches to that organization.
- Opening an overlay across MF boundaries, such as a remote opening a host overlay. Apps may later pass an `open` function into an SDK contract; the DS does not carry requests between bundles.
- Opening from non-React code. There is no global `overlays.open()`. Recon found no such caller in core-frontend.
- Closing an instance from the opener (`close(id)`), updating an open instance's payload, a stack or back-navigation helper.
- Presets such as `confirm()`, `alert()` or `prompt()`. The confirmation-dialogs guideline and the metrics contract keep buttons consumer-composed.
- A loading shell for every definition. A heavy overlay declares its own: a frame and a skeleton (`defineOverlay(load, { frame, skeleton })`, since 2026-12-03), or a split below its header (2026-11-27); see Skeleton while loading. A definition without a frame still shows nothing while its code loads.
- Focus return beyond what zag does today (see Focus).
- Migrating existing core-frontend overlays. That is consumer work, done separately.
- See Follow-ups for the deferred pieces.

## Anti-goals

Any of these makes the work a failure even if it functions:

- Manager state at DS module scope. Under `sharedDesignSystem`, a module-level store is shared by every container on the same DS version. A remote's overlay could then render inside the host's providers (wrong QueryClient, wrong router) or render twice.
- An `open()` promise that can hang for an overlay that follows the contract.
- Cutting the exit animation, or content blanking during it.
- Any change in behavior for existing declarative Dialog and Drawer usage. The manager is additive and needs no migration.
- A Suspense boundary between a Dialog or Drawer root and its content.

## Constraints

Verified on Ark 5.39.2, zag 1.43.3 and React 19.

1. `DrawerRoot` hard-codes `lazyMount` and `unmountOnExit` and does not forward Ark's `onExitComplete` (`components/Drawer/DrawerRoot.tsx`, the `Dialog.Root` props). `Dialog` is `<Drawer kind='dialog' …/>`, so one change covers both.
2. `open` must be a boolean from the first render. `useControlled` fixes controlled or uncontrolled mode on mount (`components/Drawer/DrawerContext/DrawerProvider.tsx`).
3. In controlled mode, zag calls `onOpenChange(false)` on user dismissal (Escape, outside click, the header ×, `DrawerClose`) and stays open until the prop flips. Flipping `open` from outside goes through zag's `CONTROLLED.CLOSE` and never calls `onOpenChange`. Close guards live in `onOpenChange`, so only user dismissal can be guarded.
4. Unmounting an open root is cleanup-safe: focus trap, scroll lock, aria-hidden and the layer stack are all released. It plays no exit animation and fires neither `onOpenChange` nor `onExitComplete`.
5. On open, zag looks for the content node for about one frame and then gives up. The result has no focus trap, no Escape, no outside click and no aria-hidden, yet the scroll lock still applies. So nothing may suspend between root and content. zag also links the title (`aria-labelledby`) once, about one frame after open, so the title must render from the first frame.
6. Stacking, Escape routing and outside-click order come from zag's document-global layer stack, not from the React tree. Overlays rendered as siblings therefore stack correctly in open order. In core-frontend the `@zag-js/*` overlay leaves are MF singletons, so this also holds across bundles.
7. Same-kind push-back (`DrawerNestingContext`) and ancestor-only dismissal (`DrawerAncestorIdsContext` plus `keepOpenUnlessAncestorCloses`) depend on React-tree ancestry.
8. `sharedDesignSystem` is on in all 6 core-frontend apps, and also in rules-app and the attacks remote (DS 4.5.1). Every `@wallarm-org/design-system/*` subpath is shared at the exact installed version (`singleton: false`; the first container to load a subpath supplies it). The root barrel stays local, so a root-barrel import and a subpath import can resolve to different module instances. Private modules reached by relative imports from two subpaths can also split.
9. React Compiler compiles all DS code. Render stays pure, `ref.current` is never read or written in render, and external stores go through `useSyncExternalStore`.
10. Overlay content reads the React context above the place it renders, not the place it was opened. In core-frontend, overlay content uses `useSdkContext` (about 30 calls in drawer and dialog files), `useQueryClient`, router hooks and `useIpAclApi`, all provided at each app's root or root route.
11. The core-frontend host runs in StrictMode.
12. The manager's code also ships in Claude Design's React 18 canvas bundle, so it uses no React 19-only APIs such as `use` or `useEffectEvent`.
13. core-frontend remotes render inside the host's React tree: `SdkRemoteApp` renders the remote's `App` inline. Embedded remotes render inside their embedder's tree. With one DS version, `/OverlayManager` and its context object are a single module instance across containers.
14. TanStack Router's hooks that read a route match (`Route.useX` and `getRouteApi(…).useX` other than `useNavigate`, and `useParams`, `useSearch`, `useLoaderData`, `useLoaderDeps`, `useRouteContext` or `useMatch` with `from`) throw once their route is no longer matched. TanStack Router also sets `location` when navigation starts, and commits the new matches later.

## Approaches

1. **Chakra-style.** `createOverlay(Component)` returns a handle that owns a store and its own `<Viewport/>`. It is MF-safe because the store lives in consumer code, and it can be called outside React. But every definition needs its own viewport mounted exactly once: forget it and nothing opens, mount it twice and the overlay renders twice.
2. **One provider per app, store-free definitions, and a hook that finds the nearest provider. Chosen by the user.** There is one mount per app. Definitions can be exported from libraries and still render under the app's providers. Opening needs a hook.
3. **A hook returning `{ open, element }`**, a generalized `usePendingDrawerRequest`. It keeps the opener's context and DS nesting, but every call site still mounts `element`, and the overlay dies with its caller (the legacy console's bulk-bar bug).
4. **A DS-global store with a prop-less viewport and `definition.open()` callable anywhere.** Rejected by the first anti-goal.

## Delivery: two branches

1. **`onExitComplete` on Drawer and Dialog.** A separate branch and PR (user's decision) that lands first. See Change 1.
2. **The overlay manager** on `feat/modal-manager`, built on top of Change 1. The types cannot tell whether Change 1 has landed: spreading `rootProps` onto a root without `onExitComplete` compiles, because JSX spreads skip excess-property checks. Without Change 1, instances would only ever be removed by the fallback timer.

## Change 1: `onExitComplete` on Drawer and Dialog

- Add an optional `onExitComplete?: () => void` prop to `DrawerProps` (and therefore `Dialog`), forwarded through `DrawerRoot` to Ark `Dialog.Root`. It is additive and needs no migration; the one DOM difference for every Drawer and Dialog is the backdrop's id, which comes from `useId` instead of zag's default, and nothing reads it. HoverCard already passes its own handler to Ark's `onExitComplete` (`components/HoverCard/HoverCard.tsx`) but does not expose it; Drawer and Dialog are the first DS components with a public `onExitComplete`.
- **Wait for the backdrop.** The backdrop (`DrawerOverlay`, 200ms fade) outlives the content signal (150ms). Do not change the durations. The backdrop is the shared `Overlay`, which Tour and SearchModal also render, and the anti-goals forbid behavior changes. Instead, fire the forwarded `onExitComplete` only after both the content's exit and the backdrop's exit have finished, for example by also listening for the backdrop's `animationend`. With `overlay={false}`, fire on the content alone. Check it in a browser.
- **When it fires (zag 1.43.3).** Document these cases:
  - It fires once, when the exit has finished.
  - It also fires when there is no animation: at once when the document is hidden, and after one frame when the animation name is `none`, the duration is `0s` or the content has `display: none`.
  - A root mounted open and then closed, even within its first frame, still waits for its exit animation, and `onExitComplete` still fires.
  - It does not fire if the overlay reopens before the exit ends, if it never opened, or if the root unmounts while open or mid-exit.
  - On a mount-open, Ark's `onEnterComplete` never fires, so it cannot serve as a "presented" signal.
- **Stuck exits.** On zag 1.43.3, an exit animation that never starts can leave presence suspended with `onExitComplete` never fired; zag 1.45 adds a guard for this (`hasRunningAnimation`). The branch checks reduced motion in a browser and a hidden tab in jsdom (see the as-built note above). The manager has its own fallback either way.
- **Commit type:** `feat` (user's decision), a minor bump, since it adds a public prop.

## Change 2: the overlay manager

### Public API

Add a new folder, `components/OverlayManager/`. It is public only through the subpath `@wallarm-org/design-system/OverlayManager` and is not exported from the root barrel. Constraint 8 is why: a root-barrel import of the hook and a subpath import of the provider could resolve to different context objects.

Exports:

- `defineOverlay(load, options?)` returns an `OverlayDefinition<Payload, Result>`. The optional `{ frame, skeleton }` (added 2026-12-03) makes the loaded component a panel that opens inside an eager frame; see Skeleton while loading.
- `OverlayProvider` takes `children`, an optional `closeOnChange` and an optional `onError`. It wraps the app and renders its children, then every open overlay.
- `useOverlay(definition)` returns `{ open(payload): Promise<Result | undefined> }`. As built, the result is stable across renders (React Compiler's memo, pinned by a test), so effects may depend on it.
- `OverlayScope` (added 2026-11-30) takes `children` and hides the overlay providers above it; see Provider placement.
- `lazyOverlayBody(load, { fallback })` (added 2026-11-27; the skeleton is an option since 2026-11-30) returns a `LazyOverlayBody<Props>`, the heavy part a split overlay renders below its header; see Skeleton while loading.
- `useOverlayGuard(guard)` (added 2026-12-03) guards user dismissal of the managed overlay it renders in; see Close guards.
- Types: `OverlayProps<Result>`, `OverlayController<Result>`, `OverlayDefinition<Payload, Result>`, `OverlayProviderProps`, and the helper types `OverlayPayload` and `OverlayResult`, so column builders can type their callbacks. As built, also `OverlayRootProps`, `OverlayOpenArgs`, `OverlayCloseKey`, `UseOverlayReturn`, `OverlayScopeProps`, `LazyOverlayBody` and `LazyOverlayBodyOptions`, and since 2026-12-03 `DefineOverlayOptions`, `OverlayFrameProps` and `OverlayGuard`.
- Outside `/OverlayManager`, whose shipped files import no DS component (constraint 8): `DrawerSkeleton` from `/Drawer` and `DialogSkeleton` from `/Dialog` (added 2026-12-03), one component under two names, as `DialogHeader` is `DrawerHeader`. A frame's skeleton renders it: the title and description as text, body rows and footer bars.

The names are placeholders the builder may adjust, with one exception: `OverlayProvider` must wrap its subtree. `useOverlay` finds the provider through React context, and a leaf viewport such as `<Toaster/>` would need module state.

```tsx
// features/users/DeleteUserDialog.tsx: the overlay, with its markup and logic together
import type { OverlayProps } from '@wallarm-org/design-system/OverlayManager';

interface DeleteUserDialogProps extends OverlayProps<boolean> {
  userId: string;
  userName: string;
}

export const DeleteUserDialog = ({ userId, userName, controller }: DeleteUserDialogProps) => {
  const deleteUser = useDeleteUser();
  const toast = useToast();

  const handleOpenChange = (open: boolean) => {
    if (!deleteUser.isPending) controller.rootProps.onOpenChange(open);
  };

  const handleConfirm = async () => {
    try {
      await deleteUser.mutateAsync(userId);
    } catch (error) {
      const description = error instanceof Error ? error.message : undefined;
      toast.create({ type: 'error', title: 'Delete failed', description });
      return;
    }
    controller.close(true);
    toast.create({ type: 'default', title: 'User deleted' });
  };

  return (
    <Dialog {...controller.rootProps} onOpenChange={handleOpenChange} width={400}>
      <DialogContent>{/* title, description, Cancel in DialogClose, confirm -> handleConfirm */}</DialogContent>
    </Dialog>
  );
};

// features/users/overlays.ts: a tiny module; importing it does not pull in the dialog's code
export const DeleteUserOverlay = defineOverlay(() =>
  import('./DeleteUserDialog').then(m => m.DeleteUserDialog),
);

// routes/__root.tsx: once per app and once per remote, wrapping everything the root route renders
<OverlayProvider closeOnChange={pageKey} onError={reportOverlayError}>
  {/* the app shell, navigation, <Outlet/> */}
</OverlayProvider>

// any component under the provider: a table row menu, a page button, an overlay
const deleteUser = useOverlay(DeleteUserOverlay);

const handleDelete = async () => {
  const deleted = await deleteUser.open({ userId, userName });
  if (deleted) clearSelection();
};
```

As built, the success toast moved into the overlay: a `closeOnChange` change or a provider unmount resolves `open()` with `undefined` even when the request then succeeds. The failure toast follows `guidelines/patterns/feedback-toasts.md` (`<Action> failed`, the cause in `description`), and `close` runs after the `try`, so a throwing close cannot show it.

### The overlay component's contract

- **Props.** The component receives its payload props plus one `controller: OverlayController<Result>` prop, shaped `{ rootProps: { open, onOpenChange, onExitComplete }, close(result?) }`. The prop is not named `overlay`, because `Drawer` already has an `overlay` prop for the backdrop. The prop is nested rather than spread flat as in Chakra, so it cannot clash with payload keys such as `open`, and the settle internals stay private.
- **One root, always rendered.** The component renders exactly one DS `Dialog` or `Drawer` root at its top level, on every render from its first render until it is removed. That rules out an early return, a conditional root, and anything that suspends above the root.
  - Loading, error and not-found states go inside `DialogBody` or `DrawerBody`.
  - The title renders from the first frame, using placeholder text while data loads. This follows the `DetailDrawerFallback` pattern and constraint 5.
  - An overlay that decides not to show calls `controller.close()` from an effect or a handler.
- **A framed overlay's panel renders no root (2026-12-03).** With `defineOverlay(load, { frame, skeleton })` the root rule moves to the frame: it renders exactly one root on every render, spreads `controller.rootProps` onto it, and renders `children` inside `DialogContent` or `DrawerContent`. The loaded component is the panel, which renders only what goes inside the content (header, body, footer), never a root. It still takes `OverlayProps<Result>` and closes with `controller.close(result)`, and `OverlayComponentCheck` still applies to it. The types cannot check the panel rule; in development a frame whose skeleton sits outside the content, or a dialog without a title while its code loads, warns. Without options the contract is unchanged.
- **Other dialogs it needs**, such as an unsaved-changes guard or a nested confirm, either render inside its root's content as React children (which keeps cascade-dismiss and push-back) or open as managed overlays from inside it. They never render as Fragment siblings of the root, which is today's core-frontend guard pattern: their exit would be cut when the instance is removed.
- **Spreading and closing.** The component spreads `controller.rootProps` onto the root. It may wrap `onOpenChange` for a pending guard or an unsaved-changes guard, but must eventually call through to close. Since 2026-12-03 `useOverlayGuard`, called from any component inside the overlay, is the recommended guard, and the wrap still works; an overlay uses one of them, not both (see Close guards). `close(result)` settles the promise with `result`. `rootProps.onOpenChange(false)`, which is user dismissal, settles with `undefined`.
- **No route-scoped router hooks** (constraint 14). Ids travel in the payload. `useNavigate`, `useRouter` and `strict: false` hooks are fine. A closing overlay keeps rendering for its exit animation after the page has changed.
- **Close before navigating.** An overlay that navigates calls `controller.close(result)` first, so `closeOnChange` does not settle it with `undefined` first.
- **Loader and definitions.**
  - The loader returns the component itself, never `React.lazy(...)`, because React.lazy caches a failed chunk forever and defeats retry.
  - An eager definition is written `defineOverlay(async () => Component)`.
  - Definitions are created at module scope, never during render, because the loader cache and the replace rule key on the definition object. The builder may add a dev warning when a hook sees its definition change identity.

### Types

The types below were typechecked by a reviewer with tsc 7.0.2 (strict, `noUncheckedIndexedAccess`, `@types/react` 19.3.0). The check had 12 cases that must fail to compile and a declaration-emit check; `OverlayManager.types.test.ts` keeps 10 of them, drops the two that only demonstrated pitfalls on stand-in declarations, and adds the cases found later (no props, optional props only, a `key` prop). Treat this as a known-good starting point, not final code.

```ts
interface OverlayController<R = void> {
  rootProps: { open: boolean; onOpenChange: (open: boolean) => void; onExitComplete: () => void };
  close: (result?: R) => void;
}
interface OverlayProps<R = void> {
  controller: OverlayController<R>;
}

type AllKeys<T> = T extends unknown ? keyof T : never;
type OverlayPayload<P> = P extends unknown
  ? { [K in keyof P as K extends 'controller' ? never : K]: P[K] }
  : never;
type OverlayResult<P> = P extends OverlayProps<infer R> ? R : never;
type OverlayOpenArgs<P> = [AllKeys<P>] extends [never]
  ? []
  : Partial<P> extends P
    ? [payload?: P]
    : [payload: P];

interface OverlayDefinition<Payload, Result> {
  preload: () => Promise<void>;
  readonly '~types'?: { readonly payload: Payload; readonly result: Result };
}

declare function defineOverlay<P extends OverlayProps<never>>(
  load: () => Promise<ComponentType<P> & { readonly _result?: never }>,
): OverlayDefinition<OverlayPayload<P>, OverlayResult<P>>;

declare function useOverlay<Payload, Result>(
  definition: OverlayDefinition<Payload, Result>,
): { open: (...args: OverlayOpenArgs<Payload>) => Promise<Result | undefined> };
```

Why these shapes, and what the obvious alternatives break:

- **`OverlayProps<never>` as the constraint.** `close` is a property, so its parameter is contravariant, and `OverlayProps<unknown>` would reject every typed result. As built, `close` is a method (see below); the check keeps `OverlayProps<never>`.
- **A distributive, key-remapped payload type.** A plain `Omit` collapses discriminated-union payloads. In a library whose props interface is not exported, `Omit` also breaks declaration emit with TS4023.
- **Arity from the keys of every union member.** `open()` must look at all union members to decide whether the payload argument is required, optional or absent.
- **A phantom carrier.** `OverlayDefinition` needs `'~types'` (or a private `unique symbol` key), otherwise `useOverlay` infers `unknown`. As built it is required and stays a string key (see below).
- **`_result?: never` on the loader result.** It rejects a direct `React.lazy` at compile time. This is cheap feedback only; the per-instance Suspense boundary is what makes a lazy result safe. As built it is part of `OverlayComponentCheck` and names the rule.
- **No `any`.** The render path needs no cast: `defineOverlay` erases the component's type once when it loads, and `useOverlay` gives the erased store a typed view with one `as unknown as`.

As built, 2026-11-30:

```ts
type OverlayCloseKey = string | number; // closeOnChange?: OverlayCloseKey | null | undefined

interface OverlayController<Result = void> {
  rootProps: OverlayRootProps;
  close(result?: Result): void; // a method: OverlayController<unknown> takes any controller
}

type OverlayOpenArgs<Payload> = unknown extends Payload
  ? 0 extends 1 & Payload
    ? [payload?: Payload] // any
    : [payload: never] // erased to unknown: does not open without a cast
  : [AllKeys<Payload>] extends [never]
    ? []
    : {} extends Payload
      ? [payload?: Payload]
      : [payload: Payload];

interface OverlayDefinition<Payload, Result> {
  preload: () => Promise<void>;
  readonly '~types': { readonly payload: Payload; readonly result: Result } | undefined;
}

type OverlayComponentCheck<Props> = [Props] extends [OverlayProps<never> & { key?: never }]
  ? { readonly _result?: 'return the component itself, never React.lazy' }
  : { readonly '~error': 'an overlay component takes OverlayProps<Result> (the controller prop) and no key prop' };

declare function defineOverlay<Props>(
  load: () => Promise<ComponentType<Props> & OverlayComponentCheck<Props>>,
): OverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>>;
```

- **The brand is required**, and its value is always `undefined`. An optional brand let any object with a `preload()` method pass as a definition: a hand-written mock, or a lazy body part that carries `preload()`.
- **The check sits on the loader's return type**, after `Props` is inferred. As a rest argument it failed with `TS2554: Expected 2 arguments, but got 1`; now tsc names the missing `'~error'` property, whose type is the rule, and a `React.lazy` result fails on `_result`. Inference is unchanged, and the loader is the only argument.
- **The key is a string or a number.** `boolean` let a bare `<OverlayProvider closeOnChange>` compile: it passes `true`, a key that never changes. No prop, `undefined` or `null` means not keyed. `null` is accepted again because core-frontend's router-owned drawers clear their id to `null`, and the prop declares `undefined` so that it compiles under `exactOptionalPropertyTypes`.
- **`close` is a method.** As a property its parameter was contravariant, so a guard hook shared by overlays with different results could not take `OverlayController<unknown>`. A call still checks the result type.
- **An erased payload does not open.** `keyof unknown` is `never`, so `OverlayOpenArgs<unknown>` was `[]`, and an `OverlayDefinition<unknown, unknown>` opened with no payload. It now takes a `never` argument, and `any` keeps an optional one. `OverlayDefinition<{}, unknown>` still opens bare: `{}` is also the payload of an overlay without props, and closing that gap would need an invariant `Payload`, which breaks a helper that takes any definition.

As built, 2026-12-03:

```ts
type OverlayFrameProps<Props> = Props & { children: ReactNode };

type DefineOverlayOptions<Props> = 'children' extends AllKeys<Props>
  ? { readonly '~error': 'a framed overlay reserves children for the frame' }
  : { frame: ComponentType<OverlayFrameProps<Props>>; skeleton: ComponentType<Props> };

declare function defineOverlay<Props>(
  load: () => Promise<ComponentType<Props> & OverlayComponentCheck<Props>>,
  options?: NoInfer<DefineOverlayOptions<Props>>,
): OverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>>;

interface OverlayGuard {
  block: boolean;
  confirm?: (() => boolean | Promise<boolean>) | undefined;
}

declare function useOverlayGuard(guard: OverlayGuard): void;
```

- **`Props` comes from the loader alone.** `NoInfer` wraps the whole options type, so an inline frame and skeleton are typed from the loaded component, and a frame or skeleton whose props do not match fails. Placed inside the conditional instead, `NoInfer` would stop the `children` check of a union payload from distributing.
- **`children` is the frame's slot.** A payload with `children`, in a plain payload or in any member of a union, fails with the rule in `'~error'`. Discriminated-union payloads without it work, and `OverlayComponentCheck` still fires on the panel.
- **The arity is `1 | 2`.** `Parameters<typeof defineOverlay>['length']` changed, and `OverlayManager.types.test.ts` pins it.
- **The panel rule is not type-checked.** A panel that renders its own root compiles; see the contract.
- **`confirm` declares `undefined`**, as `closeOnChange` does, so the documented `confirm: isSaving ? undefined : handleConfirmLeave` compiles under `exactOptionalPropertyTypes`.

### Lifecycle

Each `open()` call creates one instance, with an id unique within its provider. The instance moves through loading, open, closing and removed.

1. **Loading.** The definition's loader runs; its promise is cached per definition. The instance is not rendered yet, so nothing is visible. A framed definition (2026-12-03) skips this wait: its loader starts the panel's load and resolves at once with the frame, never rejecting, so the instance is inserted within the click's task and renders the frame with the skeleton in its content while the panel's code loads.
2. **Open.** The instance renders as `<Component {...payload} controller={controller} />`, keyed by its id, with `open: true` on its first render.
3. **Closing.** Entered on `close(result)` or on `onOpenChange(false)`. The promise settles here, when closing starts, not after the exit. The instance stays mounted with an unchanged payload and `open: false`, so the exit animation plays and the content does not blank.
4. **Removed.** Triggered by `onExitComplete`. On zag 1.43.3 that signal sometimes never fires (the instance was never presented, or presence got stuck), so a closing instance also has a fallback, such as a timer well above the exit durations. The builder chooses the mechanism. The unit test with a real Dialog asserts that removal came from `onExitComplete`, not from the timer.

Each instance renders inside its own pair of boundaries:

```tsx
<OverlayErrorBoundary>
  <Suspense fallback={null}>
    <Component />
  </Suspense>
</OverlayErrorBoundary>
```

The pair is keyed by the instance id and wraps the whole overlay component: above the root, never between the root and its content. Root, content and title still commit together (constraint 5), and an overlay that suspends above its root delays only itself. Examples are `memo(lazy(…))`, `use()` and `useSuspenseQuery`. Such an overlay never reaches a router-level Suspense boundary above the provider; in core-frontend that boundary would blank the whole shell. Code that suspends after open still needs its own boundary below the title, inside the content. An overlay that suspends above its root is already inserted while it suspends, so the double-click rule does not cover that wait. The error boundary is a small class inside the folder: the DS has no boundary to reuse, and React Compiler skips classes.

Each instance's promise settles exactly once:

| Path | Promise | Instance |
|---|---|---|
| `controller.close(value)` | resolves with `value` | closes with its exit animation |
| User dismissal (Escape, outside click, ×, `DialogClose`), unless a guard blocks it (see Close guards) | resolves with `undefined` | closes with its exit animation |
| `closeOnChange` changes, for an instance created before the change | resolves with `undefined` | if open: closes with its exit animation; if loading: never inserted |
| Provider unmounts (product switch, test teardown) | resolves with `undefined` | dropped without an exit animation; a pending load never inserts |
| `open()` called on a provider that has already unmounted | resolves with `undefined` at once | no load, no insert |
| Replaced while still loading (see Concurrency) | resolves with `undefined` | never inserted |
| Loader rejects | resolves with `undefined`; `onError(error)` is called | never inserted; the next `open()` retries |
| Overlay throws while rendering, a framed overlay's frame or skeleton included (2026-12-03) | resolves with `undefined` if not settled yet; `onError(error)` is called | removed without an exit animation; other instances are untouched; a skeleton that threw is not rendered again |
| A split overlay's heavy part, or a framed overlay's panel (2026-12-03), fails to load or render | resolves with `undefined` if not settled yet; `onError(error)` is called once per instance, also mid-exit (on React 19, a render error whose commit the removal discards is reported by the next open; see A close before the reveal) | closes with its exit animation over the skeleton; a part that arrives after the close starts never shows; after a failed load the next open loads it again, and for a panel so does the next `preload()` |
| A `useOverlayGuard` `confirm` throws or rejects (2026-12-03) | stays pending; `onError(error)` is called, and a throw from `onError` goes to `reportError` | stays open; the next dismissal runs `confirm` again |
| Second `close()` or dismissal | no-op | no change |
| Contract violation: root not rendered, or unmounted while open | stays pending until `closeOnChange` or a provider unmount | stays in the store |

**Errors.** `OverlayProvider` takes `onError?: (error: unknown) => void` and calls it for loader and render errors. The default is `reportError(error)`. `open()` never rejects, so call sites stay `const ok = await x.open(); if (ok) …`, and the app handles failures in one place. In core-frontend that is `captureException` plus an error toast. The caller cannot tell a failed load from a dismissal.

**Timing.** The promise resolves when closing starts, so chained flows feel instant: close "Create", then open the next overlay. The DS already guards a dialog closing and a drawer opening in the same tick (`keepOpenUnlessAncestorCloses`).

**A promise passed to `close()` (2026-11-30).** It is followed: its value settles `open()`, and its rejection, or a `then` getter that throws, resolves `undefined` and goes to `onError`, so `open()` never rejects. The close still settles first, so a later exit does not replace its value; any other value settles with no extra microtask. The docs still say to await the work and close with the value, because the overlay starts closing at once.

**Contract slips warn (2026-11-30).** In development the store warns, prefixed `[OverlayManager]`, once per component when the 1 s fallback removes an instance (its root did not report the exit: `rootProps` not spread, a root that never presented because of an early return, a late root or something that suspends above it, an own `onExitComplete` that skips the controller's, or a stalled exit), and once per definition when a payload is a class instance. A payload whose prototype cannot be read opens as before, with no warning. Both checks sit at their call sites behind `process.env.NODE_ENV !== 'production'`, so a production build drops the messages and the checks.

### Concurrency

- Every `open()` creates a new instance, and instances of the same definition stack.
- One exception guards against double clicks during the first load. A second `open()` of the same definition, in the same provider, before the store has inserted the first (while its code loads, or a microtask or two later even when the code is cached), replaces the first; the first resolves with `undefined`.
- A framed instance (2026-12-03) is inserted within the click's task, so for a framed definition the exception covers calls in the same task only. On a cold Drawer opener, a second click 53–167 ms later lands on the entering backdrop and dismisses the drawer: no overlay stays, and the first `open()` resolves `undefined`. A Dialog keeps its one overlay. Overlays whose code is cached and a split overlay behave the same way, so moving an overlay from unframed to framed changes its double click. It is documented, not fixed.
- Once the code is loaded, a fast double Escape in a guarded form can open its guard twice. `useOverlayGuard` (2026-12-03) runs one `confirm` at a time and ignores the dismissals that come meanwhile; an `onOpenChange` override keeps its own pending flag, as the docs show.

### Lazy loading and preload

- **Cache.** The loader runs on the first `open()` or on `definition.preload()`. Its promise is cached in the definition object, which lives in consumer module scope: once per bundle, never in DS state. On rejection the cache clears so the next call retries.
- **`preload()` never rejects.** A failed preload only clears the cache; the next `open()` retries and reports through `onError`.
- **The manager shows nothing while a definition's code loads**, unless the definition has a frame (2026-12-03), which opens at once with its skeleton (see Skeleton while loading). For heavy overlays, the app calls `preload()` when the opener is hovered or focused, or when the browser is idle, or frames the overlay. Before frames, a heavy overlay split itself so that its shell showed at once.
- **A framed definition's `preload()` (2026-12-03)** is the panel's: it resolves once the panel's code is in or its load has failed, never rejects, and after a failure the next `preload()` loads again. The automatic preload inside a managed overlay (below) therefore warms the panel, and an open after a finished preload renders the panel in its first commit, with no skeleton. A hand split keeps its rule: its `preload()` resolves when the shell is in.
- **Unmount during a load.** If the provider unmounts while a load is pending, the promise settles and the instance is never inserted.
- **Automatic inside a managed overlay (2026-11-30).** Each managed instance renders inside `OverlayInstanceContext`, and a `useOverlay` below it calls `definition.preload()` in an effect when it mounts. While an inner overlay's code loads nothing is on screen, so an Escape closed the outer overlay and left the inner one to appear alone; the docs used to ask every overlay to preload its inner definitions by hand. Preloading by hand is still right for an opener that can be hovered or focused (a menu, whose items never take focus, preloads when it opens), for the next step of a chained flow opened from the page (before the first overlay's `await`), and for overlays opened through a nested provider inside a controlled (router-owned) drawer, which is not a managed overlay (from an effect in the drawer's content). `OverlayScope` resets the context, so a `useOverlay` directly below it does not preload; the remote's own managed overlays set the context again and preload as usual.

### Skeleton while loading

Added on 2026-11-27 at the user's request. Three designs were probed in jsdom and judged on UX and accessibility, on this contract, and on cost and risk; all three judges chose this one. A heavy overlay splits below its header with `lazyOverlayBody(load, { fallback })`, exported from `/OverlayManager`. Since 2026-12-03 a managed overlay declares a frame instead (see "A frame and a skeleton" below), and the docs keep the hand split for router-owned drawers only; the bullets up to "Rules the docs carry" describe the hand split, whose machinery the frame reuses.

- **Shape.** The light shell (the root, the content, and the header with the title and description) ships with the opener, because its definition imports it: `defineOverlay(async () => { Body.preload(); return Shell; })`. The heavy part (the body, and the footer when it needs the body's state) loads behind a Suspense boundary that shows the `fallback` option, the consumer's skeleton, and a hidden polite status (test id `{id}--loading`). The status mounts empty and says "Loading" 100 ms later, because screen readers speak a live region's changes, not its first content, and it sets no `aria-busy`, which would hold the update back.
- **The part.** It takes exactly the body's props, so a body may have a `fallback` prop of its own, which passes through. The loader keeps `defineOverlay`'s rule text for a `React.lazy` result. The part is created in its shell's module, below the skeleton component, because the option's element is created when the module loads.
- **One root.** The store does not change; the provider only wraps each instance in an internal context. The instance keeps one root for its whole life, so the enter animation, the focus trap, aria-hidden and the stacking order are those of any overlay, and the heavy part swaps in below the header without a remount. On a cold open, initial focus goes to the header's close button and stays there.
- **Cache.** One `React.lazy` per `lazyOverlayBody` call, replaced after a failed load, so the next open loads again. Each mount pins its lazy in state, so a failed load reaches the boundary even when the shell re-renders before React retries. Once the code is in, the lazy's loader returns a synchronous thenable (React 18.3 and 19 read it at once), so an open after `preload()` renders the heavy part without suspending; React would otherwise hold a shown fallback for at least 300 ms. The definition's loader starts the heavy part's load on its first call and does not wait for it, so `definition.preload()` resolves when the shell is in and, after a failed load of the heavy part, does not start it again: the next open mounts a fresh lazy, which loads the part behind the skeleton.
- **Failure.** The heavy part has its own error boundary, which keeps the skeleton on screen, closes the instance through an internal context (`OverlayInstanceContext`, not exported), so the exit animation plays, and reports through the provider's `onError`. A throw from `onError` goes to `reportError`, as on the store's load path: from the boundary it would reach the instance's boundary, which drops the overlay mid-exit and calls `onError` again. Outside a managed overlay the error goes up to the app's boundary.
- **A close before the reveal (2026-12-03).** A part whose overlay starts closing before it is revealed keeps the skeleton until the instance is removed, and a heavy part already on screen stays through the exit. Without this, a form whose code landed 8–13 ms after an Escape (measured in Chromium) appeared in the closing drawer at full opacity and faded out with it. The reveal hold does it: after the heavy part, inside its Suspense boundary, a sentinel sets a `revealed` flag from a layout effect when the part commits, and a hold throws a promise that never settles, pinned per mount, while the instance is closing and the flag is unset. The heavy part renders first, so a failed load still throws into the part's boundary, the only reporter. A report from the load promise instead would race React's retry: a close between the rejection and the retry would lose the report or double it. As built, react-dom 19 holds a retry's commit, a failed one included, until 300 ms after the fallback appeared, so an exit that ends first removed the instance before the boundary's `componentDidCatch` ran, and the failure went unreported (a dismissal 53–167 ms after a cold click, then a stale chunk). The part therefore records each failed lazy's error, and a mount that goes without having reported reports it from a passive cleanup, once; StrictMode's replay runs while the load is still pending. A render error in that window is not known to the part: the next open renders the same code and reports it.
- **Rules the docs carry.** The title, the description and any `data-autofocus` stay in the shell: zag links the first two and picks the initial focus once, a frame after open, which a cold open's heavy part misses and a warm open's does not. Guard state lives in the shell (the dirty flag, and the save the guard runs, which the form's own save button runs too): a form library's instance sits there, and a heavy part that owns its field state reports dirtiness from its handlers. The skeleton matches the heavy part's height. The shell is inserted a microtask or two after `open()`, so the double-click rule covers only calls in the same task. Since 2026-12-03 a framed panel guards itself with `useOverlayGuard`, so its guard state no longer lives in a shell.
- **Rejected: swapping the root.** A manager-level skeleton that is a root of its own, `defineOverlay(load, { skeleton })` swapped for the overlay's root when the code arrives: the enter animation plays twice, focus return races zag's timers, the stacking order flips at the swap, and Drawer and Dialog would need a public `skipEnterAnimation` prop. The 2026-11-30 research confirmed it: with the swap, focus sat on `body` for 8–11 ms, an Escape in that window closed the drawer with focus lost, and the dialog node was replaced. It stays rejected; a frame keeps one root instead.
- **A frame and a skeleton (2026-12-03).** `defineOverlay(load, { frame, skeleton })` keeps one real root for the instance's whole life, with everything inside its content lazy behind the skeleton. The research (three spikes measured frame by frame in Chromium) and the full design are in `docs/superpowers/specs/2026-12-03-whole-overlay-skeleton-design.md`.
  - **Shape.** The frame and the skeleton are eager and ship with the opener; both receive the overlay's props, the payload and `controller`. The frame renders the one root, spreads `controller.rootProps` onto it, declares the root's props once and renders `children` inside `DialogContent` or `DrawerContent`. The skeleton, usually `DrawerSkeleton` or `DialogSkeleton`, renders the panel's title and description as text, so the dialog is named from the first frame and the header does not change at the swap. The loaded panel renders the header, body and footer.
  - **Machinery.** The panel loads through `lazyOverlayBody`'s machinery with the skeleton as the fallback: one `React.lazy` per definition, replaced after a failed load; a synchronous thenable once loaded, so a warm open renders the panel in its first commit; the lazy pinned per mount; the `Loading` status; the reveal hold. The skeleton fallback sits outside the panel's error boundary, so a skeleton that throws goes to the instance's boundary, as any render error, and is never rendered again by the panel's boundary.
  - **Focus handoff.** Nothing in the skeleton is tabbable, so zag's trap focuses the content, and it applies the initial focus only once. When the panel is revealed and `document.activeElement` is still that content, focus moves where a warm open puts it: `getInitialFocus({ root: content })` from `@zag-js/dom-query` (a direct dependency pinned to 1.43.3), focused with `preventScroll`, and `select()` for an input, as the trap does. As built, it runs for framed panels only, so a hand split keeps its focus, and a `data-autofocus` element that cannot take focus, such as a disabled field, gives way to the first tabbable one, where the trap puts a warm open. The content is found through the DOM, `closest('[role=dialog],[role=alertdialog]')` from the status node, never through a Drawer context. Focus the user moved stays where it is.
  - **Development warnings,** about a frame after the skeleton mounts: a skeleton outside any dialog content, and a dialog whose `aria-labelledby` does not resolve. A panel that renders its own root is not detected.
  - **The header-first variant.** A frame may also render the header, with a skeleton for the body and footer only: the hand split without a shell module. A cold open focuses the frame's ×, and a `data-autofocus` in the panel is not honoured.
  - **Data.** No new API. A panel that starts its own query starts it only when it commits, at least 300 ms after the skeleton appears, so the docs start the data in the frame (`usePrefetchQuery`) or in the opener, and the panel reads it without suspending: a read that suspends would close the overlay through the panel's boundary on a data error. This replaces the hand split's rule that the shell fetches.
  - **When to frame.** Heavy overlays only. A framed cold open keeps its skeleton at least 300 ms on React 19, so small confirms stay whole and preload on hover, focus or menu open. React 18, the canvas, shows the panel as soon as its code arrives: react-dom 18.3 throttles only a reveal that leaves another boundary suspended.
  - **Naming.** The framed component's `displayName` becomes `OverlayFrame(<panel>)` once the panel has loaded, so the store's removal-fallback warning names the overlay.

### Provider placement and context

- **One provider per app, and one per remote.** Mount `OverlayProvider` in the root route component, wrapping everything that component renders, not only `<Outlet/>`. For example, deployment-management renders its RemoteShell, nav panel and breadcrumb outside `<Outlet/>`. Code outside `RouterProvider` must not call `useOverlay`. Per-instance error boundaries keep render errors local. An error thrown while an overlay unmounts (an effect cleanup, a ref callback) reaches the nearest error boundary above `OverlayProvider`, so keep one there, such as the root route's `errorComponent`. A throw from `onError` reaches it too on an overlay's render error, a framed overlay's frame or skeleton included; on a load, payload or `close()` error, a split overlay's failed heavy part, a framed overlay's failed panel, or a `useOverlayGuard` `confirm` error (both 2026-12-03), it goes to `reportError`, so `open()` never throws or rejects.
- **Whose context overlays see.** Overlays see the provider's context (QueryClient, router, SDK, app-root providers), not the opener's. Page-level data travels in the payload, and live data is fetched by id inside the overlay.
- **Nested providers.** `useOverlay` uses the nearest provider. Overlays render inside their provider, so an overlay that opens another overlay stacks it in the same provider.
- **MF fall-through.** Under `sharedDesignSystem`, a remote's React tree sits inside the host's tree (or its embedder's), and it resolves the same `/OverlayManager` module whenever the DS versions match (constraint 13). A remote with no provider of its own, or remote code outside its provider, therefore silently uses the outer app's provider and its contexts: QueryClient, router and remote-root providers. `useOverlay` throws its "no provider" error only when no provider of the same DS version sits above the call. The placement rule is therefore a hard adoption requirement, not a convenience. The guard was a follow-up and is now built:
- **`OverlayScope` (built 2026-11-30).** A context reset exported from `/OverlayManager` that renders no DOM. The embedder (the host, or a remote that embeds another) wraps each embedded remote's mount point in it, from its own DS import, so a remote that shares the module sees no provider above it. Below it, `useOverlay` throws until the remote mounts its own `OverlayProvider`; that provider reports to `reportError`, not to the host's `onError`; and a `useOverlay` directly below it does not count as inside the host's managed overlay, so it does not preload (inside the remote's own managed overlays it does). Without a scope the fall-through above remains. It does not go inside `@wallarm/sdk`: that root barrel is DS-free, and its copy would resolve the host's DS version.
- **One store per provider instance.** Stories and tests are isolated. StrictMode's simulated unmount and remount must not leave the provider with a disposed store, but a real unmount marks the store disposed (see the settle table).

### Navigation

- **The prop.** `closeOnChange?: string | number | boolean | null | undefined`. It is a primitive key, so a fresh object literal cannot close everything on each render. As built since 2026-11-30, `closeOnChange?: OverlayCloseKey | null | undefined`, where `OverlayCloseKey` is `string | number` (see Types).
- **What closes.** When the key changes, every instance created before the change settles with `undefined`. Open instances close with their exit animation, and instances still loading are never inserted. Instances opened after the change are left alone.
- **When the sweep runs.** It runs in the provider's layout effect and compares against the last committed key held in the store, so StrictMode's effect replay does not sweep. All layout effects run before passive effects, so an overlay that the new page opens from a mount `useEffect` in the same commit survives. Only an `open()` that runs in that same commit before the provider's layout effect is swept: from a descendant's layout effect, a ref callback or `componentDidMount`. Document this.
- **Choosing the key.** That is the consumer's job: pick a key that changes when the new page commits. On TanStack Router, `location` changes when navigation starts, while page A is still on screen and clickable. A key derived from the committed matches changes in the same commit as the page swap; check it in a browser. To also close on a tenant switch, as `usePendingDrawerRequest` does, include the org id in the key: `` `${orgId}:${path}` ``.
- **Without the prop**, overlays stay open across navigation.

### Close guards

- User dismissal goes through `rootProps.onOpenChange(false)`. Existing patterns therefore keep working inside managed overlays: ignoring close while a request is pending, and an unsaved-changes guard that intercepts `onOpenChange(false)`.
- A `closeOnChange` change and a provider unmount force the close and cannot be vetoed. That is the same as today, where navigation unmounts the page; the guideline already leaves route changes to the router's blocker.
- **`useOverlayGuard({ block, confirm })` (2026-12-03)** guards user dismissal from any component inside the overlay, without rendering or wrapping the root, so a framed panel, which renders no root, can guard its form. It is the recommended guard for every managed overlay; the `onOpenChange` override still works.
  - **What it guards.** The instance's `rootProps.onOpenChange(false)`: every Escape, outside press, ×, `DialogClose` and `DrawerClose`, and a call from the overlay's own code. `controller.close()`, a `closeOnChange` change, a provider unmount and a render error bypass it.
  - **Behaviour.** With `block: false`, or no guard, a dismissal closes as before. With `block: true` and no `confirm`, it is ignored, for example while a request is pending. With `confirm`, `confirm()` runs: `true` closes, so `open()` resolves `undefined`, and `false` keeps the overlay open. One confirm runs at a time, and the dismissals that come meanwhile are ignored, which replaces the hand-written `guarding` flag. It runs as `new Promise(resolve => resolve(confirm())).then(onOk, onError)`, never `try/finally`, for React Compiler.
  - **Errors.** A `confirm` that throws or rejects keeps the overlay open and goes to the provider's `onError`; a throw from `onError` there goes to `reportError`, as on the store's other non-render paths.
  - **Registration.** The latest `block` and `confirm` apply: a layout effect writes them, and only the dismissal handler reads them. One guard per instance: the last one registered guards, a second active one warns in development, and a cleanup removes only its own. The hook reaches its instance only through a context that `OverlayScope` resets, so a remote below a scope cannot guard the host's overlay; there, or outside any managed overlay, it does nothing and warns in development.
  - **Hook or override, not both.** The override's leave branch calls `controller.rootProps.onOpenChange(false)`, which the hook's guard would block; an override that coexists with a hook would have to leave with `controller.close()`. The docs say to use one.
  - **Nested providers.** A nested provider keyed on the value that drives its drawer's `open` closes its overlays when that value changes, past any guard and with their exit, before zag's cascade reaches them. Without such a key, the drawer's close dismisses them (`keepOpenUnlessAncestorCloses`) through `onOpenChange(false)`, which the guard sees: one without `confirm` ignores it, one with `confirm` runs it over the closing drawer, and the overlay goes, unanswered and without its exit, when the nested provider unmounts (probed in jsdom with a real Drawer, Dialog and provider). The docs say to key the provider, with `closeOnChange={open ? 'open' : null}` for a drawer driven by a boolean.

### Nesting

- **What app-level overlays lose.** Managed overlays render as siblings in their provider and stack in the order they appear (open order, unless an earlier one's code is still loading) through zag's layer stack (constraint 6). Under the app-level provider they lose two things that React-nested overlays have: same-kind push-back, and cascade-dismiss when a lower overlay closes from outside.
- **When a lower overlay closes from outside:**
  - its root unmounts;
  - its controlled `open` flips, for example a router-owned detail drawer (`?user=`) on a Back press that changes only the search params. `closeOnChange` keyed on the path does not see this.

  `keepOpenUnlessAncestorCloses` then actively keeps the managed overlay open, because it has no ancestor ids. "Delete user?" would stay on screen over the list.
- **Rule: a nested provider.** A drawer that can close from outside, such as a router-owned detail drawer, and that opens managed overlays mounts its own `<OverlayProvider closeOnChange={entityId}>` inside its `DrawerContent`; so does a drawer that opens a managed `Drawer` and should scale back. The nested provider reports errors through the enclosing provider's `onError`. With that provider:
  - Overlays opened through it are React descendants of the drawer content, so cascade-dismiss and same-kind push-back work as they do today.
  - They drop when the content unmounts.
  - Switching entities (`?user=A` to `?user=B`) closes them.
  - The key is the raw value that drives the drawer's `open`, never a latched copy: cascade-dismiss reaches only overlays already on screen, so only the key change drops one whose code is still loading.
  - The definition is still shared with the list page's app-level provider, so the duplicated pair still collapses into one definition.
- **Where `useOverlay` is called.** The call must sit in a component rendered inside that nested provider, for example the actions menu in `DrawerHeader`. It must not sit in the drawer's top-level hook above `<Drawer>`: that call would resolve to the app provider and bring the problem back. Document this.
- **Recon.** The 16 core-frontend overlays written directly in a parent drawer's own file are all Drawer→Dialog, where push-back never applies, and at least 9 of them sit in router-owned drawers. One component deeper there are also Drawer→Drawer pairs, where push-back applies today: RoleDetailDrawer→PermissionUpsertDrawer, SsoProviderDetailDrawer→SsoRuleCreateDrawer and SsoRuleEditDrawer, PolicyDrawer→its edit drawers. Their outer drawers can close from outside, so the nested-provider rule keeps their push-back.
- **Future push-back.** Push-back for app-level managed overlays must not import Drawer-private contexts from `components/OverlayManager/` (constraint 8).

### Focus

- Unchanged from today. With no trigger, zag returns focus to the element that had focus when the trap activated. That is the clicked opener in Chrome, and the menu trigger when opened from a menu item. Safari does not focus a clicked button, so focus goes to the nearest focusable container around it, or `body` at the top level. When the opener has unmounted, focus goes to `body` at the top level; over another open Drawer or Dialog, that overlay's focus trap keeps it. The async load does not change this, because focus stays on the opener while the code loads.
- **A framed cold open (2026-12-03)** moves focus into the content at once: the frame's root opens within the click's task, and zag's trap focuses the content, since nothing in the skeleton is tabbable. When the panel arrives, the handoff moves focus where a warm open puts it (see Skeleton while loading). The trap still captured the opener, so focus return is unchanged.

### Integration in the DS

- **Files.** Everything lives in `components/OverlayManager/`: store, provider, hook, definition, error boundary, `lazyOverlayBody`, types, `index.ts`, stories, unit tests and e2e. Its shipped files import no DS component (`lazyOverlayBody` uses React, the test-id cascade and, since 2026-12-03, `@zag-js/dom-query`); its stories and tests do. The store and the code that reads it stay inside this folder (constraint 8), and no other DS module imports them.
- **React Compiler.**
  - The provider reads the store with `useSyncExternalStore`, following `components/CodeEditor/lib/portalRegistry.ts` and `PortalOutlet.tsx`.
  - Mutations happen only in handlers and effects.
  - No React 19-only APIs (constraint 12).
  - `pnpm compiler:audit` stays clean.
- **`displayName` and DOM.** The provider sets a `displayName` and renders no DOM of its own, so it has no `data-slot` (precedents: `PortalOutlet`, `DateFormatProvider`).
- **Test IDs.** The manager has none of its own; overlays set `data-testid` on their own root. Two instances of one definition can coexist: a reopen within the exit window, or stacking. Their ids would duplicate (`{id}--content`, `{id}--close` and so on). Add a managed-overlay row to `docs/test-id-pattern.md` and to the e2e rules: wait for the closing content to detach before reopening, or target the open instance.
- **Metrics contract.** Neutral. The manager renders consumer-composed overlays and adds no interactive targets. Wrapping `onOpenChange` composes with the consumer's handler and never replaces it.
- **Storybook.**
  - Stories go under `Overlay/OverlayManager` and start closed.
  - Mount the provider through `meta.decorators`, never in `packages/design-system/.storybook/preview.tsx`; the website and Claude Design compose stories without it. A story body cannot both mount the provider and call `useOverlay`, and the story rules forbid local wrapper components.
  - Story bodies call `useOverlay` with named handlers.
  - The example overlays and their `defineOverlay` calls live in `components/OverlayManager/stories/`. That folder is excluded from dist, from `.d.ts` emission and from the compiler audit.
  - Write the Overview page with `/storybook-docs`.
- **Docs for the overlay half.** Extracted story code shows only the opener: `useOverlay(X)` plus a relative import. So:
  - add `components/OverlayManager/docs/usage.md` with the full flow: provider in the root route, the definitions module, the overlay component, the opener and `preload()`. MCP serves it as `docs/usage`;
  - name `defineOverlay`, `useOverlay`, `OverlayProps` and the single root-route provider in `parameters.docs.description.component`, which both MCP and the website render;
  - put the same full flow as a plain `tsx` fence in the confirmation-dialogs guideline, outside `## Examples`. The website renders guideline pages, but not `components/OverlayManager/docs/usage.md`.
- **Guidelines** (served to agents through MCP).
  - `guidelines/foundations/layering.md`: add an exception for managed overlays to "Depth comes from the React tree".
  - `guidelines/patterns/confirmation-dialogs.md`: add the managed alternative to "Use one controlled `open` state per dialog", the nested-provider rule for drawers, and the `tsx` fence.
  - `guidelines/rules.md` wrong → right list: "OverlayProvider, useOverlay from the root → `@wallarm-org/design-system/OverlayManager`".
- **MCP.** Add aliases in `packages/mcp/src/tools/search-component.ts`. A search for "overlay" ranks the existing `Overlay` backdrop first, and the alias "modal manager" would tie with Dialog. Choose aliases with that in mind, and keep `budget.test.ts` passing.
- **gen-ui.** Add an `excluded` decision in `packages/gen-ui/src/tests/coverage.test.ts`, with a provider-style reason.
- **Claude Design.** Omit the OverlayManager guide and previews, with a reason: a hook-only, app-level API; on a canvas, render Dialog or Drawer with `open`. Canvas scripts cannot run hooks, and the manager has no non-hook path. Its code still ships in the canvas bundle (constraint 12).
- **Website.** The page is generated in the Overlay category from the stories.
- **Migrator.** None needed, since the change is additive. The commit is `feat(overlay-manager): …`, a minor bump.

### Testing

**Unit (Rstest, jsdom):**

- Settle and removal:
  - every row of the settle table;
  - removal on `onExitComplete`, asserting it was not the timer, and removal on the fallback;
  - an unchanged payload while closing;
  - replace-while-loading;
  - a loader failure followed by a retry, with `onError` called;
  - a render error: `onError` is called, the instance is removed, and the other instances are untouched;
  - an overlay that suspends above its root (a `React.lazy` result, `use()`) under an outer `<Suspense>`: the outer fallback never appears;
  - `open()` after the provider has unmounted.
- `closeOnChange`:
  - a loading instance is never inserted;
  - an overlay opened in the new page's mount effect survives;
  - StrictMode's effect replay does not sweep.
- Providers:
  - nested-provider resolution, including a pinned MF fall-through case: a subtree without its own provider resolves to the outer one;
  - a controlled Drawer with a nested provider in `DrawerContent`: flipping its `open` closes the managed Dialog and settles `undefined`. With an app-level provider the Dialog stays open; this is the documented negative case;
  - `useOverlay` outside any provider throws.
- StrictMode around the provider with a real DS Dialog and Drawer: focus trap, scroll lock and aria-hidden are cleaned up.
- Types: a `@ts-expect-error` fixture for misuse, and a declaration-emit fixture with a module that exports a definition whose props interface is not exported.

**E2E (Playwright, in CI):**

- opening from a button and from a DropdownMenu item;
- Escape closes;
- the exit animation plays;
- two overlays stack;
- an unsaved-changes guard works inside a managed Drawer;
- a detail drawer with a nested provider opens a confirm, and Back closes both.

Screenshots follow the e2e rules.

## Decisions

Made by the user:

- Scope: in-memory overlays inside one app. Not URL-driven drawers, not cross-MF opening.
- Approach: one provider per app, store-free definitions, and `useOverlay`.
- `onExitComplete` ships first, as a separate branch and PR, committed as `feat`.

Made by the designer (Claude), open to override:

- The folder and subpath are `OverlayManager`. `OverlayProvider` wraps the app, and it is not exported from the root barrel.
- The injected prop is `controller` (`{ rootProps, close }`); the name `overlay` would clash with Drawer's backdrop prop.
- `open()` never rejects. Loader and render errors go to `onError` and resolve `undefined`.
- The promise resolves when closing starts, not after the exit.
- Every `open()` creates a new instance; a second open of the same definition replaces the first only until the store has inserted it. A framed instance is inserted within the click's task, so the double click on a cold framed Drawer opener dismisses the drawer; that is documented, not fixed (2026-12-03).
- Each instance gets its own Suspense and error boundary.
- The manager shows nothing while a definition's code loads; `preload()` covers heavy overlays, and since 2026-11-27 a heavy overlay can split itself with `lazyOverlayBody` to show its header and a skeleton at once. Since 2026-12-03 a definition can declare a frame and a skeleton instead, which open at once as the overlay's one root.
- `closeOnChange` is a primitive key. It sweeps everything created before the change, including loads, and runs as a layout effect.
- Router-owned drawers use a nested provider inside `DrawerContent` instead of a new `closeWithOpener` option.
- A missing provider in a nested MF app is handled by a documented hard rule now; the `OverlayScope` guard is a follow-up. (Built 2026-11-30, below.)
- Claude Design omits the manager's guide; gen-ui excludes it.

Made by the designer (Claude), 2026-11-30, in the API polish the user asked for before the first stable release:

- `closeOnChange` takes `string | number`: a bare `<OverlayProvider closeOnChange>` passed `true`, a key that never changes, and compiled. `null` still means no key, as core-frontend types a cleared id.
- The `'~types'` brand is required, so a `{ preload }` object (a mock, a lazy body part) is not a definition; it stays a string key, not a `unique symbol`, so two DS copies under Module Federation accept each other's definitions.
- The component check sits on the loader's return type, after inference, so tsc prints the rule instead of an argument count, and inference does not change.
- Contract slips warn in development instead of throwing: each one still works (a stalled exit animation also ends at the fallback, a class payload still opens), and a throw would turn it into a crash.
- A promise passed to `close()` is followed and never rejects `open()`, which keeps "`open()` never rejects" unconditional. For the same reason, an `onError` that throws on a load, payload or `close()` error goes to `reportError`. So does one that throws on a split overlay's failed heavy part: from the part's boundary it would reach the instance's boundary, drop the overlay mid-exit and call `onError` again. Since 2026-12-03 so does one that throws on a framed overlay's failed panel, for the same reason, or on a `useOverlayGuard` `confirm` error. A throw on an overlay's own render error still reaches the error boundary above the provider.
- `close` is a method, so that a guard hook shared by overlays with different results can take `OverlayController<unknown>`; method bivariance lets such a hook pass a wrong result, which the docs avoid by having it close without one.
- An erased definition does not open: `OverlayDefinition<unknown, unknown>` stays the type for helpers that only preload.
- Automatic preload only inside managed overlays: there the gap is certain (an Escape closes the outer overlay while the inner code loads), while a preload on every opener's mount would load code for overlays nobody opens.
- `OverlayScope` instead of detection: a remote that shares the module also shares the context object, so a provider cannot tell the remote's subtree from the host's own; the embedder marks the boundary.
- `lazyOverlayBody` takes the skeleton as an option, not as a prop of the part: the part then takes exactly the body's props, so it needs no check for a body prop named `fallback`, and the skeleton sits next to the part's definition. The cost: the skeleton is one element for every open, so a body whose shape follows its props needs a skeleton that reads a context the shell sets, one part per shape, or no split.
- The part stays private to its shell's module, and openers preload only the definition: after a failed load the next open mounts a fresh lazy and loads the part again behind the skeleton, so an opener has no reason to import the part.

Made by the user, 2026-12-03:

- The whole-overlay skeleton keeps one real root for the instance's whole life, with everything inside its content lazy (approach B). A swapped root and a placeholder that is not a dialog were rejected on the research.

Made by the designer (Claude), 2026-12-03, open to override (the design doc gives the reasons):

- The full scope at once: `frame` and `skeleton`, `useOverlayGuard`, `DrawerSkeleton` and `DialogSkeleton`. Without the hook, a fully lazy panel could not guard its form.
- The skeleton's header shows the real title and description as text, not bars: the name must be text from the first frame, and a bar changed the header's height at the swap.
- The guard is `{ block, confirm }`, with one confirm at a time and one guard per instance; a confirm error goes to `onError`, and an `onError` throw there to `reportError`. Hook or override, not both.
- Data loading gets no new API: the docs start the panel's data in the frame or the opener.
- Frames are for heavy overlays only; small confirms stay whole and preload.
- The focus handoff reuses zag's `getInitialFocus` through a pinned `@zag-js/dom-query`.
- The skeleton's × works by mouse only: it has `tabIndex={-1}`, and keyboard users press Escape.

## Left to the builder

- Exact names, the removal fallback and its timer, the store's shape, the file split and the test layout.
- Whether to add a dev warning for definitions created during render.
- The wording of the guideline changes, and whether to add a new pattern page.

## Follow-ups (not v1)

- **Focus return.** See the open finding in `docs/storybook-docs-findings.md`. Do not capture `document.activeElement` in `open()`: from a menu item it is the menu's content, which unmounts, and a `finalFocusEl` would override zag's own return to the trigger. Pass the menu trigger instead, through a `finalFocusEl` passthrough on Drawer.
- **Push-back** for app-level managed overlays.
- **An override for the hidden `Loading` label**, when an app localizes.
- **Opening from outside React**, through an explicit manager object.

Deferred in the 2026-11-30 API polish:

- **`controller.track(work)` and `controller.pending`.** In-flight work that blocks dismissal and settles `open()` with its outcome on every ending, so a payload callback (`onConfirm`) can own the mutation.
- **`defineOverlay(load, { replace: true })`.** A second `open()` that replaces an open instance of the definition, not only one still loading.
- **`OverlayTestProvider`.** Answers `open()` with a test-supplied result without loading or rendering the overlay, for opener tests.
- **An exported `OverlayOpener` type.** Names the `open` function of a definition, for helpers such as column builders that take an opener.

## Adoption notes (outside this work)

- **core-frontend.**
  - Mount the provider in every app's root route: the host and each remote.
  - Add it to the remote template (`packages/boilerplates/remote-template/apps/remote-template-app`).
  - Add the OverlayManager context to the release gates in `docs/design-system-loading.md`.
  - Rollout hazard: the host pilots first. Until a remote mounts its own provider, any `useOverlay` that the remote or a library inside it adopts falls through to the host's provider. Wrapping each remote mount in `OverlayScope` (2026-11-30) turns that into the "no provider" error.
- **Pilot.** The host's IAM `XxxDialogs` containers and the duplicated confirm-dialog pairs. The drawer half of each pair uses a nested provider.
- **Libraries.**
  - The HostAction adapter is `async req => (await open(req)) ?? false`.
  - `@wallarm/ip-acl` and `@wallarm/rules-drawers` declare the DS peer as `^3.0.0 || ^4.3.4`. To adopt the manager they must narrow it, or keep their own hooks.
  - The library's own providers must sit above the app's `OverlayProvider`.
- **The legacy console** (DS 2.7.1) cannot adopt the manager without a DS upgrade.
