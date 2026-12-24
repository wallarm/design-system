import { createContext, type FC, type ReactNode, useContext } from 'react';

import { type TestableProps, useTestId } from '../../../utils/testId';
import { Popover, type PopoverOpenChangeDetails } from '../Popover';

const InsideContext = createContext(false);

/** Throws, as the DS, when a part is rendered outside `ChatPermissions`. */
export const useInsideChatPermissions = (): void => {
  if (!useContext(InsideContext)) {
    throw new Error('ChatPermissions parts must be rendered inside <ChatPermissions>');
  }
};

export interface ChatPermissionsProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: PopoverOpenChangeDetails) => void;
}

const POSITIONING = { placement: 'top-start', gutter: 8 } as const;

/**
 * Root of the per-conversation tool permissions popover: the lab Popover, placed as the DS one.
 * Renders no DOM. The tooltip binds the trigger node, so no shared trigger id (DS Ark `ids`).
 */
export const ChatPermissions: FC<ChatPermissionsProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  'data-testid': testIdProp,
}) => {
  const testId = useTestId('permissions', testIdProp);

  return (
    <InsideContext.Provider value>
      <Popover
        data-testid={testId}
        positioning={POSITIONING}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        {children}
      </Popover>
    </InsideContext.Provider>
  );
};

ChatPermissions.displayName = 'ChatPermissions';
