import type { ComponentType, ReactNode } from 'react';

/** Spread onto the overlay's single `Dialog` or `Drawer` root. */
export interface OverlayRootProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExitComplete: () => void;
}

/**
 * The `controller` prop of an overlay. `OverlayController<unknown>` takes any overlay's
 * controller, such as in a guard hook shared by overlays with different results.
 */
export interface OverlayController<Result = void> {
  /** Spread onto the overlay's single root: `<Dialog {...controller.rootProps}>`. */
  rootProps: OverlayRootProps;
  /**
   * Closes the overlay; `open()` resolves with `result`. Await any work first: a promise is
   * followed, but the overlay closes at once, and its rejection resolves `undefined` and goes to
   * `onError`. A method, so that `OverlayController<unknown>` accepts every result type.
   */
  close(result?: Result): void;
}

export interface OverlayProps<Result = void> {
  /**
   * Passed by `OverlayProvider`, not by the caller of `open()`: spread its `rootProps` onto the
   * root, and call its `close` with the result.
   */
  controller: OverlayController<Result>;
}

/** What `useOverlayGuard` takes. */
export interface OverlayGuard {
  /** While true, a user dismissal does not close by itself. */
  block: boolean;
  /**
   * Called on a blocked dismissal, one at a time; resolving true closes, so `open()` resolves
   * `undefined`. A throw or rejection keeps the overlay open and goes to `onError`. Without it, a
   * blocked dismissal is ignored. Declares `undefined`, so that `confirm: saving ? undefined : ask`
   * compiles under `exactOptionalPropertyTypes`.
   */
  confirm?: (() => boolean | Promise<boolean>) | undefined;
}

type AllKeys<T> = T extends unknown ? keyof T : never;

/**
 * The payload `open()` takes: from the overlay's props type, or from its definition (`typeof X`).
 * A conditional type, so declaration emit expands it instead of naming the props interface, which
 * a library may not export (TS4023).
 */
export type OverlayPayload<T> =
  T extends OverlayDefinition<infer Payload, unknown>
    ? Payload
    : { [K in keyof T as K extends 'controller' ? never : K]: T[K] };

/** What `open()` resolves with besides `undefined`: from the props type, or from the definition. */
export type OverlayResult<T> =
  T extends OverlayDefinition<unknown, infer Result>
    ? Result
    : T extends OverlayProps<infer Result>
      ? Result
      : never;

/**
 * The arguments of `open()`. A payload erased to `unknown` (`OverlayDefinition<unknown, unknown>`)
 * has no keys left, so it takes a `never` payload instead of none; `any` keeps an optional one.
 */
export type OverlayOpenArgs<Payload> = unknown extends Payload
  ? 0 extends 1 & Payload
    ? [payload?: Payload]
    : [payload: never]
  : [AllKeys<Payload>] extends [never]
    ? []
    : {} extends Payload
      ? [payload?: Payload]
      : [payload: Payload];

/**
 * Internal: what defineOverlay requires of the loaded component besides ComponentType<Props>.
 * On the loader's return type, after Props is inferred, so tsc prints the rule itself.
 */
export type OverlayComponentCheck<Props> = [Props] extends [OverlayProps<never> & { key?: never }]
  ? { readonly _result?: 'return the component itself, never React.lazy' }
  : {
      readonly '~error': 'an overlay component takes OverlayProps<Result> (the controller prop) and no key prop';
    };

/** The props of a framed overlay's `frame`: the overlay's props, and the panel or its skeleton. */
export type OverlayFrameProps<Props> = Props & { children: ReactNode };

/**
 * The second argument of `defineOverlay`. `children` is the frame's slot, so a framed overlay's
 * props may not have one, in any member of a union.
 */
export type DefineOverlayOptions<Props> =
  'children' extends AllKeys<Props>
    ? { readonly '~error': 'a framed overlay reserves children for the frame' }
    : {
        /**
         * Eager. The overlay's one root and its content; spreads `controller.rootProps` onto the
         * root and renders `children` inside DialogContent or DrawerContent.
         */
        frame: ComponentType<OverlayFrameProps<Props>>;
        /** Eager. Rendered as the frame's `children` while the panel's code loads. */
        skeleton: ComponentType<Props>;
      };

/**
 * What `defineOverlay` returns: pass it to `useOverlay`. `OverlayDefinition<unknown, unknown>`
 * takes any definition but opens none: keep it for helpers that only preload.
 */
export interface OverlayDefinition<Payload, Result> {
  /**
   * Loads the overlay's code ahead of time. Never rejects: resolves once the code is in or once
   * the load fails (the next `open()` or `preload()` retries).
   */
  preload: () => Promise<void>;
  /**
   * A type-only brand, always `undefined` at runtime. Required, so that an object that merely
   * has `preload()` (a lazy body part, a hand-written mock) is not a definition. A string key,
   * not a `unique symbol`: two copies of the design system (Module Federation) must accept each
   * other's definitions.
   */
  readonly '~types': { readonly payload: Payload; readonly result: Result } | undefined;
}

/** A `closeOnChange` key: a string or number that changes when the page changes. */
export type OverlayCloseKey = string | number;

export interface OverlayProviderProps {
  children: ReactNode;
  /**
   * Closes every overlay opened before this value changed: a string or number that changes when
   * the page changes, such as the committed page key. No prop, `undefined` or `null` means not
   * keyed, and overlays stay open across navigation. Pass the key from the first render: a key
   * that goes from `undefined` to its first value counts as a change. An `open()` that runs in
   * that commit before this provider's layout effect (a descendant's layout effect, a ref
   * callback) is closed with the rest.
   */
  closeOnChange?: OverlayCloseKey | null | undefined;
  /**
   * Gets loader and render errors, a payload that throws when read, and a rejected promise passed
   * to `close()`; that overlay's `open()` resolves `undefined`. Defaults to the enclosing
   * provider's `onError`, and to `reportError` in the outermost one.
   */
  onError?: (error: unknown) => void;
}

/** Internal: what the provider renders. Not exported from index.ts. */
export type ErasedOverlayComponent = ComponentType<OverlayProps<unknown> & Record<string, unknown>>;
