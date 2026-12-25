import type { FC, MouseEventHandler } from 'react';

import { ChevronDown } from '../../../icons/ChevronDown';
import { cn } from '../../../utils/cn';
import type { FoldRegion } from '../lib/foldUtils';
import { getFoldSummaryLabel } from '../lib/foldUtils';

export const FoldToggle: FC<{
  fold: FoldRegion;
  isCollapsed: boolean;
  onToggle: () => void;
  /** Default `data-testid`; `fold.toggleProps['data-testid']` still wins. */
  testId?: string;
}> = ({ fold, isCollapsed, onToggle, testId }) => {
  const lineCount = fold.endLine - fold.startLine + 1;
  const label = getFoldSummaryLabel(fold, lineCount);
  const ariaLabel = isCollapsed ? `Expand ${label}` : `Collapse ${label}`;
  const { className, onClick, ...toggleProps } = fold.toggleProps ?? {};

  const handleClick: MouseEventHandler<HTMLButtonElement> = event => {
    onToggle();
    onClick?.(event);
  };

  return (
    <button
      type='button'
      className={cn(
        'flex h-16 w-16 cursor-pointer items-center justify-center rounded-2 text-text-secondary transition-colors hover:bg-states-primary-hover hover:text-text-primary',
        className,
      )}
      aria-expanded={!isCollapsed}
      aria-label={ariaLabel}
      data-testid={testId}
      {...toggleProps}
      onClick={handleClick}
    >
      <ChevronDown
        className={cn(
          'transition-[rotate] duration-hover ease-out motion-reduce:transition-none',
          isCollapsed && '-rotate-90',
        )}
      />
    </button>
  );
};

FoldToggle.displayName = 'FoldToggle';
