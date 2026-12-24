import type { FC } from 'react';

import { Button } from '../../../components/Button';
import {
  tabsScrollButtonVariants,
  tabsScrollGradientVariants,
} from '../../../components/Tabs/classes';
import { ChevronLeft, ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { useTabsContext } from './TabsContext';

interface TabsListScrollButtonProps {
  direction: 'left' | 'right';
  visible: boolean;
}

export const TabsListScrollButton: FC<TabsListScrollButtonProps> = ({ direction, visible }) => {
  const { scrollRef } = useTabsContext();

  const handleClick = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -el.clientWidth : el.clientWidth,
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
