import {
  Children,
  type ComponentPropsWithRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import { PanelClose } from './PanelClose';
import { PanelDescription } from './PanelDescription';
import { PanelTitle } from './PanelTitle';

export interface PanelHeaderProps extends ComponentPropsWithRef<'div'>, TestableProps {}

const isPart =
  (part: unknown) =>
  (child: ReactNode): child is ReactElement =>
    isValidElement(child) && child.type === part;
const isClose = isPart(PanelClose);
const isTitle = isPart(PanelTitle);
const isDescription = isPart(PanelDescription);

/**
 * components/Drawer/DrawerHeader.tsx: stacks the title and description in a column and renders a
 * default close last, unless a close is a direct child.
 */
export function PanelHeader({
  children,
  className,
  'data-testid': testIdProp,
  ...props
}: PanelHeaderProps): ReactElement {
  const testId = useTestId('header', testIdProp);
  const items = Children.toArray(children);
  const hasClose = items.some(isClose);
  const title = items.find(isTitle);
  const description = items.find(isDescription);
  const rest = items.filter(child => child !== title && child !== description);

  return (
    <div
      {...props}
      data-testid={testId}
      data-slot='drawer-header'
      className={cn(
        'relative w-full shrink-0',
        'bg-bg-surface-2',
        'flex items-start justify-between gap-12',
        // Stacks the description under the title when the type checks above miss them, e.g. on a
        // Claude Design canvas, which wraps every child in a `display: contents` host.
        '[&:has(>[data-slot=drawer-description])]:grid [&:has(>[data-slot=drawer-description])]:grid-cols-[minmax(0,1fr)]',
        '[&:has(>[data-slot=drawer-description])]:auto-cols-max [&:has(>[data-slot=drawer-description])]:grid-rows-[auto_1fr]',
        '[&:has(>[data-slot=drawer-description])]:gap-y-0',
        '[&:has(>[data-slot=drawer-description])>*:not([data-slot=drawer-title]):not([data-slot=drawer-description])]:row-[1/span_2]',
        // The same miss for an explicit close: hide the automatic one, which renders last.
        '[&>[data-slot=drawer-close]~[data-slot=drawer-close]]:hidden',
        'pt-16 pr-16 pb-12 pl-24',
        'rounded-t-12',
        'outline-none',
        className,
      )}
    >
      {(title || description) && (
        <div className='flex min-w-0 flex-1 flex-col gap-0'>
          {title}
          {description}
        </div>
      )}
      {rest}
      {!hasClose && <PanelClose />}
    </div>
  );
}

PanelHeader.displayName = 'PanelHeader';
