import type { ElementType, FC, Ref } from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import type { PolymorphicComponentProps } from '../Polymorphic';

const textVariants = cva('font-sans-display break-words', {
  variants: {
    size: {
      xs: 'text-xs',
      sm: 'text-sm',
      md: 'text-md',
      lg: 'text-base',
      xl: 'text-lg leading-xl',
    },
    weight: {
      light: 'font-light',
      regular: 'font-normal',
      medium: 'font-medium',
      bold: 'font-bold',
    },
    color: {
      primary: 'text-text-primary',
      'primary-alt': 'text-text-primary-alt',
      secondary: 'text-text-secondary',
      'secondary-alt': 'text-text-secondary-alt',
      'tertiary-alt': 'text-text-tertiary-alt',
      danger: 'text-text-danger',
      inherit: 'text-inherit',
    },
    align: {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
    },
    inline: {
      true: 'inline',
    },
    grow: {
      true: 'w-full flex-1',
    },
    truncate: {
      true: 'truncate',
      false: 'whitespace-pre-wrap',
    },
    decoration: {
      dashed: 'underline decoration-dashed underline-offset-2',
    },
    lineHeight: {
      none: 'leading-none',
      tight: 'leading-tight',
      snug: 'leading-snug',
      normal: 'leading-normal',
      relaxed: 'leading-relaxed',
    },
    textTransform: {
      uppercase: 'uppercase',
      lowercase: 'lowercase',
      capitalize: 'capitalize',
      none: 'normal-case',
    },
  },
});

type TextVariantProps = VariantProps<typeof textVariants>;

export interface TextBaseProps {
  asChild?: boolean;
  lineClamp?: number;
  ref?: Ref<HTMLElement>;
}

type TextOwnProps = TextVariantProps & TextBaseProps & TestableProps;

export type TextProps<C extends ElementType = 'p'> = PolymorphicComponentProps<C, TextOwnProps>;

export const Text: FC<PolymorphicComponentProps<ElementType, TextOwnProps>> = ({
  as = 'p',
  size = 'lg',
  weight = 'regular',
  color = 'inherit',
  truncate = false,
  asChild = false,
  inline,
  grow = false,
  align,
  decoration,
  lineHeight,
  lineClamp,
  textTransform,
  ...props
}) => {
  const Comp = asChild ? Slot : as;
  const lineClampClass = lineClamp ? `line-clamp-${lineClamp}` : '';

  return (
    <Comp
      {...props}
      className={cn(
        textVariants({
          size,
          weight,
          color,
          inline,
          truncate,
          align,
          grow,
          decoration,
          lineHeight,
          textTransform,
        }),
        !truncate && !lineClamp && 'text-pretty',
        lineClampClass,
      )}
    />
  );
};

Text.displayName = 'Text';
