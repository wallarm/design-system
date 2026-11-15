import { type ComponentPropsWithRef, type FC, useLayoutEffect, useRef, useState } from 'react';
import { TabsList as ListPart, useMergedRef } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useTabsContext } from './TabsContext';
import { TabsIndicator } from './TabsIndicator';
import { TabsListScrollButton } from './TabsListScrollButton';

// Copied from components/Tabs/TabsList/TabsList.tsx (file-private there; its size variants are empty).
const tabsListClasses = cn(
  // Layout & positioning
  'relative flex items-center',
  // Spacing
  'px-24 gap-4',
  // Shadows & borders
  'border-b-1 border-border-primary-light',
);

export type TabsListProps = ComponentPropsWithRef<'div'> & TestableProps & { asChild?: boolean };

/**
 * The tab bar: a layout wrapper (`data-slot='tabs-list'`, which DS CSS such as Drawer's selects on)
 * holding the scroll buttons and the scroll area, and inside it the `tablist` that gets `ref` and
 * the consumer's props (`aria-label`, `className`, …), as components/Tabs puts them.
 */
export const TabsList: FC<TabsListProps> = ({
  className,
  children,
  ref,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('list');
  // A consumer's data-testid goes on the tablist with the rest of its props.
  const tablistTestId = useTestId('tablist', ownTestId);
  const { scrollRef } = useTabsContext();
  const listRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRef<HTMLDivElement>(listRef, ref);

  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // ponytail: overflow tracking copied from components/Tabs; no behavior covers scroll state yet.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const checkOverflow = () => {
      const overflow = list.scrollWidth > list.clientWidth;
      setHasOverflow(overflow);
      if (!overflow) {
        setCanScrollLeft(false);
        setCanScrollRight(false);
      }
    };
    checkOverflow();
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!hasOverflow) return;
    const el = scrollRef.current;
    if (!el) return;
    const updateScrollButtons = () => {
      setCanScrollLeft(el.scrollLeft > 0);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    updateScrollButtons();
    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(el);
    el.addEventListener('scroll', updateScrollButtons);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', updateScrollButtons);
    };
  }, [scrollRef, hasOverflow]);

  return (
    <div className={cn('relative')} data-slot='tabs-list' data-testid={testId}>
      {hasOverflow && <TabsListScrollButton direction='left' visible={canScrollLeft} />}
      <div
        ref={scrollRef}
        className={cn(
          // Overflow & scrolling
          'overflow-x-auto',
          // Hide scrollbar
          '[&::-webkit-scrollbar]:hidden',
          '[-ms-overflow-style:none]',
          '[scrollbar-width:none]',
        )}
      >
        <ListPart
          {...props}
          ref={mergedRef}
          data-testid={tablistTestId}
          className={cn(tabsListClasses, className)}
        >
          {children}
          <TabsIndicator />
        </ListPart>
      </div>
      {hasOverflow && <TabsListScrollButton direction='right' visible={canScrollRight} />}
    </div>
  );
};

TabsList.displayName = 'TabsList';
