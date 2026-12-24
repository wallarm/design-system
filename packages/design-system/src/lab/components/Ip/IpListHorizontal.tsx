import { type ComponentProps, type FC, Fragment, type ReactElement, type Ref } from 'react';

import { useMergedRef } from '@wallarm-org/behaviors/react';

import { OVERFLOW_RESERVE_SPACE } from '../../../components/Ip/IpList/constants';
import { IpListOverflowBadge } from '../../../components/Ip/IpList/IpListOverflowBadge';
import { IpListSeparator } from '../../../components/Ip/IpList/IpListSeparator';
import { VStack } from '../../../components/Stack';
import { useOverflowItems } from '../../../hooks/useOverflowItems';
import { cn } from '../../../utils/cn';
import { Popover, PopoverContent, PopoverTrigger } from '../Popover';

export interface IpListHorizontalProps extends ComponentProps<'div'> {
  ref?: Ref<HTMLDivElement>;
  testId?: string;
  items: ReactElement[];
}

const renderItem = (item: ReactElement) => item;
const renderOverflow = (hidden: ReactElement[]) => <IpListOverflowBadge count={hidden.length} />;

export const IpListHorizontal: FC<IpListHorizontalProps> = ({
  ref,
  testId,
  items,
  className,
  ...props
}) => {
  const { containerRef, visibleItems, hiddenItems, MeasurementContainer } = useOverflowItems({
    items,
    renderItem,
    overflowRenderer: renderOverflow,
    reserveSpace: OVERFLOW_RESERVE_SPACE,
  });
  const mergedRef = useMergedRef<HTMLDivElement>(containerRef, ref);

  const overflowTriggerTestId = testId ? `${testId}-overflow-trigger` : undefined;
  const overflowContentTestId = testId ? `${testId}-overflow-content` : undefined;
  const badge = (
    <IpListOverflowBadge
      count={hiddenItems.length}
      className='cursor-pointer'
      data-testid={overflowTriggerTestId}
    />
  );

  return (
    <>
      <MeasurementContainer />
      <div
        {...props}
        ref={mergedRef}
        data-slot='ip-list'
        data-type='horizontal'
        data-testid={testId}
        // `w-full` pins the width to the parent track, so the list reflows when it widens (DS).
        className={cn('flex w-full max-w-full min-w-0 items-center gap-6', className)}
      >
        {visibleItems.map((item, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: order-preserving prefix slice from useOverflowItems
          <Fragment key={i}>
            {i > 0 && <IpListSeparator />}
            <div className='shrink-0'>{item}</div>
          </Fragment>
        ))}
        {hiddenItems.length > 0 && (
          <>
            <IpListSeparator />
            <Popover>
              <PopoverTrigger asChild>{badge}</PopoverTrigger>
              <PopoverContent
                minHeight='auto'
                maxHeight='320px'
                minWidth='auto'
                data-testid={overflowContentTestId}
              >
                <VStack gap={8}>{hiddenItems}</VStack>
              </PopoverContent>
            </Popover>
          </>
        )}
      </div>
    </>
  );
};

IpListHorizontal.displayName = 'IpListHorizontal';
