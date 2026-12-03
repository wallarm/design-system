import type { ComponentType, FC } from 'react';
import { createLazyPart } from './lazyOverlayBody';
import type { ErasedOverlayComponent, OverlayFrameProps, OverlayProps } from './types';

/** What the provider passes to an overlay: the payload and the controller. */
type ErasedProps = OverlayProps<unknown> & Record<string, unknown>;

interface FramedViewProps {
  frame: ComponentType<OverlayFrameProps<ErasedProps>>;
  part: ComponentType<ErasedProps>;
  props: ErasedProps;
}

/**
 * At module scope for the reason LazyBodyView is: React Compiler moves a closure that captures
 * nothing out of its component, so the component `frameOverlay` returns holds none.
 */
const FramedView: FC<FramedViewProps> = ({ frame: Frame, part: Part, props }) => (
  <Frame {...props}>
    <Part {...props} />
  </Frame>
);

FramedView.displayName = 'OverlayFrameView';

/**
 * What `defineOverlay(load, { frame, skeleton })` loads. The frame, the overlay's one root, renders
 * at once, and the panel loads inside its content behind the skeleton, with `lazyOverlayBody`'s
 * machinery. `load` starts the panel's load and resolves at once, never rejecting; `preload` waits
 * for the panel's code.
 */
export const frameOverlay = (
  load: () => Promise<ErasedOverlayComponent>,
  options: {
    frame: ComponentType<OverlayFrameProps<ErasedProps>>;
    skeleton: ComponentType<ErasedProps>;
  },
): { load: () => Promise<ErasedOverlayComponent>; preload: () => Promise<void> } => {
  const { frame, skeleton: Skeleton } = options;
  const part = createLazyPart(
    () =>
      load().then(panel => {
        // Names the overlay in the store's removal-fallback warning.
        const name = panel.displayName || panel.name;
        if (name) Framed.displayName = `OverlayFrame(${name})`;
        return panel;
      }),
    props => <Skeleton {...props} />,
    // framed: in development, warns when the skeleton is outside the content or has no title.
    true,
  );
  const Framed = (props: ErasedProps) => <FramedView frame={frame} part={part} props={props} />;
  Framed.displayName = 'OverlayFrame';
  return {
    load: () => {
      part.preload();
      return Promise.resolve(Framed);
    },
    preload: part.preload,
  };
};
