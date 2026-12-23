import { type FC, useCallback, useEffect, useRef, useState } from 'react';

import { CirclePlus } from '../../../../icons/CirclePlus';
import { CircleSlash } from '../../../../icons/CircleSlash';
import { cn } from '../../../../utils/cn';
import { useTestId } from '../../../../utils/testId';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuFooter,
  DropdownMenuItem,
  DropdownMenuItemIcon,
  DropdownMenuItemText,
} from '../../../DropdownMenu';
import { DropdownMenuTrigger } from '../../../DropdownMenu/DropdownMenuTrigger';
import { Kbd, KbdGroup } from '../../../Kbd';
import { useFilterInputContext } from '../../FilterInputContext';
import { useFilterInputPositioning } from '../../hooks/useFilterInputPositioning';
import { VARIANT_LABELS } from '../../lib/constants';
import { chipVariants, segmentContainer } from '../FilterInputChip/classes';
import { connectorTextVariants } from './classes';

export type ConnectorVariant = 'and' | 'or';

export interface FilterInputConnectorChipProps {
  chipId: string;
  variant: ConnectorVariant;
  onChange: (chipId: string, value: 'and' | 'or') => void;
  className?: string;
}

export const FilterInputConnectorChip: FC<FilterInputConnectorChipProps> = ({
  chipId,
  variant,
  onChange,
  className,
}) => {
  const testId = useTestId('connector-chip');
  const { menuOpen, closeAutocompleteMenu } = useFilterInputContext();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) closeAutocompleteMenu();
      setOpen(nextOpen);
    },
    [closeAutocompleteMenu],
  );

  // Reset local open when autocomplete opens — prevents flash during flushSync
  // close→field transitions where menuOpen briefly goes false.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- menuOpen lives in FilterInput context, not in an event this chip handles; `open && !menuOpen` already hides the menu in the same render, so the effect only drops the stale request.
    if (menuOpen) setOpen(false);
  }, [menuOpen]);

  const positioning = useFilterInputPositioning({ anchorRef: triggerRef });

  const label = VARIANT_LABELS[variant];

  return (
    <DropdownMenu
      data-testid={testId}
      positioning={positioning}
      open={open && !menuOpen}
      onOpenChange={handleOpenChange}
    >
      <DropdownMenuTrigger asChild data-testid={testId}>
        <button
          ref={triggerRef}
          type='button'
          className={cn(
            chipVariants({ interactive: true }),
            'max-w-[320px] outline-none focus-visible:outline-none',
            className,
          )}
          data-slot='filter-input-connector-chip'
          aria-label={`Logical operator: ${label}`}
        >
          <div className={segmentContainer}>
            <p className={connectorTextVariants()}>{label}</p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-auto min-w-64' data-filter-input-menu='true'>
        <DropdownMenuItem value='and' onSelect={() => onChange(chipId, 'and')}>
          <DropdownMenuItemIcon>
            <CirclePlus />
          </DropdownMenuItemIcon>
          <DropdownMenuItemText>AND</DropdownMenuItemText>
        </DropdownMenuItem>
        <DropdownMenuItem value='or' onSelect={() => onChange(chipId, 'or')}>
          <DropdownMenuItemIcon>
            <CircleSlash />
          </DropdownMenuItemIcon>
          <DropdownMenuItemText>OR</DropdownMenuItemText>
        </DropdownMenuItem>
        <DropdownMenuFooter className='justify-start'>
          <span className='flex items-center gap-4'>
            <KbdGroup>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
            </KbdGroup>
            to navigate
          </span>
          <span className='flex items-center gap-4'>
            <KbdGroup>
              <Kbd>↵</Kbd>
            </KbdGroup>
            to select
          </span>
        </DropdownMenuFooter>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

FilterInputConnectorChip.displayName = 'FilterInputConnectorChip';
