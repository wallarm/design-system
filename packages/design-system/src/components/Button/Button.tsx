import type { ElementType, FC } from 'react';

import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { ButtonBase, type ButtonBaseProps } from '../ButtonBase';
import { buttonVariants } from './classes';

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export type ButtonProps<C extends ElementType = 'button'> = ButtonBaseProps<C> &
  ButtonVariantProps &
  TestableProps;

export const Button: FC<ButtonProps<ElementType>> = ({
  variant = 'primary',
  color = 'brand',
  size = 'large',
  loading = false,
  disabled = false,
  asChild = false,
  as,
  ref,
  className,
  ...props
}) => {
  const isDisabled = loading || disabled;

  return (
    <ButtonBase
      {...props}
      ref={ref}
      as={as}
      className={cn(buttonVariants({ variant, color }), className)}
      size={size}
      loading={loading}
      disabled={isDisabled}
      asChild={asChild}
    />
  );
};

Button.displayName = 'Button';
