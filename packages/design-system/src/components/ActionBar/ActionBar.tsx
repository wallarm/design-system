import type { FC } from 'react';

import { Presence } from '@ark-ui/react/presence';

import { Portal } from '../../lib/portal/Portal';
import { ActionBarAnnouncer } from './ActionBarAnnouncer';
import { ActionBarSurface, type ActionBarSurfaceProps } from './ActionBarSurface';
export type { ActionBarPlacement } from './ActionBarSurface';

export interface ActionBarProps extends Omit<ActionBarSurfaceProps, 'open'> {
  open?: boolean;
}

/** Floating actions for a selectable collection. Selection state stays with the consumer. */
export const ActionBar: FC<ActionBarProps> = ({
  count,
  open: openProp,
  placement = 'floating',
  ...rest
}) => {
  const open = openProp ?? count > 0;
  const content = (
    <>
      <ActionBarAnnouncer count={count} open={open} />
      <Presence present={open} asChild>
        <ActionBarSurface {...rest} count={count} open={open} placement={placement} />
      </Presence>
    </>
  );
  return placement === 'floating' ? <Portal>{content}</Portal> : content;
};
ActionBar.displayName = 'ActionBar';
