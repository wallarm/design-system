import {
  useContext,
  type ComponentPropsWithoutRef,
  type FC,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { Text, type TextProps } from '../Text';
import { ActionBarContext } from './ActionBarContext';

type TextOwnProps = Pick<TextProps, 'size' | 'color' | 'weight'>;

export interface ActionBarCountProps
  extends Omit<ComponentPropsWithoutRef<'p'>, 'children' | 'color'>, TextOwnProps, TestableProps {
  /** Renders the default "{count} selected" label. */
  count?: number;
  /** Override the entire content (e.g. "5 hosts" instead of "5 selected"). */
  children?: ReactNode;
  ref?: Ref<HTMLParagraphElement>;
}

export const ActionBarCount: FC<ActionBarCountProps> = ({
  count,
  children,
  size = 'sm',
  color = 'primary-alt',
  weight = 'medium',
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('count', testIdProp);

  const context = useContext(ActionBarContext);
  return (
    <Text
      {...rest}
      data-slot='action-bar-count'
      data-testid={testId}
      size={size}
      color={color}
      weight={weight}
      truncate
      asChild
    >
      <p className={cn('tabular-nums', className)}>
        {children ?? `${count ?? context?.count ?? 0} selected`}
      </p>
    </Text>
  );
};

ActionBarCount.displayName = 'ActionBarCount';
