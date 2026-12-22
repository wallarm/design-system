import type { FC, HTMLAttributes } from 'react';

import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { inputGroupVariants } from './classes';

export type InputGroupSize = NonNullable<VariantProps<typeof inputGroupVariants>['size']>;

type InputGroupProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof inputGroupVariants> &
  TestableProps;

export const InputGroup: FC<InputGroupProps> = ({
  'data-testid': testId,
  size = 'default',
  className,
  ...props
}) => (
  <TestIdProvider value={testId}>
    <div
      data-slot='input-group'
      data-testid={testId}
      data-size={size}
      role='group'
      className={cn(inputGroupVariants({ size }), className)}
      {...props}
    />
  </TestIdProvider>
);

InputGroup.displayName = 'InputGroup';
