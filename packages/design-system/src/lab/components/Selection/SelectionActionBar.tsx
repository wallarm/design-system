import {
  Children,
  type FC,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
} from 'react';

import { Portal } from '@wallarm-org/behaviors/react';

import { ActionBarActions } from '../../../components/ActionBar/ActionBarActions';
import { ActionBarAnnouncer } from '../../../components/ActionBar/ActionBarAnnouncer';
import { ActionBarContext } from '../../../components/ActionBar/ActionBarContext';
import { ActionBarSelection } from '../../../components/ActionBar/ActionBarSelection';
import { actionBarSurfaceVariants } from '../../../components/ActionBar/classes';
import type {
  SelectionActionBarPlacement,
  SelectionActionBarProps,
} from '../../../components/Selection';
import { useSelectionContext } from '../../../components/Selection/useSelectionContext';
// The file, not the barrel: `ToolbarButton` in the barrel reaches Ark through `Tooltip`.
import { Toolbar } from '../../../components/Toolbar/Toolbar';
import { cn } from '../../../utils/cn';
import { mergeRefs } from '../../../utils/mergeRefs';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { usePresence } from '../../lib/presence';

export type { SelectionActionBarPlacement, SelectionActionBarProps };

const partition = (children: ReactNode) => {
  let summary: ReactElement | undefined;
  const actions: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === ActionBarSelection && !summary) summary = child;
    else actions.push(child);
  }
  return { summary, actions };
};

/**
 * DS `SelectionActionBar` (DS `ActionBar` + `ActionBarSurface` wired to the Selection), shown while
 * something is selected. The surface is DS's markup on the DS `Toolbar` (arrow keys, one Tab stop)
 * with its focus return; it enters and leaves through the lab presence (`data-state`, the exit
 * animation awaited by `whenExitEnds`) instead of Ark's, and is portalled by the behaviors `Portal`
 * when floating. DS's `ActionBarSurface` itself can't be reused: it imports the Toolbar barrel.
 */
export const SelectionActionBar: FC<SelectionActionBarProps> = ({
  'aria-label': ariaLabel = 'Bulk actions',
  'data-testid': testIdProp,
  placement = 'floating',
  children,
  className,
  onFocus,
  ref,
  ...rest
}) => {
  const { selectedIds, clear, selectAll, isAllSelected } = useSelectionContext();
  const testId = useTestId('action-bar', testIdProp);
  const count = selectedIds.size;
  const open = count > 0;
  const presence = usePresence(open);
  const { summary, actions } = partition(children);
  const surface = useRef<HTMLDivElement | null>(null);
  // Where focus came from into the bar: it goes back there when the bar closes with focus inside.
  const origin = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open && surface.current?.contains(document.activeElement) && origin.current?.isConnected) {
      origin.current.focus();
    }
  }, [open]);
  const attach = (el: HTMLDivElement | null) => {
    surface.current = el;
    presence.attach(el);
  };

  const content = (
    <>
      <ActionBarAnnouncer count={count} open={open} />
      {presence.mounted && (
        <ActionBarContext.Provider
          value={{ count, onClear: clear, onSelectAll: selectAll, allSelected: isAllSelected }}
        >
          <TestIdProvider value={testId}>
            <Toolbar
              {...rest}
              ref={mergeRefs(attach, ref)}
              data-slot='selection-action-bar'
              data-state={presence.state}
              role='toolbar'
              aria-label={ariaLabel}
              data-placement={placement}
              data-testid={testId}
              className={cn(actionBarSurfaceVariants({ placement }), className)}
              onFocus={event => {
                if (
                  event.relatedTarget instanceof HTMLElement &&
                  !event.currentTarget.contains(event.relatedTarget)
                ) {
                  origin.current = event.relatedTarget;
                }
                onFocus?.(event);
              }}
            >
              {summary ?? <ActionBarSelection />}
              <ActionBarActions>{actions}</ActionBarActions>
            </Toolbar>
          </TestIdProvider>
        </ActionBarContext.Provider>
      )}
    </>
  );
  return placement === 'floating' ? <Portal>{content}</Portal> : content;
};

SelectionActionBar.displayName = 'SelectionActionBar';
