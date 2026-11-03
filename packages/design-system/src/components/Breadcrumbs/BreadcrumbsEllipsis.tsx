import type { ButtonHTMLAttributes, FC, Ref } from 'react';

import { Ellipsis } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { breadcrumbsEllipsisClasses } from './classes';

export type BreadcrumbsEllipsisProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  /** Additional CSS classes */
  className?: string;
};

/**
 * Ellipsis component for truncated breadcrumbs.
 *
 * Used to indicate that there are hidden breadcrumb levels between
 * the visible ones. Can be clickable to reveal the hidden items.
 *
 * @example
 * ```tsx
 * <BreadcrumbsEllipsis onClick={showMoreItems} />
 * ```
 */
export const BreadcrumbsEllipsis: FC<BreadcrumbsEllipsisProps> = ({ className, ...props }) => {
  const testId = useTestId('ellipsis');

  return (
    <li>
      <button
        type='button'
        className={cn(breadcrumbsEllipsisClasses, className)}
        aria-label='Show more breadcrumbs'
        data-testid={testId}
        {...props}
      >
        <Ellipsis size='md' />
      </button>
    </li>
  );
};

BreadcrumbsEllipsis.displayName = 'BreadcrumbsEllipsis';
