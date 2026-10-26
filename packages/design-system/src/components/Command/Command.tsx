import { type FC, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { Dialog } from '@ark-ui/react/dialog';

import type { TestableProps } from '../../utils/testId';
import { TestIdProvider } from '../../utils/testId';
import { CommandProvider } from './CommandContext';

export interface CommandProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
}

export const Command: FC<CommandProps> = ({
  children,
  open,
  onOpenChange,
  onQueryChange,
  'data-testid': testId,
}) => {
  const onOpenChangeRef = useRef(onOpenChange);
  useLayoutEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });

  const openRef = useRef(open);
  useLayoutEffect(() => {
    openRef.current = open;
  });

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
