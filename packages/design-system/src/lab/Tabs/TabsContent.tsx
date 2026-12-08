import { type ComponentPropsWithRef, type FC, useState } from 'react';
import { TabsContent as ContentPart } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { useTabsContext } from './TabsContext';

export interface TabsContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>,
    TestableProps {
  value: string;
  /** Children mount on the panel's first selection and then stay mounted while hidden (DS `unmountOnExit={false}`). */
  keepMounted?: boolean;
  asChild?: boolean;
}

/**
 * The tabpanel. It stays in the DOM (hidden) so every tab's aria-controls resolves; its children
 * mount only while it is selected, as components/Tabs; `keepMounted` keeps them after the first
 * selection. With `asChild` the child is the panel itself.
 */
export const TabsContent: FC<TabsContentProps> = ({
  value,
  keepMounted = false,
  className,
  children,
  ...props
}) => {
  const { value: selected } = useTabsContext();
  const [visited, setVisited] = useState(false);
  const shown = selected === value;
  if (keepMounted && shown && !visited) setVisited(true);

  return (
    // Ark's panel is always a tab stop; the primitive's (UI SDK) only while it holds no focusable.
    <ContentPart tabIndex={0} {...props} value={value} className={cn('outline-none', className)}>
      {props.asChild || shown || (keepMounted && visited) ? children : null}
    </ContentPart>
  );
};

TabsContent.displayName = 'TabsContent';
