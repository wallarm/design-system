import { createContext, type FC, type ReactNode, useContext } from 'react';

import type { TestableProps } from '../../../utils/testId';
import { Popover, type PopoverOpenChangeDetails, type PopoverProps } from '../Popover';

interface NotificationCenterContextValue {
  /** The root `data-testid`. Body hands it back to its children, so the tabs' cascade does not prefix them. */
  testId?: string;
}

const NotificationCenterContext = createContext<NotificationCenterContextValue>({});

export const useNotificationCenterContext = () => useContext(NotificationCenterContext);

export type NotificationCenterOpenChangeDetails = PopoverOpenChangeDetails;

export interface NotificationCenterProps extends TestableProps {
  children: ReactNode;
  /** Controlled open state. Omit for uncontrolled. */
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: NotificationCenterOpenChangeDetails) => void;
  /** Default: right-aligned under the bell with a 4px gap. */
  positioning?: PopoverProps['positioning'];
}

const POSITIONING_DEFAULT: PopoverProps['positioning'] = { placement: 'bottom-end', gutter: 4 };

/**
 * The DS `NotificationCenter` on the lab Popover. No shared trigger id: the lab Tooltip anchors
 * to the bell's node, so the DS `useId` + Ark `ids={{ trigger }}` pair is gone.
 */
export const NotificationCenter: FC<NotificationCenterProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  positioning = POSITIONING_DEFAULT,
  'data-testid': testId,
}) => (
  <NotificationCenterContext.Provider value={{ testId }}>
    <Popover
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      positioning={positioning}
      data-testid={testId}
    >
      {children}
    </Popover>
  </NotificationCenterContext.Provider>
);

NotificationCenter.displayName = 'NotificationCenter';
