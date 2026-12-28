import type { Layer } from '../../../behaviors/popups-and-layers/layers';
import { type TourApi, type TourState, tour } from '../../../primitives/tour/tourPrimitive';
import { createParts, type PartProps } from '../../createParts';
import { LayerParentContext, useLayerParent } from '../../LayerParentContext';

const parts = createParts(tour, {
  root: null,
  backdrop: 'div',
  spotlight: 'div',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  description: 'div',
  close: 'button',
  control: 'div',
  action: 'button',
  progress: 'div',
});

const ownLayer = (_state: TourState, api: TourApi): (() => Layer | null) => api.layer;
const progressText = (state: TourState, api: TourApi) =>
  state.step === null ? '' : api.progressText();

/**
 * Unstyled Tour parts on the behaviors kernel; published from `./react` as `Tour<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put the other parts in a `Portal`.
 * @stable
 */
export const { Root, Backdrop, Spotlight, Positioner, Title, Description, Close, Control, Action } =
  parts;
/**
 * `select(state, api)` of the enclosing tour Root (e.g. `api.start()`).
 * @stable
 */
export const useTourState = parts.useRoot;

/** @experimental */
export type ContentProps = PartProps<'div'>;

/**
 * The tour's step. An overlay opened inside it nests in the tour's layer.
 * @stable
 */
export function Content(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  return (
    <LayerParentContext value={layer ?? parent}>
      <parts.Content {...props} />
    </LayerParentContext>
  );
}
Content.displayName = 'TourContent';

/**
 * "N of M" over the steps that show something, unless children replace it.
 * @stable
 */
export function Progress({ children, ...props }: PartProps<'div'>) {
  const text = parts.useRoot(progressText);
  return <parts.Progress {...props}>{children ?? text}</parts.Progress>;
}
Progress.displayName = 'TourProgress';
