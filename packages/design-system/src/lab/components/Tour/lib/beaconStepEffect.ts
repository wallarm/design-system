import { TOUR_SPOTLIGHT_OFFSET } from '../../../../components/Tour/const';
import { cn } from '../../../../utils/cn';
import { tourSpotlightVariants } from '../classes';
import type { TourStepEffectArgs } from '../types';

const BEACON_CIRCLE_SIZE = 16;
const BEACON_CIRCLE_GAP = 4;

/** A pulsing body div that follows the target; the returned cleanup removes it. */
const createBeacon = (el: HTMLElement, shape: 'rect' | 'circle'): (() => void) => {
  const beacon = document.createElement('div');
  let frame = 0;

  // ponytail: a rAF loop runs every frame while the beacon waits (as DS); switch to floating-ui
  // `autoUpdate` if that ever matters.
  const sync = () => {
    const rect = el.getBoundingClientRect();
    const style = beacon.style;
    if (shape === 'circle') {
      style.top = `${rect.bottom + window.scrollY + BEACON_CIRCLE_GAP}px`;
      style.left = `${rect.left + window.scrollX + rect.width / 2 - BEACON_CIRCLE_SIZE / 2}px`;
      style.width = `${BEACON_CIRCLE_SIZE}px`;
      style.height = `${BEACON_CIRCLE_SIZE}px`;
      style.borderRadius = '50%';
    } else {
      const offset = TOUR_SPOTLIGHT_OFFSET.x;
      style.top = `${rect.top + window.scrollY - offset}px`;
      style.left = `${rect.left + window.scrollX - offset}px`;
      style.width = `${rect.width + offset * 2}px`;
      style.height = `${rect.height + offset * 2}px`;
      style.borderRadius = window.getComputedStyle(el).borderRadius;
    }
    frame = requestAnimationFrame(sync);
  };

  beacon.className = cn(tourSpotlightVariants({ shape }), 'absolute');
  document.body.appendChild(beacon);
  sync();

  return () => {
    cancelAnimationFrame(frame);
    beacon.remove();
  };
};

/** Targets whose beacon was clicked: a revisit (Back) shows the step at once. */
const discovered = new WeakSet<HTMLElement>();

export interface BeaconStepEffectOptions {
  /** Beacon shape. `'circle'` renders a 16×16 dot centered below the target. */
  shape?: 'rect' | 'circle';
}

/**
 * A step effect that rings the target with a pulsing beacon; the step shows once the target is
 * clicked. On a revisit it shows at once.
 *
 * @example
 * { id: 'discover', target: () => ref.current, backdrop: false, effect: beaconStepEffect() }
 */
export const beaconStepEffect =
  (options: BeaconStepEffectOptions = {}) =>
  (args: TourStepEffectArgs): (() => void) => {
    const el = args.target?.();
    if (!el) return () => undefined;
    if (discovered.has(el)) {
      args.show();
      return () => undefined;
    }
    const removeBeacon = createBeacon(el, options.shape ?? 'rect');
    const handleClick = () => {
      el.removeEventListener('click', handleClick);
      removeBeacon();
      discovered.add(el);
      args.show();
    };
    el.addEventListener('click', handleClick);
    return () => {
      removeBeacon();
      el.removeEventListener('click', handleClick);
    };
  };
