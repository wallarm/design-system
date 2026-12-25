import type { FC, HTMLAttributes, Ref } from 'react';

// The Chat parts by file: the Chat index also exports ChatTrigger, which reaches Ark through the
// DS Tooltip.
import { Chat } from '../../../components/Chat/Chat';
import { ChatBody } from '../../../components/Chat/ChatBody';
import { ChatFooter } from '../../../components/Chat/ChatFooter';
import { ChatHeader } from '../../../components/Chat/ChatHeader';
import { ChatHeaderActions } from '../../../components/Chat/ChatHeaderActions';
import { ChatHeaderTitle } from '../../../components/Chat/ChatHeaderTitle';
import { Skeleton } from '../../../components/Skeleton';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';

export interface WallySkeletonProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/**
 * Shared loading surface for the host, remote and assistant runtime. Give its parent a height.
 * The placeholders and mesh stay static so replacing one loading stage with another cannot
 * restart an animation and flash. This non-interactive surface exposes one loading status.
 */
export const WallySkeleton: FC<WallySkeletonProps> = ({
  ref,
  className,
  'data-testid': testId,
  ...props
}) => (
  <div
    role='status'
    aria-label='Loading Wally'
    aria-busy='true'
    {...props}
    ref={ref}
    data-slot='wally-skeleton'
    data-testid={testId}
    className={cn('h-full min-h-0 w-full min-w-0 flex-1', className)}
  >
    <Chat
      background='strong'
      aria-hidden='true'
      data-testid={testId && `${testId}--chat`}
      // Loading-stage handoffs must also suppress the chat frame's enter transition.
      className='animate-none transition-none [&_*]:animate-none! [&_*]:transition-none!'
    >
      <ChatHeader>
        <ChatHeaderTitle>
          <Skeleton width='96px' height='16px' />
        </ChatHeaderTitle>
        <ChatHeaderActions>
          <Skeleton width='28px' height='28px' />
          <Skeleton width='28px' height='28px' />
          <Skeleton width='28px' height='28px' />
        </ChatHeaderActions>
      </ChatHeader>
      <ChatBody>
        <div className='flex flex-col items-center gap-24 pt-103'>
          <div className='flex w-full flex-col items-center gap-12'>
            {/* the greeting's 120 px Wally (120 × 113), so the swap to the empty chat does not move it */}
            <Skeleton
              width='120px'
              height='113px'
              rounded={24}
              data-testid={testId && `${testId}--wally`}
            />
            <Skeleton className='max-w-[90%]' width='280px' height='24px' />
          </div>
          <div className='flex w-full flex-col items-center gap-12'>
            <Skeleton className='max-w-[85%]' width='240px' height='28px' rounded={12} />
            <Skeleton className='max-w-[95%]' width='280px' height='28px' rounded={12} />
            <Skeleton className='max-w-[80%]' width='220px' height='28px' rounded={12} />
          </div>
        </div>
      </ChatBody>
      <ChatFooter>
        <Skeleton width='100%' height='92px' rounded={16} />
        <div className='flex justify-center pb-8'>
          <Skeleton className='max-w-[90%]' width='240px' height='12px' />
        </div>
      </ChatFooter>
    </Chat>
  </div>
);

WallySkeleton.displayName = 'WallySkeleton';
