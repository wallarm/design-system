import type { ComponentPropsWithRef, FC } from 'react';
import { TabsContent as ContentPart } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { useTabsContext } from './TabsContext';

export interface TabsContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>,
    TestableProps {
  value: string;
  asChild?: boolean;
}

/**
 * The tabpanel. It stays in the DOM (hidden) so every tab's aria-controls resolves; its children
 * mount only while it is selected, as components/Tabs. With `asChild` the child is the panel itself.
 */
export const TabsContent: FC<TabsContentProps> = ({ value, className, children, ...props }) => {
  const { value: selected } = useTabsContext();

  return (
    <ContentPart {...props} value={value} className={cn('outline-none', className)}>
      {props.asChild || selected === value ? children : null}
    </ContentPart>
  );
};

TabsContent.displayName = 'TabsContent';
