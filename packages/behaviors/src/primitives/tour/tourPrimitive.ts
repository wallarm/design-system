import { DEV } from '#dev';

import { insideActiveTrap, trapFocus } from '../../behaviors/focus-and-keys/focusTrap';
import { createReturnFocus } from '../../behaviors/focus-and-keys/returnFocus';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import {
  autoPosition,
  type Placement,
  type PositionOptions,
  type ReferenceRect,
  resolvePlacement,
} from '../../behaviors/popups-and-layers/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mounted } from '../../kernel/mounted';
import type { ChangeDetails, Store } from '../../kernel/types';
import { contentUpdate, holdExit, presenceUpdate, stopExit, whileOpen } from '../overlay/overlay';
import { SPOTLIGHT_OFFSET, SPOTLIGHT_RADIUS, spotlightPath } from './spotlightPath';

/**
 * Why the tour closed; the kernel also reports `'started'` on open (the lab drops it).
 * @experimental
 */
export type TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found';
/** @experimental */
export type TourOpenReason =
  | 'imperative'
  | 'close-press'
  | 'action'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'anchor-hidden';
/** @experimental */
export type TourStepReason =
  | 'next-press'
  | 'previous-press'
  | 'list-navigation'
  | 'action'
  | 'imperative';
// Named *Change, not *Details: the kernel never exports a `TourStepDetails` (DS uses that name for the step config).
/** @stable */
export type TourOpenChange = ChangeDetails<TourOpenReason> & {
  status: TourStatus;
  step: string | null;
};
/**
 * `index` and `total` count every step in `steps`, wait steps included.
 * @experimental
 */
export type TourStepChange = ChangeDetails<TourStepReason> & { index: number; total: number };

/** @experimental */
export interface TourEffectArgs {
  /** Shows the step: until then the previous one stays on screen. */
  show(): void;
  next(): void;
  goto(id: string): void;
  dismiss(): void;
  target?: () => HTMLElement | null;
}

/** @stable */
export interface TourStepConfig {
  id: string;
  /** Default: `tooltip` with a target, else `dialog`. A `wait` step shows nothing. */
  type?: 'dialog' | 'tooltip' | 'wait';
  target?: () => HTMLElement | null;
  positioning?: Pick<PositionOptions, 'placement' | 'offset' | 'gutter' | 'flip'>;
  /** Default true for tooltip and dialog steps. */
  backdrop?: boolean;
  /** Runs when the step is entered; the returned cleanup runs when it is left. */
  effect?: (args: TourEffectArgs) => void | (() => void);
}

/** @stable */
export interface TourOptions {
  /** The steps in order, each with its id, type and target. */
  steps: readonly TourStepConfig[];
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the tour opens or closes; `details.reason` says why. */
  onOpenChange?: (open: boolean, details: TourOpenChange) => void;
  /** The current step id; pass it with `onStepChange` to control it. */
  step?: string | null;
  /** The step an open starts at, unless `start(id)` names one. Default: the first. */
  defaultStep?: string;
  /** Called when the current step changes; `details.reason` says why. */
  onStepChange?: (step: string | null, details: TourStepChange) => void;
  /** Default true. */
  closeOnInteractOutside?: boolean;
  /** Default true. */
  closeOnEscape?: boolean;
  /** Default true: ArrowRight / ArrowLeft move between steps. */
  keyboardNavigation?: boolean;
}

/**
 * `resolving`: waiting for the target (content hidden); `scrolling`: the 100 ms after
 * `scrollIntoView`; `waiting`: a wait step (nothing shown); `idle`: closed or no step.
 * @experimental
 */
export type TourPhase = 'idle' | 'resolving' | 'scrolling' | 'active' | 'waiting';
/** @stable */
export type TourState = {
  open: boolean;
  mounted: boolean;
  /** The backdrop is in the page: while a step shows, and after a close until its exit ends. */
  backdropMounted: boolean;
  step: string | null;
  phase: TourPhase;
  /** The title / description part is bound: the content references it. */
  labelled: boolean;
  described: boolean;
  /** Where the content sits: the computed placement on a tooltip step, else the asked one. */
  placement: Placement;
  keyboardNavigation: boolean;
};

