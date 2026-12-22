import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { useMergedRef } from '@wallarm-org/behaviors/react';
import { Tag, type TagProps } from '../../../components/Tag';
import type { TestableProps } from '../../../utils/testId';
import { PopoverTrigger } from '../Popover';
import { useOverflowListContext, useOverflowListMoreTriggerRef } from './OverflowListContext';
import { OverflowListMoreCount } from './OverflowListMoreCount';

export interface OverflowListMoreTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'value'>,
    TestableProps {
  /** Defaults to `+<OverflowListMoreCount /> more`. */
  children?: ReactNode;
  size?: TagProps['size'];
  ref?: Ref<HTMLButtonElement>;
}

const DEFAULT_LABEL = (
  <>
    +<OverflowListMoreCount /> more
  </>
);

/** The "+N more" chip: a native button with the DS Tag look. */
export const OverflowListMoreTrigger: FC<OverflowListMoreTriggerProps> = ({
  children = DEFAULT_LABEL,
  size,
  className,
  style,
  ref,
  'data-testid': testId,
  ...props
}) => {
  const { measuring } = useOverflowListContext();
  const triggerRef = useOverflowListMoreTriggerRef();
  const mergedRef = useMergedRef(ref, triggerRef ?? undefined);

  if (measuring) {
    return (
      <Tag size={size} asChild>
        <button {...props} type='button' tabIndex={-1} className={className} style={style}>
          <span>{children}</span>
        </button>
      </Tag>
    );
  }

  return (
    <PopoverTrigger {...props} ref={mergedRef} data-testid={testId} asChild>
      <Tag size={size} asChild>
        <button
          type='button'
          data-slot='overflow-list-more-trigger'
          className={className}
          style={style}
        >
          <span>{children}</span>
        </button>
      </Tag>
    </PopoverTrigger>
  );
};

OverflowListMoreTrigger.displayName = 'OverflowListMoreTrigger';
