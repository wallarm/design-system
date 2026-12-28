import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';

import { MenuContent, MenuPositioner, Portal } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { contentClassNames } from './classes';
import { DropdownMenuFooter } from './DropdownMenuFooter';
import { DropdownMenuInput } from './DropdownMenuInput';

export interface DropdownMenuContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  /** Replaces `menu-content`, as a consumer `data-slot` on the Ark content did (FilterInput's). */
  'data-slot'?: string;
}

// The search input renders ABOVE the list (pinned, unclipped), and the footer below it.
// The input matches by identity OR by a `dropdownMenuSlot: 'input'` tag, as in the DS, so a
// wrapper that re-exports it (e.g. TableSettingsMenuSearch) is lifted out too.
const isInputChild = (child: ReactNode): boolean => {
  if (!isValidElement(child)) return false;
  if (child.type === DropdownMenuInput) return true;
  return (
    typeof child.type === 'function' &&
    'dropdownMenuSlot' in child.type &&
    child.type.dropdownMenuSlot === 'input'
  );
};
const isFooterChild = (child: ReactNode) =>
  isValidElement(child) && child.type === DropdownMenuFooter;

/** The menu, portaled with its positioner to the body or the DS portal container. */
export const DropdownMenuContent: FC<DropdownMenuContentProps> = ({
  className,
  children,
  ref,
  'data-slot': dataSlot,
  ...props
}) => {
  const testId = useTestId('content');
  const listTestId = useTestId('list');
  const container = usePortalContainer();
  if (container === undefined) return null;
  const childArray = Children.toArray(children);

  return (
    <Portal container={container}>
      {/* The positioner holds the viewport cap, so a `max-h-*` on the content can only lower it. */}
      <MenuPositioner className='flex max-h-(--available-height) flex-col'>
        <MenuContent
          ref={ref}
          dataSlot={dataSlot}
          data-testid={testId}
          className={cn(
            contentClassNames,
            'max-h-(--available-height)',
            'origin-(--transform-origin)',
            className,
          )}
          {...props}
        >
          {childArray.filter(isInputChild)}
          {/* components/DropdownMenu/DropdownMenuContent.tsx: the list owns scrolling and bleeds
              through the popup's padding, so the fade runs to the frame. */}
          <div
            data-slot='dropdown-menu-list'
            data-testid={listTestId}
            tabIndex={-1}
            className={cn(
              '-mx-8 px-8 first:-mt-8 first:pt-8 last:-mb-8 last:pb-8',
              'scrollbar-none flex min-h-0 scroll-fade flex-col gap-1 overflow-y-auto overscroll-none *:shrink-0 has-[[data-slot=dropdown-menu-label][data-sticky]]:scroll-fade-t-0',
            )}
          >
            {childArray.filter(child => !isInputChild(child) && !isFooterChild(child))}
          </div>
          {childArray.filter(isFooterChild)}
        </MenuContent>
      </MenuPositioner>
    </Portal>
  );
};

DropdownMenuContent.displayName = 'DropdownMenuContent';
