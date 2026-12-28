import type { FC } from 'react';

import type { VariantProps } from 'class-variance-authority';

import type { buttonVariants } from '../../../components/Button/classes';
import { buttonPartRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { ButtonBase, type ButtonBaseProps } from './ButtonBase';

/** The DS `ButtonProps` without `as` (use `asChild`), plus `focusableWhenDisabled`. */
export type ButtonProps = ButtonBaseProps & VariantProps<typeof buttonVariants> & TestableProps;

/**
 * The DS `Button` on the behaviors `button` primitive, through the lab `ButtonBase`; colors from
 * `buttonPartRecipe` (the DS `buttonVariants` plus the `aria-disabled` look a loading button needs).
 */
export const Button: FC<ButtonProps> = ({
  variant = 'primary',
  color = 'brand',
  className,
  ...props
}) => <ButtonBase {...props} className={cn(buttonPartRecipe({ variant, color }), className)} />;

Button.displayName = 'Button';
