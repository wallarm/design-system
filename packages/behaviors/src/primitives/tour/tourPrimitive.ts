import type { PositionOptions } from '../../behaviors/position';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { DEV } from '../../kernel/dev';
import type { ChangeDetails } from '../../kernel/types';

/** Why the tour closed; the kernel also reports `'started'` on open (the lab drops it). */
export type TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found';
export type TourOpenReason =
  | 'imperative'
  | 'close-press'
  | 'action-press'
  | 'escape'
  | 'outside-press'
  | 'focus-outside'
  | 'target-missing';
export type TourStepReason =
  | 'next-press'
  | 'previous-press'
  | 'keyboard'
  | 'action-press'
  | 'imperative';
// Named *Change, not *Details: the kernel never exports a `TourStepDetails` (DS uses that name for the step config).
export type TourOpenChange = ChangeDetails<TourOpenReason> & {
  status: TourStatus;
  step: string | null;
};
/** `index` and `total` count every step in `steps`, wait steps included. */
export type TourStepChange = ChangeDetails<TourStepReason> & { index: number; total: number };

export interface TourEffectArgs {
  /** Shows the step: until then the previous one stays on screen. */
  show(): void;
  next(): void;
  goto(id: string): void;
  dismiss(): void;
  target?: () => HTMLElement | null;
}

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

export interface TourOptions {
  steps: readonly TourStepConfig[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: TourOpenChange) => void;
  step?: string | null;
  /** The step an open starts at, unless `start(id)` names one. Default: the first. */
  defaultStep?: string;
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
 */
export type TourPhase = 'idle' | 'resolving' | 'scrolling' | 'active' | 'waiting';
export type TourState = { open: boolean; mounted: boolean; step: string | null; phase: TourPhase };

export interface TourApi {
  /** Opens at `step`, else the controlled `step`, `defaultStep` or the first; a no-op while open. */
  start(step?: string): void;
  /** On the last step it closes with status `completed` (O1). */
  next(reason?: TourStepReason, event?: Event): void;
  /** A no-op on the first step. */
  previous(reason?: TourStepReason, event?: Event): void;
  goto(id: string, reason?: TourStepReason): void;
  /** Status `completed` for an `action-press` on the last step, else `dismissed` (O2). */
  dismiss(reason: TourOpenReason, event?: Event): void;
  /** Status `skipped`, reason `action-press` (O3). */
  skip(event?: Event): void;
  /** The shown step with its type and backdrop defaults applied. */
  current(): TourStepConfig | null;
  /** The shown step's index in `steps`; -1 for none. */
  index(): number;
  /** The number of steps that show something (not `wait`). */
  effectiveTotal(): number;
  /** "N of M" over the non-wait steps (O7). */
  progressText(): string;
}

const RESOLVE_TIMEOUT = 3000;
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

/** Tour: Zag's tour semantics written fresh, with the R159 status and reason fixes. */
export const tour = definePrimitive({
  name: 'tour',
  state: (options: TourOptions): TourState => {
    const open = options.open ?? options.defaultOpen ?? false;
    const step = options.step ?? (open ? (options.defaultStep ?? options.steps[0]?.id) : null);
    return { open, mounted: open, step: step ?? null, phase: 'idle' };
  },
  controlled: ['open', 'step'],
  options: ['steps', 'closeOnInteractOutside', 'closeOnEscape', 'keyboardNavigation'],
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
      const own = { step: step.id } as { step: string; cleanup?: () => void };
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
        // Nothing to show: the close stands even when canceled (`target-missing` is a notification).
        const accepted = close('target-missing', 'not-found');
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
    // so a controlled tour stopped by `target-missing` stays stopped until the parent closes it.
    const route = () => {
      const { open, step } = store.get();
      if (open !== wasOpen) {
        wasOpen = open;
        if (!open) {
          if (running) stop();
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
      // A tour open at mount shows its stored step without a step change.
      wasOpen = store.get().open;
      if (wasOpen) {
        if (DEV) validate(steps());
        running = true;
        routed = undefined;
      }
      route();
      return () => {
        unsubscribe();
        if (running) stop();
      };
    });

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
          close(imperative ? 'imperative' : 'action-press', 'completed', event);
        } else transition(index + 1, reason ?? 'imperative', event);
      },
      previous(reason, event) {
        const index = indexOf(store.get().step);
        if (running && index > 0) transition(index - 1, reason ?? 'imperative', event);
      },
      goto,
      dismiss(reason, event) {
        const last = isLast(indexOf(store.get().step));
        close(reason, reason === 'action-press' && last ? 'completed' : 'dismissed', event);
      },
      skip(event) {
        close('action-press', 'skipped', event);
      },
      current() {
        const step = steps()[indexOf(store.get().step)];
        return step ? normalize(step) : null;
      },
      index: () => indexOf(store.get().step),
      effectiveTotal: () => steps().filter(step => step.type !== 'wait').length,
      progressText() {
        const shown = steps().filter(step => step.type !== 'wait');
        const index = shown.findIndex(step => step.id === store.get().step);
        return `${index + 1} of ${shown.length}`;
      },
    };
  },
  slots: {},
});
