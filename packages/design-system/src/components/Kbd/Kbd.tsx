import type { ComponentProps, FC } from 'react';

import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { kbdVariants } from './classes';

type KbdVariantsProps = VariantProps<typeof kbdVariants>;

type KbdProps = ComponentProps<'kbd'> & KbdVariantsProps & TestableProps;

export const Kbd: FC<KbdProps> = ({ size = 'small', ...props }) => (
  <kbd {...props} data-slot='kbd' className={cn(kbdVariants({ size }))} />
);

Kbd.displayName = 'Kbd';
