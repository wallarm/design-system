import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';
import { MenuContent, MenuPositioner, Portal } from '@wallarm-org/behaviors/react';
import { dropdownMenuClassNames } from '../../components/DropdownMenu/classes';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { DropdownMenuFooter } from './DropdownMenuFooter';
import { DropdownMenuInput } from './DropdownMenuInput';
import { DropdownMenuScrollArea } from './DropdownMenuScrollArea';

interface DropdownMenuContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

// The lab scroll area puts `overscroll-none` on its viewport itself (no `[data-part]` selectors).
const VIEWPORT_TOKEN = '[&_[data-part=viewport]]:overscroll-none';
export const contentClassNames = dropdownMenuClassNames
  .split(' ')
  .filter(token => token !== VIEWPORT_TOKEN)
  .join(' ');

// The search input renders ABOVE the scroll area (pinned, unclipped), and the footer below it.
// The input matches by identity OR by a `dropdownMenuSlot: 'input'` tag, as in the DS, so a
// wrapper that re-exports it (e.g. TableSettingsMenuSearch) is lifted out too.
const isInputChild = (child: ReactNode): boolean => {
  if (!isValidElement(child)) return false;
  if (child.type === DropdownMenuInput) return true;
  return (
    typeof child.type === 'function' &&
    (child.type as { dropdownMenuSlot?: string }).dropdownMenuSlot === 'input'
  );
};
const isFooterChild = (child: ReactNode) =>
  isValidElement(child) && child.type === DropdownMenuFooter;

/** The menu, portaled with its positioner to the body or the DS portal container. */
export const DropdownMenuContent: FC<DropdownMenuContentProps> = ({
  className,
  children,
  ref,
  ...props
}) => {
  const testId = useTestId('content');
  const container = usePortalContainer();
  if (container === undefined) return null;
  const childArray = Children.toArray(children);

  return (
    <Portal container={container}>
      <MenuPositioner>
        <MenuContent
          ref={ref}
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
          <DropdownMenuScrollArea
            // components/DropdownMenu/DropdownMenuContent.tsx (Ark's `position: static` is the default)
            className='flex flex-col min-h-0'
            // dropdownMenuClassNames' `[&_[data-part=viewport]]:overscroll-none`, on the viewport.
            viewportClassName='overscroll-none'
            // !min-w-0 overrides the fit-content min-width of the DS ScrollArea content
            contentClassName='flex flex-col gap-1 !min-w-0'
          >
            {childArray.filter(child => !isInputChild(child) && !isFooterChild(child))}
          </DropdownMenuScrollArea>
          {childArray.filter(isFooterChild)}
        </MenuContent>
      </MenuPositioner>
    </Portal>
  );
};

DropdownMenuContent.displayName = 'DropdownMenuContent';
