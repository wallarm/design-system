import type { FC, MouseEvent, ReactNode, Ref } from 'react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { Skeleton } from '../Skeleton';
import { DrawerClose } from './DrawerClose';
import { DrawerDescription } from './DrawerDescription';
import { DrawerFooter } from './DrawerFooter';
import { DrawerHeader } from './DrawerHeader';
import { DrawerTitle } from './DrawerTitle';

export interface DrawerSkeletonProps extends TestableProps {
  /** A real title, shown as text: the dialog's accessible name from the first frame. */
  title: ReactNode;
  /** A real description; omit it when the panel's header has none. */
  description?: ReactNode;
  /** Body placeholder; default two field rows (a label bar and an input bar). */
  children?: ReactNode;
  /** Footer placeholder; default two button bars; `null` renders no footer. */
  footer?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

const FIELD_ROW = (
  <div aria-hidden className='flex flex-col gap-4'>
    <Skeleton width='40px' height='19px' rounded={4} />
    <Skeleton width='100%' height='36px' rounded={8} />
  </div>
);

const DEFAULT_ROWS = (
  <>
    {FIELD_ROW}
    {FIELD_ROW}
  </>
);

const DEFAULT_FOOTER = (
  <div aria-hidden className='flex gap-8'>
    <Skeleton width='96px' height='36px' rounded={8} />
    <Skeleton width='96px' height='36px' rounded={8} />
  </div>
);

/**
 * The whole panel of a `Drawer` or `Dialog` while its code loads, rendered alone inside the root's
 * content. The title and description are text, so the dialog is named from the first frame and the
 * header does not change when the panel replaces the skeleton. Nothing inside is tabbable: focus
 * stays on the content, which outlives the swap. Render it as a framed overlay's `skeleton`
 * (`defineOverlay(load, { frame, skeleton })` from `/OverlayManager`), which swaps the panel in and
 * moves focus to it; a swap written by hand leaves focus on the content. Its × takes no consumer
 * attributes: the root's `onOpenChange(false)` reports its click with every other dismissal. See
 * `./ANALYTICS_GAPS.md`.
 */
export const DrawerSkeleton: FC<DrawerSkeletonProps> = ({
  title,
  description,
  children = DEFAULT_ROWS,
  footer = DEFAULT_FOOTER,
  ref,
  'data-testid': testIdProp,
}) => {
  const testId = useTestId('skeleton', testIdProp);

  // A press that does not end in a click would leave focus on the ×, which goes with the skeleton.
  const handleMouseDown = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  return (
    <div
      ref={ref}
      data-testid={testId}
      data-slot='drawer-skeleton'
      className={cn('flex flex-1 min-h-0 flex-col')}
    >
      <TestIdProvider value={testId}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
          {/* Explicit, so the header adds no tabbable ×: it would take the initial focus and drop it
              to <body> at the swap. Mouse users close here; keyboard users press Escape. */}
          <DrawerClose tabIndex={-1} onMouseDown={handleMouseDown} />
        </DrawerHeader>

        {/* Not DrawerBody: its scroll viewport is tabbable until it measures no overflow, so the
            initial focus would land there and drop to <body> at the swap. */}
        <div
          data-testid={testId && `${testId}--body`}
          className={cn(
            'flex-1 min-h-0 overflow-hidden',
            'flex flex-col gap-16',
            'px-24 pt-8 pb-8',
          )}
        >
          {children}
        </div>

        {footer !== null && <DrawerFooter>{footer}</DrawerFooter>}
      </TestIdProvider>
    </div>
  );
};

DrawerSkeleton.displayName = 'DrawerSkeleton';
