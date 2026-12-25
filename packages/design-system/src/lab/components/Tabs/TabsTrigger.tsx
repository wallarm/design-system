import type { ComponentPropsWithRef, FC } from 'react';

import { TabsTrigger as TriggerPart } from '@wallarm-org/behaviors/react';

import { tabsTriggerVariants } from '../../../components/Tabs/classes';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { useTabsContext } from './TabsContext';

export interface TabsTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
}

export const TabsTrigger: FC<TabsTriggerProps> = ({ disabled = false, className, ...props }) => {
  const { size, disabled: allDisabled } = useTabsContext();
  const isDisabled = disabled || allDisabled;

  return (
    <TriggerPart
      {...props}
      disabled={isDisabled}
      // Ark renders aria-disabled on every tab; kept so the state attributes match it.
      aria-disabled={isDisabled}
      className={cn(tabsTriggerVariants({ size }), className)}
      // As components/Tabs, which overrides Ark's single tab stop: every enabled tab takes Tab.
      tabbable
    />
  );
};

TabsTrigger.displayName = 'TabsTrigger';
