import { type ComponentPropsWithRef, type FC, useRef, useState } from 'react';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { TabsRoot } from '@wallarm-org/behaviors/react';
import type {
  TabsSize as DsTabsSize,
  TabsVariant as DsTabsVariant,
} from '../../components/Tabs/types';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { TabsContext } from './TabsContext';

export type TabsSize = DsTabsSize;
export type TabsVariant = DsTabsVariant;
/** `imperative`: an agent's `setValue`. */
export type TabsValueChangeReason = 'item-press' | 'list-navigation' | 'imperative';
export type TabsValueChangeDetails = ChangeDetails<TabsValueChangeReason>;

export interface TabsProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>,
    TestableProps {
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
  value,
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
  // ponytail: the lab keeps the uncontrolled value itself (the primitive is always controlled) so
  // TabsContent can mount only the selected panel; a public state read from the kernel removes it.
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const current = value === undefined ? uncontrolled : value;

  const handleValueChange = (next: string, given: ChangeDetails<string>) => {
    // Never `find-in-page`: these tabs don't pass `findable`.
    const details = given as TabsValueChangeDetails;
    onValueChange?.(next, details);
    if (!details.canceled && value === undefined) setUncontrolled(next);
  };

  return (
    <TestIdProvider value={testId}>
      <TabsContext value={{ scrollRef, size, variant, disabled, value: current }}>
        <TabsRoot
          {...props}
          // Ark's natively disabled tabs, out of the arrows' reach (the primitive's default is UI SDK's).
          focusableWhenDisabled={false}
          data-testid={testId}
          className={cn('relative', className)}
          value={current}
          onValueChange={handleValueChange}
        />
      </TabsContext>
    </TestIdProvider>
  );
};

Tabs.displayName = 'Tabs';
