import { type HTMLAttributes, type Ref, useId, useLayoutEffect, useRef } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useSpoilerContext } from './SpoilerContext';

const contentVariants = cva(
  'grid transition-[grid-template-rows] duration-panel ease-panel motion-reduce:transition-none',
  {
    variants: {
      state: {
        fits: '',
        closed: 'grid-rows-[var(--spoiler-max-height)_0fr]',
        open: 'grid-rows-[var(--spoiler-max-height)_1fr]',
      },
    },
  },
);

export interface SpoilerContentProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

export const SpoilerContent = ({
  ref,
  id,
  children,
  className,
  onFocus,
  'data-testid': testIdProp,
  ...props
}: SpoilerContentProps) => {
  const context = useSpoilerContext();
  const generatedId = useId();
  const testId = useTestId('content', testIdProp);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const maxHeight = context?.maxHeight ?? 120;
  const setOverflowing = context?.setOverflowing;
  const setContentId = context?.setContentId;
  useLayoutEffect(() => {
    setContentId?.(id ?? generatedId);
  }, [id, generatedId, setContentId]);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const measure = () => setOverflowing?.(body.offsetHeight > maxHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, [maxHeight, setOverflowing]);
  const open = context?.open ?? false;
  const overflowing = context?.overflowing ?? false;
  const fade = context?.fade && overflowing;

  return (
    <div
      {...props}
      ref={mergeRefs(ref, panelRef)}
      id={id ?? context?.contentId}
      data-slot='spoiler-content'
      data-testid={testId}
      data-state={open ? 'open' : 'closed'}
      data-overflowing={overflowing || undefined}
      data-fade={fade || undefined}
      className={cn(
        contentVariants({ state: overflowing ? (open ? 'open' : 'closed') : 'fits' }),
        className,
      )}
      onFocus={event => {
        onFocus?.(event);
        const panel = panelRef.current;
        const clip = clipRef.current;
        if (event.defaultPrevented || open || !overflowing || !panel || !clip) return;
        const fadeSize = fade
          ? Number.parseFloat(getComputedStyle(clip).getPropertyValue('--ds-scroll-fade-b')) || 0
          : 0;
        if (
          event.target.getBoundingClientRect().bottom >
          panel.getBoundingClientRect().bottom - fadeSize
        ) {
          context?.setOpen(true);
        }
      }}
    >
      <div
        ref={clipRef}
        className={cn(
          'row-span-full min-h-0 overflow-hidden',
          fade &&
            'scroll-fade scroll-fade-always duration-panel ease-panel scroll-fade-t-0 motion-reduce:transition-none',
          fade && open && 'scroll-fade-b-0',
        )}
      >
        <div ref={bodyRef} className='flow-root'>
          {children}
        </div>
      </div>
    </div>
  );
};
SpoilerContent.displayName = 'SpoilerContent';
