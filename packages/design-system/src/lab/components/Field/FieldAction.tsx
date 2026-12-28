import type { ButtonHTMLAttributes, FC, Ref } from 'react';

import { Slot } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';

import { fieldActionClassNames } from '../../../components/Field/classes';
import { linkVariants } from '../../../components/Link/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

type FieldActionNativeProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'color' | 'disabled' | 'type'
>;

export type FieldActionColor = NonNullable<VariantProps<typeof linkVariants>['type']>;

export interface FieldActionProps extends FieldActionNativeProps {
  asChild?: boolean;
  /** The link color (DS `linkVariants` type); the button is always `type="button"`. */
  color?: FieldActionColor;
  ref?: Ref<HTMLButtonElement>;
}

/** A link-styled button beside the label. `type="button"`: DS has none, so it submits its form (R61). */
export const FieldAction: FC<FieldActionProps> = ({
  asChild = false,
  color = 'default',
  ...props
}) => {
  const testId = useTestId('action');
  const className = cn(
    linkVariants({ type: color, weight: 'medium', size: 'sm' }),
    fieldActionClassNames,
  );

  // asChild: the child's element and its own `type`, if any.
  if (asChild) return <Slot {...props} data-testid={testId} className={className} />;
  return <button {...props} type='button' data-testid={testId} className={className} />;
};

FieldAction.displayName = 'FieldAction';
