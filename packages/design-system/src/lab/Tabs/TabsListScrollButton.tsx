import type { FC } from 'react';
import { cva } from 'class-variance-authority';
import { Button } from '../../components/Button';
import { TABS_SCROLL_BUTTON_WIDTH } from '../../components/Tabs/constants';
import { ChevronLeft, ChevronRight } from '../../icons';
import { cn } from '../../utils/cn';
import { useTabsContext } from './TabsContext';

// Copied from components/Tabs/TabsList/TabsListScrollButton.tsx (file-private there).
const scrollButtonVariants = cva(
  [
    // Layout & positioning
    'absolute top-0 bottom-0',
    // Flexbox
    'flex items-center justify-center',
    // Sizing
    `w-${TABS_SCROLL_BUTTON_WIDTH}`,
    // Colors & backgrounds
    'bg-white',
    // Shadows & borders
    'shadow-[0_-1px_0_0_inset_var(--color-slate-200)]',
    // Transitions & animations
    'transition-opacity duration-200',
    // Interactions
    'cursor-pointer',
    // Z-index
    'z-11',
  ].join(' '),
  {
    variants: {
      side: {
        left: 'left-0',
        right: 'right-0',
      },
      visible: {
        true: 'opacity-100 pointer-events-auto',
        false: 'opacity-0 pointer-events-none',
      },
    },
  },
);

const scrollGradientVariants = cva(
  cn(
    // Layout & positioning
    'absolute top-0 bottom-2',
    // Sizing
    'w-8',
    // Colors & backgrounds
    'from-white to-transparent bg-gradient-to-r',
    // Interactions
    'pointer-events-none',
    // Z-index
    'z-10',
  ),
  {
    variants: {
      side: {
        left: 'right-[-8px] bg-gradient-to-r',
        right: 'left-[-8px] bg-gradient-to-l',
      },
    },
  },
);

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
    <div className={cn(scrollButtonVariants({ side: direction, visible }))}>
      <div className={cn(scrollGradientVariants({ side: direction }))} />
      <Button
        variant='ghost'
        color='neutral'
        size='small'
        onClick={handleClick}
        aria-label={direction === 'left' ? 'Scroll left' : 'Scroll right'}
      >
        <Icon className='text-slate-900' />
      </Button>
    </div>
  );
};

TabsListScrollButton.displayName = 'TabsListScrollButton';
