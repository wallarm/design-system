import { type FC, useState } from 'react';

interface ActionBarAnnouncerProps {
  open: boolean;
  count: number;
}

export const ActionBarAnnouncer: FC<ActionBarAnnouncerProps> = ({ open, count }) => {
  const [hasOpened, setHasOpened] = useState(open);
  if (open && !hasOpened) setHasOpened(true);
  return (
    <span data-slot='action-bar-announcer' role='status' className='sr-only'>
      {open ? `${count} selected` : hasOpened ? 'Selection cleared' : ''}
    </span>
  );
};
ActionBarAnnouncer.displayName = 'ActionBarAnnouncer';
