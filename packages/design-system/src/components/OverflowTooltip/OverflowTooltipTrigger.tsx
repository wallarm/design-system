import {
  type ComponentPropsWithRef,
  cloneElement,
  type FC,
  isValidElement,
  type PointerEvent,
  type ReactElement,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useComposedRefs } from '@radix-ui/react-compose-refs';
import { flushSync } from 'react-dom';

import { TooltipTrigger } from '../Tooltip';
import { useOverflowTooltip } from './OverflowTooltipContext';

const hasOverflow = (element: HTMLElement) =>
  element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;

export interface OverflowTooltipTriggerProps {
  children: ReactElement;
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

/**
 * Trigger component that automatically detects overflow in the element.
 * Observers are created lazily on pointer enter for performance —
 * avoids hundreds of ResizeObserver/MutationObserver instances in virtualized lists.
 */
export const OverflowTooltipTrigger: FC<OverflowTooltipTriggerProps> = ({
  children,
  asChild = true,
  ref,
}) => {
  const { setIsOverflowing } = useOverflowTooltip();
  const containerRef = useRef<HTMLElement>(null);
  const [activated, setActivated] = useState(false);

  const handlePointerEnter = useCallback(() => {
    const container = containerRef.current;
    // Measured and committed before the event returns: the Tooltip is disabled until then, and the
    // browser sends the pointer's first move right after this event. Left to a later render, that
    // move hits a disabled Tooltip, and a resting pointer sends no other, so it never opens.
    flushSync(() => {
      if (container) setIsOverflowing(hasOverflow(container));
      setActivated(true);
    });
  }, [setIsOverflowing]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !activated) return;

    const checkOverflow = () => {
      setIsOverflowing(hasOverflow(container));
    };

    // Immediate check on activation
    checkOverflow();

    // Setup ResizeObserver for container only
    const resizeObserver = new ResizeObserver(checkOverflow);
    resizeObserver.observe(container);

    // Setup MutationObserver to watch for content changes
    const mutationObserver = new MutationObserver(checkOverflow);

    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [activated, setIsOverflowing]);

  const child = isValidElement<ComponentPropsWithRef<'span'>>(children) ? children : null;
  const setRefs = useComposedRefs(containerRef, ref, child?.props.ref);

  const mergePointerEnter = useCallback(
    (e: PointerEvent<HTMLSpanElement>) => {
      handlePointerEnter();
      child?.props.onPointerEnter?.(e);
    },
    [handlePointerEnter, child],
  );

  return (
    <TooltipTrigger asChild={asChild}>
      {child
        ? // oxlint-disable-next-line react/refs -- cloneElement attaches setRefs as the child's ref prop (same as JSX ref=); no ref is read during render.
          cloneElement<ComponentPropsWithRef<'span'>>(child, {
            ref: setRefs,
            onPointerEnter: mergePointerEnter,
          })
        : children}
    </TooltipTrigger>
  );
};

OverflowTooltipTrigger.displayName = 'OverflowTooltipTrigger';
