import type { ButtonHTMLAttributes, FC, FocusEvent, ReactNode } from 'react';

import { Tabs as ArkUiTabs } from '@ark-ui/react/tabs';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { tabsTriggerVariants } from './classes';
import { useTabsSharedContext } from './TabsSharedContext';

type TabsTriggerNativeProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onFocus' | 'children'
>;

export interface TabsTriggerProps extends TabsTriggerNativeProps, TestableProps {
  children: ReactNode;
  value: string;
  asChild?: boolean;
  onFocus?: (e: FocusEvent<HTMLButtonElement>) => void;
}

export const TabsTrigger: FC<TabsTriggerProps> = ({
  children,
  value,
  disabled = false,
  asChild = false,
  className,
  onFocus,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('trigger', testIdProp);
  const { size } = useTabsSharedContext();

  return (
    <ArkUiTabs.Trigger
      {...rest}
      className={cn(tabsTriggerVariants({ size }), className)}
      data-testid={testId}
      value={value}
      disabled={disabled}
      asChild={asChild}
      onFocus={onFocus}
      tabIndex={0}
    >
      {children}
    </ArkUiTabs.Trigger>
  );
};

TabsTrigger.displayName = 'TabsTrigger';
