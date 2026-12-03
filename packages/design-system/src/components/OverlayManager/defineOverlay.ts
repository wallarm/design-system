import type { ComponentType } from 'react';
import { frameOverlay } from './frameOverlay';
import type {
  DefineOverlayOptions,
  ErasedOverlayComponent,
  OverlayComponentCheck,
  OverlayDefinition,
  OverlayPayload,
  OverlayResult,
} from './types';

export interface InternalOverlayDefinition<Payload = unknown, Result = unknown>
  extends OverlayDefinition<Payload, Result> {
  /**
   * Cached per definition; the cache clears on rejection so the next call retries. A framed
   * definition's resolves the frame at once and never rejects: its panel loads, and loads again
   * after a failure, through the part's own cache.
   */
  load: () => Promise<ErasedOverlayComponent>;
}

/**
 * Describes an overlay once. `load` returns the component itself, never `React.lazy`;
 * importing the definition does not load the overlay's code. The component takes
 * `OverlayProps<Result>` and no `key` prop; a wrong one fails with that rule.
 *
 * With `{ frame, skeleton }`, the loaded component is the panel: what goes inside the content,
 * never a root. On open, the frame's root renders at once with the skeleton in its content, and
 * the panel takes the skeleton's place once its code arrives.
 */
export const defineOverlay = <Props>(
  // The check is not a constraint on Props: that would accept a component without props.
  load: () => Promise<ComponentType<Props> & OverlayComponentCheck<Props>>,
  // NoInfer around the whole type: Props come from the loader alone, and inside the conditional
  // the `children` check of a union payload would stop distributing.
  options?: NoInfer<DefineOverlayOptions<Props>>,
): OverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>> => {
  if (options && 'frame' in options) {
    // Erased as the store renders it: the frame, the skeleton and the panel all take its props.
    const framed = frameOverlay(
      load as unknown as () => Promise<ErasedOverlayComponent>,
      options as unknown as Parameters<typeof frameOverlay>[1],
    );
    // Its load never rejects, so the store's load-failure path is not used: the panel's own
    // boundary closes a framed overlay whose panel fails.
    const definition: InternalOverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>> = {
      load: framed.load,
      preload: framed.preload,
      '~types': undefined,
    };
    return definition;
  }
  let cached: Promise<ErasedOverlayComponent> | undefined;
  // `new Promise` calls the loader synchronously and turns a synchronous throw into a rejection.
  const loadOnce = () =>
    (cached ??= new Promise<unknown>(resolve => resolve(load())).then(
      component => component as unknown as ErasedOverlayComponent,
      error => {
        cached = undefined;
        throw error;
      },
    ));
  const definition: InternalOverlayDefinition<OverlayPayload<Props>, OverlayResult<Props>> = {
    load: loadOnce,
    preload: () =>
      loadOnce().then(
        () => undefined,
        () => undefined,
      ),
    '~types': undefined,
  };
  return definition;
};
