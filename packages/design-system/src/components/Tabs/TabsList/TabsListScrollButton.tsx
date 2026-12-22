import type { FC } from 'react';

import { ChevronLeft, ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { Button } from '../../Button';
import { tabsScrollButtonVariants, tabsScrollGradientVariants } from '../classes';
import { useTabsSharedContext } from '../TabsSharedContext';

interface TabsListScrollButtonProps {
  direction: 'left' | 'right';
  visible: boolean;
}

export const TabsListScrollButton: FC<TabsListScrollButtonProps> = ({ direction, visible }) => {
  const { scrollRef } = useTabsSharedContext();

  const handleClick = () => {
    const el = scrollRef.current;
    if (!el) return;
    const step = el.clientWidth ?? 200;
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const Icon = direction === 'left' ? ChevronLeft : ChevronRight;

  return (
    <div className={cn(tabsScrollButtonVariants({ side: direction, visible }))}>
      <div className={cn(tabsScrollGradientVariants({ side: direction }))} />

      <Button
        variant='ghost'
        color='neutral'
        size='small'
        onClick={handleClick}
        aria-label={direction === 'left' ? 'Scroll left' : 'Scroll right'}
      >
        <Icon className='text-text-primary' />
      </Button>
    </div>
  );
};

TabsListScrollButton.displayName = 'TabsListScrollButton';
