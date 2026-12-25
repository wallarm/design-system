import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { EmptyState, type EmptyStateProps } from '../EmptyState';
import { Skeleton } from '../Skeleton';
import { useNotificationCenterContext } from './NotificationCenter';

export type NotificationCenterBodyProps = HTMLAttributes<HTMLDivElement> &
  TestableProps & {
    children: ReactNode;
    ref?: Ref<HTMLDivElement>;
  };

/** The scrolling area under the header (or tabs). Holds a list, an empty state or a skeleton. */
export const NotificationCenterBody: FC<NotificationCenterBodyProps> = ({
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { testId: rootTestId } = useNotificationCenterContext();
  const testId = useTestId('body', testIdProp ?? (rootTestId && `${rootTestId}--body`));

  return (
    <div
      tabIndex={-1}
      {...props}
      data-slot='notification-center-body'
      data-testid={testId}
      className={cn(
        'min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-contain px-12 pt-4 pb-16 scroll-fade-36',
        className,
      )}
    >
      {/* Derive list items from the root id even inside tabs. */}
      <TestIdProvider value={rootTestId}>{children}</TestIdProvider>
    </div>
  );
};

NotificationCenterBody.displayName = 'NotificationCenterBody';

export type NotificationCenterEmptyProps = Omit<EmptyStateProps, 'type'>;

/** Empty (and error) state for a body. Compose it from `EmptyState` parts. */
export const NotificationCenterEmpty: FC<NotificationCenterEmptyProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => (
  <EmptyState
    {...props}
    type='collection-empty'
    data-testid={useTestId('empty', testIdProp)}
    className={cn('pt-24 pb-40', className)}
  />
);

NotificationCenterEmpty.displayName = 'NotificationCenterEmpty';

export interface NotificationCenterSkeletonProps
  extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /** Number of placeholder rows. */
  rows?: number;
}

export const NotificationCenterSkeleton: FC<NotificationCenterSkeletonProps> = ({
  ref,
  rows = 4,
  className,
  'data-testid': testIdProp,
  ...props
}) => (
  <div
    aria-busy
    {...props}
    ref={ref}
    data-slot='notification-center-skeleton'
    data-testid={useTestId('skeleton', testIdProp)}
    className={cn('flex flex-col gap-4', className)}
  >
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className='flex flex-col gap-2 p-6'>
        <div className='flex items-center justify-between gap-8'>
          <Skeleton width='60%' height='14px' rounded={4} />
          <Skeleton width='32px' height='12px' rounded={4} />
        </div>
        <Skeleton width='90%' height='12px' rounded={4} />
      </div>
    ))}
  </div>
);

NotificationCenterSkeleton.displayName = 'NotificationCenterSkeleton';
