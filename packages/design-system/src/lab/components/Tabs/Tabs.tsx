import { type ComponentPropsWithRef, type FC, useRef } from 'react';

import type { ChangeDetails } from '@wallarm-org/behaviors';
import { TabsRoot } from '@wallarm-org/behaviors/react';

import type {
  TabsSize as DsTabsSize,
  TabsVariant as DsTabsVariant,
} from '../../../components/Tabs/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { TabsContext } from './TabsContext';

export type TabsSize = DsTabsSize;
export type TabsVariant = DsTabsVariant;
/** `imperative`: an agent's `setValue`. */
export type TabsValueChangeReason = 'item-press' | 'list-navigation' | 'imperative';
export type TabsValueChangeDetails = ChangeDetails<TabsValueChangeReason>;

export interface TabsProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  /** The selected tab; `null` selects none. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current tab. */
  onValueChange?: (value: string, details: TabsValueChangeDetails) => void;
  /** `automatic` (default) selects the tab the arrows move to; `manual` waits for Enter or Space. */
  activationMode?: 'automatic' | 'manual';
  size?: TabsSize;
  variant?: TabsVariant;
  /** Disables every trigger. */
  disabled?: boolean;
  asChild?: boolean;
}

export const Tabs: FC<TabsProps> = ({
  defaultValue = null,
  onValueChange,
  size = 'medium',
  variant = 'default',
  disabled = false,
  className,
  'data-testid': testId,
  ...props
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <TestIdProvider value={testId}>
      <TabsContext value={{ scrollRef, size, variant, disabled }}>
        <TabsRoot
          {...props}
          // A controlled root takes no default (the behavior warns on both).
          defaultValue={props.value === undefined ? defaultValue : undefined}
          // Ark's natively disabled tabs, out of the arrows' reach (the primitive's default is UI SDK's).
          focusableWhenDisabled={false}
          // Ark selects nothing without a default (the primitive's default picks the first tab).
          autoSelect={false}
          data-testid={testId}
          className={cn('relative', className)}
          // Never `find-in-page` or `item-removed`: these tabs don't pass `findable`, and don't
          // auto-select. An agent's `setValue` reports `imperative`.
          onValueChange={
            onValueChange &&
            ((next, details) => {
              if (details.reason !== 'find-in-page' && details.reason !== 'item-removed') {
                onValueChange(next, details);
              }
            })
          }
        />
      </TabsContext>
    </TestIdProvider>
  );
};

Tabs.displayName = 'Tabs';
