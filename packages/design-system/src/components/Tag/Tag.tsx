import type { FC, HTMLAttributes, MouseEvent, PropsWithChildren, Ref } from 'react';

import { Slot } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { type BadgeProps, badgeVariants } from '../Badge';
import { tagVariants } from './classes';

type TagNativeProps = Omit<HTMLAttributes<HTMLDivElement>, 'className'>;

type TagVariantProps = VariantProps<typeof tagVariants>;

interface TagBaseProps {
  size?: BadgeProps['size'];
  disabled?: boolean;
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export type TagProps = TagNativeProps &
  TagVariantProps &
  TagBaseProps &
  PropsWithChildren &
  TestableProps;

export const Tag: FC<TagProps> = ({
  size = 'medium',
  disabled = false,
  asChild = false,
  children,
  onClick,
  ref,
  'data-testid': testIdProp,
  ...props
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;
  const Comp = asChild ? Slot : 'div';

  const handleClick = onClick
    ? (event: MouseEvent<HTMLDivElement>) => {
        // Skip when the click originated from a nested interactive control
        // (e.g. TagClose) so the remove button doesn't double-fire select.
        const nested = (event.target as HTMLElement).closest('button, a, [role="button"]');
        if (nested && nested !== event.currentTarget && event.currentTarget.contains(nested)) {
          return;
        }
        onClick(event);
      }
    : undefined;
  return (
    <TestIdProvider value={testId}>
      <Comp
        {...props}
        ref={ref}
        className={cn(
          tagVariants({ disabled }),
          badgeVariants({
            color: 'slate',
            type: 'secondary',
            textVariant: 'default',
            muted: false,
            size,
          }),
        )}
        data-slot='tag'
        data-testid={testId}
        data-disabled={disabled ? 'true' : undefined}
        tabIndex={disabled ? -1 : 0}
        onClick={handleClick}
      >
        {children}
      </Comp>
    </TestIdProvider>
  );
};

Tag.displayName = 'Tag';
