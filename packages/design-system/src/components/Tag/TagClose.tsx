import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';

import { X } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface TagCloseProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>, TestableProps {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export const TagClose: FC<TagCloseProps> = ({
  children,
  className,
  'data-testid': testIdProp,
  ref,
  ...rest
}) => {
  const testId = useTestId('close', testIdProp);

  return (
    <button
      type='button'
      aria-label='Remove tag'
      {...rest}
      ref={ref}
      data-slot='tag-close'
      data-testid={testId}
      className={cn(
        'inline-flex cursor-pointer items-center rounded-4 transition-[color,background-color,box-shadow] focus:outline-none',
        'hover:bg-states-primary-hover active:bg-states-primary-pressed',
        'focus-visible:ring-3 focus-visible:ring-focus-primary',
        className,
      )}
    >
      {children ?? <X size='sm' />}
    </button>
  );
};

TagClose.displayName = 'TagClose';