/**
 * What a function action gets: each call reports reason `action`.
 * @experimental
 */
export interface TourActions {
  next(): void;
  previous(): void;
  dismiss(): void;
  skip(): void;
  goto(id: string): void;
}
/** @experimental */
export type TourAction =
  | 'next'
  | 'previous'
  | 'dismiss'
  | 'skip'
  | ((actions: TourActions) => void);

/** @stable */
export interface TourApi {
  /** Opens at `step`, else the controlled `step`, `defaultStep` or the first; a no-op while open. */
  start(step?: string): void;
  /** On the last step it closes with status `completed`. */
  next(reason?: TourStepReason, event?: Event): void;
  /** A no-op on the first step. */
  previous(reason?: TourStepReason, event?: Event): void;
  goto(id: string, reason?: TourStepReason): void;
  /** Status `completed` for an `action` on the last step, else `dismissed`. */
  dismiss(reason: TourOpenReason, event?: Event): void;
  /** Status `skipped`, reason `action`. */
  skip(event?: Event): void;
  /** The shown step with its type and backdrop defaults applied. */
  current(): TourStepConfig | null;
  /** The shown step's index in `steps`; -1 for none. */
  index(): number;
  /** The number of steps that show something (not `wait`). */
  effectiveTotal(): number;
  /** "N of M" over the non-wait steps. */
  progressText(): string;
  /** A step follows the shown one. */
  hasNext(): boolean;
  /** A step comes before the shown one. */
  hasPrevious(): boolean;
  /** The tour's layer while a step shows: the logical parent of an overlay opened inside it. */
  layer(): Layer | null;
  /** For the parts: each binds its element, and the returned cleanup unbinds it. */
  bindBackdrop(el: HTMLElement): () => void;
  /** Binds the spotlight part; the returned cleanup unbinds it. */
  bindSpotlight(el: HTMLElement): () => void;
  /** Binds the positioner part; the returned cleanup unbinds it. */
  bindPositioner(el: HTMLElement): () => void;
  /** Binds the content part; the returned cleanup unbinds it. */
  bindContent(el: HTMLElement): () => void;
}

const RESOLVE_TIMEOUT = 3000;

/** The target's viewport rect grown by the spotlight offset: the anchor and the inside ring. */
function grow(r: DOMRect) {
  const d = SPOTLIGHT_OFFSET;
  const [x, y, width, height] = [r.x - d, r.y - d, r.width + 2 * d, r.height + 2 * d];
  return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
}

// What `autoPosition` writes on the positioner: a dialog step after a tooltip step gets none of it.
const POSITION_STYLES = [
  'position',
  'isolation',
  'min-width',
  'width',
  'top',
  'left',
  'transform',
  'z-index',
  '--x',
  '--y',
  '--z-index',
  '--transform-origin',
  '--reference-width',
  '--reference-height',
  '--available-width',
  '--available-height',
];
function unposition(el: HTMLElement) {
  for (const key of POSITION_STYLES) el.style.removeProperty(key);
  el.removeAttribute('data-align');
}

const openState = (shown: boolean) => (shown ? 'open' : 'closed');
const isShown = (s: TourState) => s.open && (s.phase === 'scrolling' || s.phase === 'active');
const sideOf = (placement: Placement) => placement.split('-')[0];
// Zag: a step with no target sits at `center`, with no side.
const placed = (s: TourState, api: { current(): TourStepConfig | null }) =>
  api.current()?.target
    ? { 'data-placement': s.placement, 'data-side': sideOf(s.placement) }
    : { 'data-placement': 'center', 'data-side': undefined };

const SCROLL_SETTLE = 100;

/** The step with Zag's defaults: a target and no type is a tooltip, no target a dialog. */
function normalize(step: TourStepConfig): TourStepConfig {
  if (step.type === 'wait') return step;
  const type = step.type ?? (step.target ? 'tooltip' : 'dialog');
  return { ...step, type, backdrop: step.backdrop ?? true };
}

