import { type ComponentPropsWithRef, type FC, useLayoutEffect, useRef, useState } from 'react';

import { TabsList as ListPart, TabsIndicator, useMergedRef } from '@wallarm-org/behaviors/react';

import {
  tabsListIndicatorVariants,
  tabsListScrollAreaClassNames,
  tabsListVariants,
} from '../../../components/Tabs/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useTabsContext } from './TabsContext';
import { TabsListScrollButton } from './TabsListScrollButton';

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
  const { scrollRef, size, variant } = useTabsContext();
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
      <div ref={scrollRef} className={tabsListScrollAreaClassNames}>
        <ListPart
          {...props}
          ref={mergedRef}
          data-testid={tablistTestId}
          className={cn(tabsListVariants({ size }), className)}
        >
          {children}
          {/* The primitive's indicator writes Ark's inline position and move-only transition. */}
          <TabsIndicator className={tabsListIndicatorVariants({ variant })} />
        </ListPart>
      </div>
      {hasOverflow && <TabsListScrollButton direction='right' visible={canScrollRight} />}
    </div>
  );
};

TabsList.displayName = 'TabsList';
