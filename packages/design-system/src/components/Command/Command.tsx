import type { FC, ReactNode } from 'react';
import { useCallback, useEffect, useRef } from 'react';

import { Dialog } from '@ark-ui/react/dialog';

import { useSyncRef } from '../../hooks/useSyncRef';
import type { TestableProps } from '../../utils/testId';
import { TestIdProvider } from '../../utils/testId';
import { CommandProvider } from './CommandContext';

export interface CommandProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
}

/**
 * The palette is modal, so focus leaves it only programmatically: a palette that closed a moment
 * ago returns focus to its page trigger a frame later, and when Cmd/Ctrl+K reopens it in between,
 * that focus landing outside would close the new one.
 */
const ignoreFocusOutside = (event: Dialog.FocusOutsideEvent) => {
  event.preventDefault();
};

export const Command: FC<CommandProps> = ({
  children,
  open,
  onOpenChange,
  onQueryChange,
  'data-testid': testId,
}) => {
  const onOpenChangeRef = useRef(onOpenChange);
  useSyncRef(onOpenChangeRef, onOpenChange);

  const openRef = useRef(open);
  useSyncRef(openRef, open);

  const handleOpenChange = useCallback(({ open }: Dialog.OpenChangeDetails) => {
    onOpenChangeRef.current?.(open);
  }, []);

  const handleClose = useCallback(() => {
    onOpenChangeRef.current?.(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChangeRef.current?.(!openRef.current);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <TestIdProvider value={testId}>
      {/* `contents` keeps this wrapper out of layout: as a block it opened a line box around the
          inline trigger and added descender space (a 24px trigger measured 26px). */}
      <div data-slot='command' data-testid={testId} className='contents'>
        <Dialog.Root
          open={open}
          onOpenChange={handleOpenChange}
          closeOnEscape
          closeOnInteractOutside
          onFocusOutside={ignoreFocusOutside}
          lazyMount
          unmountOnExit
        >
          <CommandProvider open={open} onQueryChange={onQueryChange} onClose={handleClose}>
            {children}
          </CommandProvider>
        </Dialog.Root>
      </div>
    </TestIdProvider>
  );
};

Command.displayName = 'Command';
