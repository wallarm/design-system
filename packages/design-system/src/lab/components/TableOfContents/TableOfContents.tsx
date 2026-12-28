import { type ComponentProps, type FC, type Ref, useId, useState } from 'react';

import {
  tableOfContentsListVariants,
  tableOfContentsViewVariants,
} from '../../../components/TableOfContents/classes';
import { TableOfContentsContext } from '../../../components/TableOfContents/TableOfContentsContext';
import { TableOfContentsList } from '../../../components/TableOfContents/TableOfContentsList';
import { useControlled } from '../../../hooks/useControlled';
import { PanelLeftClose, PanelRightClose } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { usePresence } from '../../lib/presence';
import { Button } from '../Button';
import { TableOfContentsMinimized } from './TableOfContentsMinimized';

export type TableOfContentsView = 'full' | 'minimized';

export interface TableOfContentsProps
  extends Omit<ComponentProps<'nav'>, 'onChange'>, TestableProps {
  /** The active item's value. Controlled only — the page owns the active section. */
  value?: string;
  /** Called with the item's value on a plain click on an in-page item. */
  onValueChange?: (value: string) => void;
  /** Controlled view. */
  view?: TableOfContentsView;
  /** Uncontrolled initial view. */
  defaultView?: TableOfContentsView;
  onViewChange?: (view: TableOfContentsView) => void;
  /** Header label in the Full view; the accessible name of the nav, the toggle and the popover unless `aria-label` is passed. */
  title?: string;
  ref?: Ref<HTMLElement>;
}

/** The DS `TableOfContents` on the lab Button, with its Minimized popover on the behaviors popover. */
export const TableOfContents: FC<TableOfContentsProps> = ({
  value,
  onValueChange,
  view: viewProp,
  defaultView = 'full',
  onViewChange,
  title = 'On this page',
  className,
  children,
  ref,
  'aria-label': ariaLabel,
  'data-testid': testId,
  ...props
}) => {
  const label = ariaLabel ?? title;
  const [view = defaultView, setView] = useControlled({
    controlled: viewProp,
    default: defaultView,
  });
  const full = view === 'full';
  // The popover anchors to the element, not to an id (DS: Ark `ids.anchor`).
  const [header, setHeader] = useState<HTMLDivElement | null>(null);
  const listId = useId();
  // DS: Ark `Presence lazyMount unmountOnExit` keeps the list through its exit fade.
  const presence = usePresence(full);
  const attachList = (el: HTMLUListElement | null) => presence.attach(el);
  const slotTestId = (slot: string) => (testId ? `${testId}--${slot}` : undefined);

  const handleToggle = () => {
    const next = full ? 'minimized' : 'full';
    setView(next);
    onViewChange?.(next);
  };

  return (
    <nav
      {...props}
      ref={ref}
      aria-label={label}
      data-slot='table-of-contents'
      data-view={view}
      data-testid={testId}
      className={cn('flex min-h-0 flex-col', full ? 'w-200' : 'w-48', className)}
    >
      <TestIdProvider value={testId}>
        <div ref={setHeader} className='flex h-32 min-w-200 shrink-0 items-center gap-4 pr-8 pl-4'>
          <Button
            variant='ghost'
            color='neutral'
            size='small'
            className='w-24 p-2'
            // A stable name: the state is in aria-expanded, not in the label.
            aria-label={label}
            aria-expanded={full}
            aria-controls={full ? listId : undefined}
            onClick={handleToggle}
            // The lab Button's kernel owns the `<button>`'s data-slot (`button`), so the DS
            // `table-of-contents-toggle` is not passed; no DS class reads it.
            data-testid={slotTestId('toggle')}
          >
            <span className='grid shrink-0' aria-hidden>
              <PanelLeftClose
                className={cn(
                  'col-start-1 row-start-1',
                  tableOfContentsViewVariants({ visible: full }),
                )}
              />
              <PanelRightClose
                className={cn(
                  'col-start-1 row-start-1',
                  tableOfContentsViewVariants({ visible: !full }),
                )}
              />
            </span>
          </Button>
          <span
            aria-hidden={!full}
            className={cn(
              'truncate text-xs font-medium text-text-secondary',
              tableOfContentsViewVariants({ visible: full }),
            )}
          >
            {title}
          </span>
        </div>
        <div className='relative min-h-0'>
          <TableOfContentsContext value={{ value, onValueChange, mode: 'row' }}>
            {presence.mounted && (
              <TableOfContentsList
                ref={attachList}
                present={full}
                id={listId}
                data-state={presence.state}
                data-slot='table-of-contents-list'
                data-testid={slotTestId('list')}
                inert={!full}
                aria-hidden={!full}
                className={cn(
                  '-m-3 flex max-h-full min-h-0 w-[calc(100%+6px)] flex-col gap-1 overflow-y-auto p-3 data-[state=closed]:absolute data-[state=closed]:top-0 data-[state=closed]:left-0 data-[state=closed]:w-206',
                  tableOfContentsListVariants(),
                )}
              >
                {children}
              </TableOfContentsList>
            )}
          </TableOfContentsContext>
          <TableOfContentsMinimized
            active={!full}
            anchor={header}
            label={label}
            value={value}
            onValueChange={onValueChange}
          >
            {children}
          </TableOfContentsMinimized>
        </div>
      </TestIdProvider>
    </nav>
  );
};

TableOfContents.displayName = 'TableOfContents';
