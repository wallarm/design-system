import {
  type CSSProperties,
  type FC,
  type TransitionEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';
import { useTabsContext } from './TabsContext';

const tabsIndicatorVariants = cva(
  cn(
    // Positioning
    'bottom-[-1px]',
    // Sizing
    'h-2',
    'left-(--left)',
    'w-(--width)',
  ),
  {
    variants: {
      variant: {
        default: 'bg-border-strong-brand',
        grayscale: 'bg-border-strong-primary',
      },
    },
  },
);

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height);

const px = (value: number | undefined) => (value === undefined ? undefined : `${value}px`);

/**
 * The underline under the selected tab, measured from its offsets like Ark's: hidden until there is
 * a rect, animated only when the selection moves to another tab. Geometry goes in `style` (measured
 * values), so the classes stay exactly the components/Tabs recipe; `className` replaces that recipe
 * (SegmentedTabs' pill). `selected` finds the element to measure among the parent's descendants and
 * `slot` names the indicator (SegmentedControl's pill under the checked item).
 */
export const TabsIndicator: FC<{ className?: string; selected?: string; slot?: string }> = ({
  className,
  selected = '[role="tab"][aria-selected="true"]',
  slot = 'tabs-indicator',
}) => {
  const { variant } = useTabsContext();
  const ref = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const list = ref.current?.parentElement;
    if (!list) return;
    let tab: HTMLElement | null = null;
    const measure = () => {
      const next = list.querySelector<HTMLElement>(selected);
      if (tab && next && next !== tab) setAnimate(true);
      tab = next;
      const measured = next && {
        x: next.offsetLeft,
        y: next.offsetTop,
        width: next.offsetWidth,
        height: next.offsetHeight,
      };
      setRect(prev => (sameRect(prev, measured) ? prev : measured));
    };
    measure();
    const mutations = new MutationObserver(measure);
    mutations.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-selected', 'data-state'],
    });
    const resize = new ResizeObserver(measure);
    resize.observe(list);
    return () => {
      mutations.disconnect();
      resize.disconnect();
    };
  }, [selected]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) setAnimate(false);
  };
  const empty = !rect || (rect.x === 0 && rect.y === 0 && rect.width === 0 && rect.height === 0);
  const style = {
    '--transition-property': 'left, right, top, bottom, width, height',
    '--left': px(rect?.x),
    '--top': px(rect?.y),
    '--width': px(rect?.width),
    '--height': px(rect?.height),
    position: 'absolute',
    willChange: animate ? 'var(--transition-property)' : 'auto',
    transitionProperty: animate ? 'var(--transition-property)' : 'none',
    transitionDuration: animate ? 'var(--transition-duration, 150ms)' : '0ms',
    transitionTimingFunction: 'var(--transition-timing-function)',
    left: 'var(--left)',
  } as CSSProperties;

  return (
    <div
      ref={ref}
      data-slot={slot}
      data-orientation='horizontal'
      hidden={empty}
      className={cn(className ?? tabsIndicatorVariants({ variant }))}
      style={style}
      onTransitionEnd={handleTransitionEnd}
    />
  );
};

TabsIndicator.displayName = 'TabsIndicator';
