import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';
import { MenuContent, MenuPositioner, Portal } from '@wallarm-org/behaviors/react';
import { dropdownMenuClassNames } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { ScrollAreaContent } from '../ScrollArea/ScrollAreaContent';
import { ScrollAreaCorner } from '../ScrollArea/ScrollAreaCorner';
import { ScrollAreaRoot } from '../ScrollArea/ScrollAreaRoot';
import { ScrollAreaScrollbar } from '../ScrollArea/ScrollAreaScrollbar';
import { ScrollAreaViewport } from '../ScrollArea/ScrollAreaViewport';
import { DropdownMenuFooter } from './DropdownMenuFooter';
import { DropdownMenuInput } from './DropdownMenuInput';

export interface DropdownMenuContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  /** Replaces `menu-content`, as a consumer `data-slot` on the Ark content did (FilterInput's). */
  'data-slot'?: string;
}

// The scroll area takes `overscroll-none` on its viewport itself (no `[data-part]` selectors).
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
  'data-slot': dataSlot,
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
          {/* components/DropdownMenu/DropdownMenuContent.tsx; its inline `position: static` as a
              class. An active-descendant menu: the viewport is never a tab stop. */}
          <ScrollAreaRoot tabStop={false} className='static flex flex-col min-h-0'>
            {/* dropdownMenuClassNames' `[&_[data-part=viewport]]:overscroll-none`, on the viewport. */}
            <ScrollAreaViewport data-no-autofocus='' className='overscroll-none'>
              {/* !min-w-0 overrides the content's fit-content min-width */}
              <ScrollAreaContent className='flex flex-col gap-1 !min-w-0'>
                {childArray.filter(child => !isInputChild(child) && !isFooterChild(child))}
              </ScrollAreaContent>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar />
            <ScrollAreaCorner />
          </ScrollAreaRoot>
          {childArray.filter(isFooterChild)}
        </MenuContent>
      </MenuPositioner>
    </Portal>
  );
};

DropdownMenuContent.displayName = 'DropdownMenuContent';
