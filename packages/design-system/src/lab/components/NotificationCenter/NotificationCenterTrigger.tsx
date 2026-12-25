import { type ButtonHTMLAttributes, type FC, type ReactNode, type Ref, useState } from 'react';

import { Bell } from '../../../icons';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { buttonClick } from '../../lib/buttonClick';
import { usePresence } from '../../lib/presence';
import { Button } from '../Button';
import { NumericBadge } from '../NumericBadge';
import { PopoverTrigger } from '../Popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface NotificationCenterTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'children'>, TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Unread count. `0` hides the badge; above 99 the badge shows `99+`. */
  count?: number;
  /** Tooltip text and the base of the accessible name. */
  label?: string;
  /** Replaces the bell icon. */
  children?: ReactNode;
}

const MAX_BADGE_COUNT = 99;

/**
 * The bell button: icon, unread badge, tooltip and accessible name. The lab Tooltip anchors to the
 * button node, so the DS shared trigger id (Ark `ids={{ trigger }}`) is gone.
 */
export const NotificationCenterTrigger: FC<NotificationCenterTriggerProps> = ({
  ref,
  count = 0,
  label = 'Notifications',
  children,
  'data-testid': testIdProp,
  onClick,
  ...props
}) => {
  const testId = useTestId('trigger', testIdProp);
  // Preserve the last visible value until the badge finishes its exit fade (DS `Presence`).
  const [lastCount, setLastCount] = useState(count);
  if (count > 0 && count !== lastCount) setLastCount(count);
  const badge = usePresence(count > 0);
  const attachBadge = (el: HTMLDivElement | null) => badge.attach(el);

  return (
    // Scope the tooltip to the bell, or its content would inherit the root id and clash with `--content`.
    <Tooltip data-testid={testId}>
      <TooltipTrigger asChild data-testid={testId}>
        <PopoverTrigger asChild data-testid={testId}>
          <Button
            aria-label={count > 0 ? `${label}, ${count} unread` : label}
            {...props}
            onClick={buttonClick(onClick)}
            ref={ref}
            data-testid={testId}
            variant='ghost'
            color='neutral'
            size='small'
          >
            {children ?? <Bell />}
            {/* An element even when unmounted, as the DS `Presence`: the Button's end padding counts it. */}
            <>
              {badge.mounted && (
                <NumericBadge
                  ref={attachBadge}
                  data-state={badge.state}
                  type='solid'
                  color='brand'
                  size='small'
                  aria-hidden
                  className='motion-popup ease-out [--ds-motion-enter:var(--transition-duration-fade)] [--ds-motion-exit:var(--transition-duration-fade-exit)] [--ds-motion-scale:1]'
                >
                  {lastCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : lastCount}
                </NumericBadge>
              )}
            </>
          </Button>
        </PopoverTrigger>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
};

NotificationCenterTrigger.displayName = 'NotificationCenterTrigger';
