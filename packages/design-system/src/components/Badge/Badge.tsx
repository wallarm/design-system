import {
  type FC,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type PropsWithChildren,
  type Ref,
} from 'react';

import { Slot } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { isIconOnly } from '../../utils/isIconOnly';
import type { TestableProps } from '../../utils/testId';
import { badgeVariants } from './classes';

type BadgeNativeProps = HTMLAttributes<HTMLDivElement>;

type BadgeVariantProps = VariantProps<typeof badgeVariants>;

interface BadgeBaseProps {
  ref?: Ref<HTMLDivElement>;
  asChild?: boolean;
}

export type BadgeProps = BadgeNativeProps &
  BadgeVariantProps &
  BadgeBaseProps &
  PropsWithChildren &
  TestableProps;

export const Badge: FC<BadgeProps> = ({
  ref,
  className,
  variant = 'default',
  size = 'medium',
  type = 'solid',
  color = 'slate',
  muted = false,
  textVariant = 'default',
  asChild = false,
  children,
  onClick,
  onKeyDown,
  ...props
}) => {
  const badgeClasses = cn(
    badgeVariants({
      variant,
      size,
      type,
      color,
      muted,
      textVariant,
      isIconOnly: isIconOnly(children),
      isClickable: !!onClick,
    }),
    className,
  );

  const nativeChild =
    asChild &&
    isValidElement<{ href?: string }>(children) &&
    (children.type === 'button' ||
      (children.type === 'a' && children.props.href !== undefined) ||
      children.type === 'input');
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onClick || event.target !== event.currentTarget) return;
    // Slotted native controls supply their own keyboard click.
    if (event.currentTarget.matches('button, a[href], input')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) event.currentTarget.click();
    }
  };

  const Comp = asChild ? Slot : 'div';

  return (
    <Comp
      role={onClick && !nativeChild ? 'button' : undefined}
      tabIndex={onClick && !nativeChild ? 0 : undefined}
      {...props}
      ref={ref}
      className={badgeClasses}
      data-slot='badge'
      data-type={type}
      onClick={onClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </Comp>
  );
};

Badge.displayName = 'Badge';
