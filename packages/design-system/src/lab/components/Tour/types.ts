import type { ButtonHTMLAttributes, ReactNode } from 'react';

import type { ChangeDetails, Placement, PositionOptions } from '@wallarm-org/behaviors';

/**
 * Why the tour closed. A user's start never calls back (T3): run that code where `open` turns
 * true. Only an agent's start reports `started`, so a controlled tour can follow it.
 */
export type TourStatus = 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found';

export type TourOpenChangeReason =
  | 'imperative'
  | 'close-press'
  | 'action'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'anchor-hidden';
/** `anchor-hidden` is a notification in practice: the tour closes even when it is canceled. */
export type TourOpenChangeDetails = ChangeDetails<TourOpenChangeReason> & {
  status: TourStatus;
  step: string | null;
};

export type TourStepChangeReason =
  | 'next-press'
  | 'previous-press'
  | 'list-navigation'
  | 'action'
  | 'imperative';
/** `index` and `total` count every step in `steps`, wait steps included. */
export type TourStepChangeDetails = ChangeDetails<TourStepChangeReason> & {
  index: number;
  total: number;
};

/** What a function action gets: each call reports reason `action`. */
export type TourActions = {
  next(): void;
  previous(): void;
  dismiss(): void;
  skip(): void;
  goto(id: string): void;
};

/**
 * A footer button: `label` and `action`, and any native `<button>` attribute (`data-analytics-id`,
 * `data-testid`, `onClick`, …), which lands on the button. `color` is the DS Button variant, so it
 * is left out. `data-*` keys are typed so an object literal takes them (DS's Ark type did).
 */
export type TourStepAction = {
  label: string;
  action: 'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void);
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'> & {
    [attribute: `data-${string}`]: string | number | boolean | undefined;
  };

export type TourStepEffectArgs = {
  /** Shows the step: until then the previous one stays on screen. */
  show(): void;
  next(): void;
  goto(id: string): void;
  dismiss(): void;
  target?: () => HTMLElement | null;
};

export interface TourStep {
  id: string;
  /** Default: `tooltip` with a target, else `dialog`. A `wait` step shows nothing. */
  type?: 'dialog' | 'tooltip' | 'wait';
  target?: () => HTMLElement | null;
  title?: ReactNode;
  description?: ReactNode;
  /** Tooltip steps: where the step sits by its target. Default `bottom`, gutter 10. */
  positioning?: Pick<PositionOptions, 'offset' | 'gutter' | 'flip'> & { placement?: Placement };
  /** Default true. */
  backdrop?: boolean;
  /** The spotlight shape. Default `rect`. */
  spotlight?: 'rect' | 'circle';
  /** An image, or a video for `.mp4` / `.webm` / `.ogg`, above the text. */
  media?: { src: string; alt?: string };
  /** Replace the default buttons (Skip / Start, Back / Next, Back / Finish, Got it). */
  actions?: TourStepAction[];
  /** Runs when the step is entered; the returned cleanup runs when it is left. Hides the actions. */
  effect?: (args: TourStepEffectArgs) => void | (() => void);
  /** Consumer data; the tour never reads it. */
  meta?: Record<string, unknown>;
}

export interface WaitForStepEventOptions<T extends HTMLElement = HTMLElement> {
  /** Only advance when the predicate returns `true`. */
  predicate?: (el: T) => boolean;
  /** Debounce ms: advance only after this long without an event once the predicate passed. */
  delay?: number;
}
