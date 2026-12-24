import { type FC, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import type { ChangeDetails, PopoverReason, PositionOptions } from '@wallarm-org/behaviors';
import { PopoverRoot } from '@wallarm-org/behaviors/react';

import { TableOfContentsContext } from '../../../components/TableOfContents/TableOfContentsContext';
import { useTestId } from '../../../utils/testId';
import { PopoverContent } from '../Popover';

const OPEN_DELAY = 100;
const CLOSE_DELAY = 300;
const POPOVER_WIDTH = '220px';
const POSITIONING: PositionOptions = { placement: 'bottom-end', gutter: 4 };

interface TableOfContentsMinimizedProps {
  /** The header row with the expand button — the popover anchors under it. */
  anchor: Element | null;
  /** Accessible name of the popover. */
  label: string;
  value: string | undefined;
  onValueChange: ((value: string) => void) | undefined;
  children: ReactNode;
}

/** Dashes plus the popover that opens over them: hover (mouse) or tap (touch / pen). */
export const TableOfContentsMinimized: FC<TableOfContentsMinimizedProps> = ({
  anchor,
  label,
  value,
  onValueChange,
  children,
}) => {
  const [open, setOpen] = useState(false);
  const [dashes, setDashes] = useState<HTMLDivElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointerType = useRef('mouse');
  const dashesTestId = useTestId('dashes');
  const popoverTestId = useTestId('popover');

  useEffect(() => () => clearTimeout(timer.current), []);

  const setOpenNow = (next: boolean) => {
    clearTimeout(timer.current);
    setOpen(next);
  };

  const setOpenLater = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };

  const handleOpenChange = (next: boolean, details: ChangeDetails<PopoverReason>) => {
    // A tap on the dashes is the toggle, not an outside interaction (DS: Ark `persistentElements`).
    const target = details.event?.target;
    if (!next && target instanceof Node && dashes?.contains(target)) {
      details.cancel();
      return;
    }
    setOpenNow(next);
  };

  const handlePointerDown = (event: PointerEvent) => {
    pointerType.current = event.pointerType;
  };

  const handleDashesClick = () => {
    if (pointerType.current !== 'mouse') setOpenNow(!open);
  };

  const handlePointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setOpenLater(true, OPEN_DELAY);
  };

  const handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setOpenLater(false, CLOSE_DELAY);
  };

  const handleContentPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') clearTimeout(timer.current);
  };

  const handleItemSelect = () => setOpenNow(false);

  return (
    <PopoverRoot
      open={open}
      onOpenChange={handleOpenChange}
      anchor={anchor}
      positioning={POSITIONING}
      // A passive panel: focus stays where it is on open, and nothing gets it back on close (Ark
      // `autoFocus={false}`; with no trigger, Zag restores nothing).
      initialFocus='none'
      finalFocus='none'
    >
      <div
        ref={setDashes}
        aria-hidden
        data-slot='table-of-contents-dashes'
        data-testid={dashesTestId}
        onPointerDown={handlePointerDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onClick={handleDashesClick}
        className='flex min-h-0 cursor-pointer flex-col overflow-hidden px-4 pb-4'
      >
        <TableOfContentsContext value={{ value, onValueChange, mode: 'dash' }}>
          {children}
        </TableOfContentsContext>
      </div>
      <PopoverContent
        aria-label={label}
        data-testid={popoverTestId}
        minWidth={POPOVER_WIDTH}
        maxWidth={POPOVER_WIDTH}
        onPointerEnter={handleContentPointerEnter}
        onPointerLeave={handlePointerLeave}
        className='p-8'
      >
        <TableOfContentsContext
          value={{ value, onValueChange, mode: 'row', onItemSelect: handleItemSelect }}
        >
          <ul className='flex flex-col gap-1'>{children}</ul>
        </TableOfContentsContext>
      </PopoverContent>
    </PopoverRoot>
  );
};

TableOfContentsMinimized.displayName = 'TableOfContentsMinimized';
