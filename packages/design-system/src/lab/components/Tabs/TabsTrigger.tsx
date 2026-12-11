import type { ComponentPropsWithRef, FC, FocusEvent } from 'react';
import { TabsTrigger as TriggerPart } from '@wallarm-org/behaviors/react';
import { tabsTriggerVariants } from '../../../components/Tabs/classes';
import { TABS_SCROLL_BUTTON_WIDTH } from '../../../components/Tabs/constants';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { useTabsContext } from './TabsContext';

export interface TabsTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>,
    TestableProps {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
}

export const TabsTrigger: FC<TabsTriggerProps> = ({
  disabled = false,
  className,
  onFocus,
  ...props
}) => {
  const { scrollRef, size, disabled: allDisabled } = useTabsContext();
  const isDisabled = disabled || allDisabled;

  // Keeps the focused tab inside the scroll area, past the scroll buttons (as components/Tabs).
  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(event);
    const parent = scrollRef.current;
    if (!parent) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    if (rect.left < parentRect.left) {
      parent.scrollBy({
        left: rect.left - parentRect.left - TABS_SCROLL_BUTTON_WIDTH,
        behavior: 'smooth',
      });
    }
    if (rect.right > parentRect.right) {
      parent.scrollBy({
        left: rect.right - parentRect.right + TABS_SCROLL_BUTTON_WIDTH,
        behavior: 'smooth',
      });
    }
  };

  return (
    <TriggerPart
      {...props}
      disabled={isDisabled}
      // Ark renders aria-disabled on every tab; kept so the state attributes match it.
      aria-disabled={isDisabled}
      className={cn(tabsTriggerVariants({ size }), className)}
      onFocus={handleFocus}
      // As components/Tabs, which overrides Ark's single tab stop: every enabled tab takes Tab.
      tabbable
    />
  );
};

TabsTrigger.displayName = 'TabsTrigger';