function validate(steps: readonly TourStepConfig[]) {
  const ids = new Set<string>();
  for (const step of steps) {
    if (ids.has(step.id)) throw new Error(`[tour] Duplicate step id: ${step.id}`);
    if (!step.target && !step.type) {
      throw new Error(`[tour] Step ${step.id} has no target or type: give it one of them.`);
    }
    ids.add(step.id);
  }
}

/**
 * Tour: a guided walk through steps that point at elements on the page, as dialogs or tooltips,
 * with a backdrop and a spotlight around the target.
 * @experimental
 */
export const tour = definePrimitive({
  name: 'tour',
  state: (options: TourOptions): TourState => {
    const open = options.open ?? options.defaultOpen ?? false;
    const step = options.step ?? (open ? (options.defaultStep ?? options.steps[0]?.id) : null);
    return {
      open,
      mounted: open,
      backdropMounted: open,
      step: step ?? null,
      phase: 'idle',
      labelled: false,
      described: false,
      placement: 'bottom',
      keyboardNavigation: options.keyboardNavigation ?? true,
    };
  },
  sync: options => ({ keyboardNavigation: options.keyboardNavigation ?? true }),
  controlled: ['open', 'step'],
  options: {
    steps: 'value',
    closeOnInteractOutside: 'boolean',
    closeOnEscape: 'boolean',
    keyboardNavigation: 'boolean',
    open: 'boolean',
    step: 'string',
  },
  api: (ctx): TourApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    const steps = () => ctx.options().steps;
    const indexOf = (id: string | null) => steps().findIndex(step => step.id === id);
    const isLast = (index: number) => index === steps().length - 1;

    let running = false;
    // The step the phase was last routed for; undefined forces the next route.
    let routed: string | null | undefined;
    // The step whose effect ran, and that effect's cleanup.
    let effect: { step: string; cleanup?: () => void } | null = null;
    let stopPhase: (() => void) | null = null;
    let unmark: (() => void) | null = null;
    // The step a `start(id)` asked for, read when the open lands.
    let starting: string | undefined;
    // What was focused at start: a tour has no trigger.
    let before: Element | null = null;
    const returns = createReturnFocus({
      trigger: () => (before instanceof HTMLElement ? before : null),
      content: () => content,
    });
    const handOver = holdExit(store);

    const cleanEffect = () => {
      const current = effect;
      effect = null;
      current?.cleanup?.();
    };
    const clearPhase = () => {
      stopPhase?.();
      stopPhase = null;
      unmark?.();
      unmark = null;
    };

    const close = (reason: TourOpenReason, status: TourStatus, event?: Event) => {
      if (!store.get().open) return false;
      const details = { reason, event, status, step: store.get().step };
      return change('open', false, details);
    };

    const commit = (id: string, index: number, reason: TourStepReason, event?: Event) => {
      const details = { reason, event, index, total: steps().length };
      return change('step', id, details);
    };

    // Leaves the shown step for `index`: an effect step runs its effect first and shows on `show()`.
    const transition = (index: number, reason: TourStepReason, event?: Event) => {
      const step = steps()[index];
      if (!running || !step) return;
      if (step.id === store.get().step) {
        // Back to the shown step: drop an effect still waiting to show another one.
        if (effect && effect.step !== step.id) cleanEffect();
        return;
      }
      if (!step.effect) {
        commit(step.id, index, reason, event);
        return;
      }
      cleanEffect();
      const own: { step: string; cleanup?: () => void } = { step: step.id };
      const live = () => running && effect === own;
      const args: TourEffectArgs = {
        show: () => {
          if (live() && !commit(step.id, index, reason, event)) cleanEffect();
        },
        next: () => {
          if (!live()) return;
          if (isLast(index)) close('imperative', 'completed');
          else transition(index + 1, 'imperative');
        },
        goto: id => {
          if (live()) goto(id, 'imperative');
        },
        dismiss: () => {
          if (live()) close('imperative', 'dismissed');
        },
        target: step.target,
      };
      effect = own;
      try {
        const cleanup = step.effect(args);
        // The effect may have left its step (or stopped the tour) before it returned: clean up now.
        if (cleanup && effect !== own) cleanup();
        else if (cleanup) own.cleanup = cleanup;
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: Zag logs a throwing effect and stops the transition
        console.error(error);
        if (effect === own) effect = null;
        return;
      }
      if (step.type === 'wait') args.show();
    };

    const goto = (id: string, reason: TourStepReason = 'imperative') => {
      const index = indexOf(id);
      if (index === -1) {
        // biome-ignore lint/suspicious/noConsole: dev-only misuse warning
        if (DEV) console.warn(`[tour] Step "${id}" not found`);
        return;
      }
      transition(index, reason);
    };

    const show = (el: HTMLElement) => {
      el.setAttribute('data-tour-highlighted', '');
      unmark = () => el.removeAttribute('data-tour-highlighted');
      el.scrollIntoView?.({ behavior: 'instant', block: 'nearest', inline: 'nearest' });
      store.set({ phase: 'scrolling' });
      const timer = setTimeout(() => store.set({ phase: 'active' }), SCROLL_SETTLE);
      stopPhase = () => clearTimeout(timer);
    };

    const resolve = (target: () => HTMLElement | null) => {
      store.set({ phase: 'resolving' });
      const observer = new MutationObserver(() => {
        const el = target();
        if (!el) return;
        clearPhase();
        show(el);
      });
      observer.observe(document, { childList: true, subtree: true, characterData: true });
      const timer = setTimeout(() => {
        // Nothing to show: the close stands even when canceled (`anchor-hidden` is a notification).
        const accepted = close('anchor-hidden', 'not-found');
        if (!accepted && store.get().open && ctx.options().open === undefined) {
          store.set({ open: false });
        }
        stop();
      }, RESOLVE_TIMEOUT);
      stopPhase = () => {
        observer.disconnect();
        clearTimeout(timer);
      };
    };

    const stop = () => {
      running = false;
      routed = undefined;
      clearPhase();
      cleanEffect();
      store.set({ phase: 'idle' });
    };

    const begin = () => {
      const options = ctx.options();
      if (DEV) validate(options.steps);
      const first = starting ?? options.step ?? options.defaultStep ?? options.steps[0]?.id;
      starting = undefined;
      running = true;
      routed = undefined;
      store.set({ mounted: true });
      // A reopen restarts: drop the stored step silently, so the first step is a change again.
      if (options.step === undefined) store.set({ step: null });
      const index = indexOf(first ?? null);
      if (index !== -1) transition(index, 'imperative');
    };

    let wasOpen = false;
    // Puts the phase in line with the stored open and step. Only an open edge (re)starts the tour,
    // so a controlled tour stopped by `anchor-hidden` stays stopped until the parent closes it.
    const route = () => {
      const { open, step } = store.get();
      if (open !== wasOpen) {
        wasOpen = open;
        if (!open) {
          // A card that showed stays for its exit (`contentUpdate`); one that never showed (a
          // target resolving, a wait step) has nothing to animate and leaves now.
          const leaving = isShown({ ...store.get(), open: true });
          if (running) stop();
          if (!leaving) store.set({ mounted: false });
          return;
        }
        begin();
      }
      if (!open || !running || store.get().step !== step || step === routed) return;
      routed = step;
      clearPhase();
      if (effect && effect.step !== step) cleanEffect();
      const config = step === null ? undefined : steps()[indexOf(step)];
      if (!config) {
        store.set({ phase: 'idle' });
        return;
      }
      if (config.type === 'wait') store.set({ phase: 'waiting' });
      else if (!config.target) store.set({ phase: 'active' });
      else {
        const el = config.target();
        if (el) show(el);
        else resolve(config.target);
      }
    };

    ctx.onConnect(() => {
      const unsubscribe = store.subscribe(route);
      // A tour open at mount shows its stored step without a step change, unless that step has an
      // effect: then, as on a start, the effect runs and the step shows on its `show()` (uncontrolled
      // step only; a controlled one is the parent's to show).
      // A reconnect (StrictMode) finds the step a first connect deferred as null: derive it again.
      wasOpen = store.get().open;
      const options = ctx.options();
      const stored = store.get().step;
      const id =
        stored ??
        (wasOpen && options.step === undefined ? (options.defaultStep ?? steps()[0]?.id) : null);
      const first = steps()[indexOf(id ?? null)];
      const deferred = wasOpen && !!first?.effect && options.step === undefined;
      if (wasOpen) {
        if (DEV) validate(steps());
        running = true;
        routed = undefined;
      }
      if (deferred) store.set({ step: null });
      route();
      if (deferred && first) transition(indexOf(first.id), 'imperative');
      return () => {
        unsubscribe();
        if (running) stop();
      };
    });

    const current = () => {
      const step = steps()[indexOf(store.get().step)];
      return step ? normalize(step) : null;
    };
    const dismiss = (reason: TourOpenReason, event?: Event) => {
      const last = isLast(indexOf(store.get().step));
      close(reason, reason === 'action' && last ? 'completed' : 'dismissed', event);
    };

    // The view: while a step shows, a layer, a focus trap over the content and the target, the
    // tooltip positioning, and the spotlight and clip-path geometry (R159, R160).
    let content: HTMLElement | null = null;
    let backdrop: HTMLElement | null = null;
    let spotlight: HTMLElement | null = null;
    let positioner: HTMLElement | null = null;
    let layer: Layer | null = null;
    // floating-ui's reference rect of the grown target (document coordinates for a body portal).
    let rect: ReferenceRect | null = null;
    let view: { step: string | null; stop: () => void } | null = null;
    const target = () => current()?.target?.() ?? null;

    const paint = () => {
      if (spotlight && rect) {
        const { x, y, width, height } = rect;
        const box = { left: x, top: y, width, height };
        for (const [key, value] of Object.entries(box)) {
          spotlight.style.setProperty(key, `${value}px`);
        }
      }
      if (!backdrop) return;
      const el = target();
      if (rect && el && current()?.type === 'tooltip') {
        // O5: the backdrop is fixed, so its hole is the grown target in viewport coordinates
        // (Zag's absolute backdrop in document coordinates covered only the first viewport).
        const win = backdrop.ownerDocument.defaultView ?? window;
        const size = {
          width: win.visualViewport?.width ?? win.innerWidth,
          height: win.visualViewport?.height ?? win.innerHeight,
        };
        const path = spotlightPath(grow(el.getBoundingClientRect()), size, SPOTLIGHT_RADIUS);
        backdrop.style.setProperty('clip-path', `path("${path}")`);
      } else backdrop.style.removeProperty('clip-path');
    };

    // One step's trap and positioning; rebuilt per step, as Zag re-enters its state.
    const showStep = (box: HTMLElement) => {
      const step = current();
      const el = step?.target?.() ?? null;
      const untrap = trapFocus(() => [box, el], { contains: node => !!layer?.contains(node) });
      rect = null;
      const rtl = getComputedStyle(box).direction === 'rtl';
      store.set({ placement: resolvePlacement(step?.positioning?.placement ?? 'bottom', rtl) });
      let unplace = (): void => undefined;
      if (step?.type === 'tooltip' && el && positioner) {
        const floating = positioner;
        const reference = {
          contextElement: el,
          getBoundingClientRect: () => grow(el.getBoundingClientRect()),
        };
        const stop = autoPosition(reference, floating, {
          placement: 'bottom',
          gutter: 10,
          ...step.positioning,
          onUpdate: info => {
            rect = info.reference;
            store.set({ placement: info.placement });
            paint();
          },
        });
        unplace = () => {
          stop();
          // A close keeps the card where it was for its exit; the positioner leaves with it.
          if (store.get().open) unposition(floating);
        };
      } else if (positioner) unposition(positioner);
      paint();
      const win = box.ownerDocument.defaultView ?? window;
      const viewport = win.visualViewport ?? win;
      viewport.addEventListener('resize', paint);
      // Any scroll moves the target in the viewport: the fixed backdrop's hole follows it.
      win.addEventListener('scroll', paint, { capture: true, passive: true });
      return () => {
        untrap();
        unplace();
        viewport.removeEventListener('resize', paint);
        win.removeEventListener('scroll', paint, { capture: true });
      };
    };
    const hideStep = () => {
      const shown = view;
      view = null;
      shown?.stop();
    };

    let unreturn: (() => void) | undefined;
    const dropLayer = () => {
      layer?.remove();
      layer = null;
      unreturn?.();
      unreturn = undefined;
    };
    const refresh = () => {
      const state = store.get();
      // A part hidden while no step shows ended its "exit" at once: back in the page as one shows.
      if (isShown(state) && !(state.backdropMounted && state.mounted)) {
        store.set({ backdropMounted: true, mounted: true });
      }
      if (!isShown(state) || !content) {
        hideStep();
        dropLayer();
        return;
      }
      // Page-level: no logical parent, so no parent-close ever reaches it (R159).
      layer ??= pushLayer({
        preset: 'dialog',
        owner: 'tour',
        element: content,
        parent: null,
        modal: () => false,
        inside: () => {
          const el = target();
          return el ? [el] : [];
        },
        insideRect: () => {
          const el = target();
          return el ? grow(el.getBoundingClientRect()) : null;
        },
        styleTargets: () => [backdrop, positioner, spotlight],
        dismissOnEscape: () => ctx.options().closeOnEscape ?? true,
        dismissOnOutsidePress: () => ctx.options().closeOnInteractOutside ?? true,
        dismissOnFocusOutside: () => ctx.options().closeOnInteractOutside ?? true,
        // No close watcher (`back`): not one of UI SDK's popups.
        onDismiss: (reason: Exclude<LayerDismissReason, 'back'>, event?: Event) => {
          if (reason !== 'parent-close') dismiss(reason, event);
        },
      });
      unreturn ??= returns.bind(layer);
      if (view?.step === state.step) return;
      hideStep();
      // Set before showing: `showStep` writes the store, which runs this again.
      const next = { step: state.step, stop: (): void => undefined };
      view = next;
      next.stop = showStep(content);
    };

    ctx.onConnect(() => {
      // Return focus (O8): to what was focused at start, after the close settles, only where focus
      // is safe to take over (Zag `restoreFocus`), visibly after the keyboard.
      const stopFocus = whileOpen(store, () => {
        const doc = content?.ownerDocument ?? document;
        const win = doc.defaultView ?? window;
        before = doc.activeElement;
        returns.opened();
        let keyboard = false;
        const onKey = () => {
          keyboard = true;
        };
        const onPointer = () => {
          keyboard = false;
        };
        win.addEventListener('keydown', onKey, true);
        win.addEventListener('pointerdown', onPointer, true);
        return () => {
          win.removeEventListener('keydown', onKey, true);
          win.removeEventListener('pointerdown', onPointer, true);
          const box = content;
          if (!store.get().open) returns.closed();
          // A content with focus in it and nothing to animate stays until focus is back, so its
          // blur says where focus went (UI SDK f128ea6e).
          const release = handOver(!store.get().open && !!box?.contains(doc.activeElement));
          setTimeout(() => {
            const active = doc.activeElement;
            const safe =
              !active || active === doc.body || !!box?.contains(active) || insideActiveTrap(active);
            if (!store.get().open && safe) returns.restore({ focusVisible: keyboard });
            release();
          });
        };
      });
      // After the above, which notes what was focused before the first step shows.
      const unsubscribe = store.subscribe(refresh);
      // A tour open at mount routed its step before this subscribed: show it now.
      refresh();
      return () => {
        unsubscribe();
        stopFocus();
        hideStep();
        dropLayer();
      };
    });

    const bindPart = (set: (el: HTMLElement | null) => void, el: HTMLElement) => {
      set(el);
      paint();
      // Bound after the push (a part toggled while open): it gets the index now.
      layer?.sync();
      return () => set(null);
    };

    return {
      start(step) {
        if (store.get().open) return;
        const options = ctx.options();
        const first = step ?? options.step ?? options.defaultStep ?? options.steps[0]?.id ?? null;
        starting = first ?? undefined;
        const details = { reason: 'imperative', status: 'started', step: first };
        if (!change('open', true, details)) starting = undefined;
      },
      next(reason, event) {
        const index = indexOf(store.get().step);
        if (!running || index === -1) return;
        if (isLast(index)) {
          const imperative = !reason || reason === 'imperative';
          close(imperative ? 'imperative' : 'action', 'completed', event);
        } else transition(index + 1, reason ?? 'imperative', event);
      },
      previous(reason, event) {
        const index = indexOf(store.get().step);
        if (running && index > 0) transition(index - 1, reason ?? 'imperative', event);
      },
      goto,
      dismiss,
      skip(event) {
        close('action', 'skipped', event);
      },
      current,
      index: () => indexOf(store.get().step),
      effectiveTotal: () => steps().filter(step => step.type !== 'wait').length,
      progressText() {
        const shown = steps().filter(step => step.type !== 'wait');
        const index = shown.findIndex(step => step.id === store.get().step);
        return `${index + 1} of ${shown.length}`;
      },
      hasNext: () => {
        const index = indexOf(store.get().step);
        return index !== -1 && !isLast(index);
      },
      hasPrevious: () => indexOf(store.get().step) > 0,
      layer: () => layer,
      bindBackdrop: el => {
        const unbind = bindPart(node => {
          if (node || backdrop === el) backdrop = node;
        }, el);
        // Removed mid-exit, its exit ends now (UI SDK 69d62871).
        return () => {
          unbind();
          stopExit(el);
        };
      },
      bindSpotlight: el =>
        bindPart(node => {
          if (node || spotlight === el) spotlight = node;
        }, el),
      bindPositioner: el => {
        positioner = el;
        // Content binds first (children first): position the shown step now.
        hideStep();
        refresh();
        layer?.sync();
        return () => {
          if (positioner !== el) return;
          hideStep();
          positioner = null;
        };
      },
      bindContent: el => {
        content = el;
        refresh();
        return () => {
          if (content === el) {
            hideStep();
            dropLayer();
            content = null;
          }
          stopExit(el);
        };
      },
    };
  },
  agent: {
    actions: {
      setOpen: (api, open: boolean) => (open ? api.start() : api.dismiss('imperative')),
      next: api => api.next('imperative'),
      previous: api => api.previous('imperative'),
      goto: (api, id: string) => api.goto(id, 'imperative'),
    },
  },
  slots: {
    root: {},
    backdrop: {
      // Its own presence (DS Overlay fades out): after a close it stays until its exit ends.
      present: s => s.open || s.backdropMounted,
      attrs: (s, view) => {
        const step = view.api.current();
        const tooltip = step?.type === 'tooltip';
        return {
          // Open: hidden while no step shows (a target resolving, a wait step); closed: fading.
          hidden: (s.open && !isShown(s)) || step?.backdrop === false,
          'data-state': openState(isShown(s)),
          'data-type': step?.type,
          // Fixed on every step (O5 fixed: Zag's `absolute` on a tooltip step covered only the
          // first viewport of a scrolled page); the clip path is in viewport coordinates.
          style: {
            position: 'fixed',
            inset: '0',
            ...(tooltip && { willChange: 'clip-path' }),
          },
        };
      },
      bind: (el, ctx) => ctx.api.bindBackdrop(el),
      update: presenceUpdate('backdropMounted'),
    },
    spotlight: {
      present: s => s.open || s.mounted,
      attrs: (s, view) => ({
        hidden: !isShown(s) || !view.api.current()?.target,
        style: {
          position: 'absolute',
          borderRadius: `${SPOTLIGHT_RADIUS}px`,
          pointerEvents: 'none',
        },
      }),
      bind: (el, ctx) => ctx.api.bindSpotlight(el),
    },
    positioner: {
      present: s => s.open || s.mounted,
      attrs: (s, view) => ({
        'data-type': view.api.current()?.type,
        ...placed(s, view.api),
        style: isShown(s) ? undefined : { pointerEvents: 'none' },
      }),
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      present: s => s.open || s.mounted,
      attrs: (s, view) => ({
        role: 'alertdialog',
        id: view.id('content'),
        tabIndex: -1,
        'aria-modal': 'true',
        'aria-live': 'polite',
        'aria-atomic': 'true',
        // Only while the title / description part is bound: no dangling reference (O9).
        'aria-labelledby': s.labelled ? view.id('title') : undefined,
        'aria-describedby': s.described ? view.id('description') : undefined,
        // Open: hidden while no step shows; closed: still in the page only for its exit.
        hidden: s.open && !isShown(s),
        'data-state': openState(isShown(s)),
        'data-type': view.api.current()?.type,
        'data-step': s.step ?? undefined,
        ...placed(s, view.api),
      }),
      on: {
        keydown: (event, ctx) => {
          const { keyboardNavigation } = ctx.store.get();
          if (!keyboardNavigation) return escapeLayer(ctx.el, event);
          const rtl = getComputedStyle(ctx.el).direction === 'rtl';
          const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
          const back = rtl ? 'ArrowRight' : 'ArrowLeft';
          if (event.key === forward && ctx.api.hasNext()) ctx.api.next('list-navigation', event);
          if (event.key === back && ctx.api.hasPrevious()) {
            ctx.api.previous('list-navigation', event);
          }
          // Escape closes it before its ancestors hear the key (UI SDK f29cbc41).
          escapeLayer(ctx.el, event);
        },
      },
      bind: (el, ctx) => ctx.api.bindContent(el),
      update: contentUpdate,
    },
    title: {
      attrs: (s, view) => {
        const targeted = !!view.api.current()?.target;
        return {
          id: view.id('title'),
          'data-placement': targeted ? s.placement : 'center',
          'data-side': targeted ? sideOf(s.placement) : undefined,
        };
      },
      bind: (_el, ctx) => mounted(ctx.store, 'labelled'),
    },
    description: {
      attrs: (s, view) => {
        const targeted = !!view.api.current()?.target;
        return {
          id: view.id('description'),
          'data-placement': targeted ? s.placement : 'center',
          'data-side': targeted ? sideOf(s.placement) : undefined,
        };
      },
      bind: (_el, ctx) => mounted(ctx.store, 'described'),
    },
    close: {
      typeOnButtonHost: true,
      attrs: (_s, view) => ({
        type: 'button',
        // The X is icon-only: it keeps Zag's name (O4 applies to labelled actions only).
        'aria-label': 'close tour',
        'data-type': view.api.current()?.type,
      }),
      on: {
        click: (event, ctx) => ctx.api.dismiss('close-press', event),
      },
    },
    action: {
      props: slotProps<{ action: TourAction }>({ action: true }),
      typeOnButtonHost: true,
      // No aria-label: the visible label is the name (O4). Zag's `data-type` values.
      attrs: (_s, view) => {
        const { action } = view.props;
        if (action === 'next' || action === 'previous') {
          const off = action === 'next' ? !view.api.hasNext() : !view.api.hasPrevious();
          return {
            type: 'button',
            'data-type': action === 'next' ? 'next' : 'prev',
            disabled: off,
            'data-disabled': off ? '' : undefined,
          };
        }
        const type = action === 'dismiss' ? 'close' : action === 'skip' ? 'skip' : 'custom';
        return { type: 'button', 'data-type': type };
      },
      on: {
        click: (event, ctx) => {
          const { api } = ctx;
          const { action } = ctx.props;
          if (action === 'next') api.next('next-press', event);
          else if (action === 'previous') api.previous('previous-press', event);
          else if (action === 'dismiss') api.dismiss('action', event);
          else if (action === 'skip') api.skip(event);
          else {
            action({
              next: () => api.next('action', event),
              previous: () => api.previous('action', event),
              dismiss: () => api.dismiss('action', event),
              skip: () => api.skip(event),
              goto: id => api.goto(id, 'action'),
            });
          }
        },
      },
    },
    // Ark's `Tour.Control`: the row around the progress and the actions.
    control: {
      attrs: (s, view) => ({ 'data-type': view.api.current()?.type, ...placed(s, view.api) }),
    },
    progress: {},
  },
});
