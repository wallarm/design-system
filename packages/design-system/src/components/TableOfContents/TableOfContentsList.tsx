import { type ComponentProps, type CSSProperties, useLayoutEffect, useRef, useState } from 'react';

import { composeRefs } from '@radix-ui/react-compose-refs';
import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { useTableOfContentsContext } from './TableOfContentsContext';

const indicatorVariants = cva(
  'pointer-events-none absolute top-4 left-[calc(var(--toc-indicator-x)+16px)] z-1 h-[max(0px,calc(var(--toc-indicator-height)-8px))] w-px translate-y-(--toc-indicator-y) bg-text-primary duration-indicator ease-panel',
  {
    variants: {
      ready: {
        true: 'transition-[translate,height,opacity] motion-reduce:transition-opacity',
        false: 'transition-none',
      },
      visible: { true: 'opacity-100', false: 'opacity-0' },
    },
  },
);

interface IndicatorStyle extends CSSProperties {
  '--toc-indicator-x': string;
  '--toc-indicator-y': string;
  '--toc-indicator-height': string;
}

interface TableOfContentsListProps extends ComponentProps<'ul'> {
  present: boolean;
}

/** Internal row list shared by the full view and the minimized popover. */
export const TableOfContentsList = ({
  present,
  children,
  className,
  ref,
  ...props
}: TableOfContentsListProps) => {
  const { value } = useTableOfContentsContext();
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const placed = useRef(false);
  const [indicator, setIndicator] = useState({
    x: 0,
    y: 0,
    height: 0,
    visible: false,
    ready: false,
  });
  const indicatorTestId = useTestId('indicator');

  useLayoutEffect(() => {
    if (!list) return;
    let disposed = false;
    let frame = 0;

    const measure = () => {
      if (disposed) return;
      const row = list.querySelector<HTMLElement>(
        '[data-slot="table-of-contents-item"][data-active]',
      );
      if (!present || !row) {
        placed.current = false;
        cancelAnimationFrame(frame);
        // Keep the last position visible while Presence fades the whole list out.
        setIndicator(previous =>
          !previous.ready && (present ? !previous.visible : true)
            ? previous
            : { ...previous, ready: false, visible: present ? false : previous.visible },
        );
        return;
      }

      let x = row.offsetLeft;
      let y = row.offsetTop;
      let parent = row.offsetParent;
      while (parent instanceof HTMLElement && parent !== list) {
        x += parent.offsetLeft;
        y += parent.offsetTop;
        parent = parent.offsetParent;
      }
      const height = row.offsetHeight;
      const ready = placed.current;
      setIndicator(previous =>
        previous.x === x &&
        previous.y === y &&
        previous.height === height &&
        previous.visible &&
        previous.ready === ready
          ? previous
          : { x, y, height, visible: true, ready },
      );

      if (!ready) {
        cancelAnimationFrame(frame);
        // Paint the initial position before enabling movement. These are one-shot
        // frames, not a measurement loop; subsequent changes retarget in CSS.
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            placed.current = true;
            setIndicator(previous => ({ ...previous, ready: true }));
          });
        });
      }
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    const observeRows = () => {
      resizeObserver.disconnect();
      resizeObserver.observe(list);
      // A scroll-constrained list may keep its own size while a preceding row grows.
      for (const row of list.querySelectorAll('li:not([aria-hidden])')) resizeObserver.observe(row);
    };
    observeRows();
    const mutationObserver = new MutationObserver(() => {
      observeRows();
      measure();
    });
    mutationObserver.observe(list, { childList: true, subtree: true, characterData: true });
    void document.fonts?.ready.then(measure);
    document.fonts?.addEventListener('loadingdone', measure);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [list, present, value, children]);

  const indicatorStyle: IndicatorStyle = {
    '--toc-indicator-x': `${indicator.x}px`,
    '--toc-indicator-y': `${indicator.y}px`,
    '--toc-indicator-height': `${indicator.height}px`,
  };

  return (
    <ul
      {...props}
      ref={composeRefs(setList, ref)}
      data-slot='table-of-contents-list'
      className={cn('relative', className)}
    >
      <li
        aria-hidden
        role='presentation'
        data-slot='table-of-contents-indicator'
        data-testid={indicatorTestId}
        className={cn(indicatorVariants({ ready: indicator.ready, visible: indicator.visible }))}
        style={indicatorStyle}
      />
      {children}
    </ul>
  );
};

TableOfContentsList.displayName = 'TableOfContentsList';
