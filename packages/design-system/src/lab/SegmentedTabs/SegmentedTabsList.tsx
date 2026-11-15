import type { ComponentPropsWithRef, FC } from 'react';
import { TabsList as ListPart } from '@wallarm-org/behaviors/react';
import {
  segmentedControlIndicatorClassNames,
  segmentedControlVariants,
} from '../../components/SegmentedControl/classes';
import { cn } from '../../utils/cn';
import { TabsIndicator } from '../Tabs/TabsIndicator';
import { useSegmentedTabsFullWidth } from './SegmentedTabsContext';

export type SegmentedTabsListProps = ComponentPropsWithRef<'div'> & { asChild?: boolean };

/** The `tablist` (gets `ref` and the consumer's props) with the sliding pill under the selected tab. */
export const SegmentedTabsList: FC<SegmentedTabsListProps> = ({
  className,
  children,
  ...props
}) => {
  const fullWidth = useSegmentedTabsFullWidth();

  return (
    <ListPart
      {...props}
      className={cn(segmentedControlVariants(), fullWidth && 'w-full', className)}
    >
      {children}
      <TabsIndicator className={segmentedControlIndicatorClassNames} />
    </ListPart>
  );
};

SegmentedTabsList.displayName = 'SegmentedTabsList';
