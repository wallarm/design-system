import type { ReactNode } from 'react';

import { ChevronUpDown } from '../../../../icons';
import { Button } from '../../Button';
import { Code } from '../../Code';
import { Text } from '../../Text';
import { TopHeaderSeparator } from '../../TopHeader';
import { StoryCommand } from './_storyCommand';
import { NotificationsInbox } from './_storyNotificationsInbox';
import { QuickHelpDropdown } from './_storyQuickHelpDropdown';

interface HeaderActionsProps {
  /** Rendered before the notifications bell — where the host puts its AI Assistant toggle. */
  assistantToggle?: ReactNode;
}

export const HeaderActions = ({ assistantToggle }: HeaderActionsProps) => (
  <>
    <StoryCommand />

    <TopHeaderSeparator />

    <Button variant='ghost' size='small' color='neutral' className='rounded-6 py-4'>
      <Text size='xs' weight='medium'>
        Tenant Name
      </Text>
      <span className='mx-[-2px] text-text-tertiary'>•</span>
      <Code size='s' color='secondary'>
        12345
      </Code>
      <ChevronUpDown className='!icon-sm' />
    </Button>

    {assistantToggle}

    <NotificationsInbox />

    <QuickHelpDropdown />
  </>
);
