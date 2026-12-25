import type { FC, Ref } from 'react';

import { Select as ArkUiSelect } from '@ark-ui/react/select';

import { Portal as ArkUiPortal } from '../../lib/portal/Portal';
import { cn } from '../../utils/cn';
import { useLayerZIndexRef } from '../../utils/syncLayerZIndex';
import { dropdownMenuClassNames } from '../DropdownMenu';

export interface SelectPositionerProps extends ArkUiSelect.PositionerProps {
  /**
   * Props for the content element (the `listbox` panel inside the positioner) — for a ref, an
   * inline measurement such as a locked width, or `data-*` attributes. `className` on the
   * positioner itself already lands on the content, and overrides its default sizes
   * (at least the trigger width, never under 240px; `max-w-320` caps long options)
   * through tailwind-merge. `className='min-w-240'` restores the fixed floor.
   */
  contentProps?: Omit<ArkUiSelect.ContentProps, 'className' | 'children' | 'asChild'> & {
    ref?: Ref<HTMLDivElement>;
    [dataAttribute: `data-${string}`]: string | undefined;
  };
}

export const SelectPositioner: FC<SelectPositionerProps> = ({
  className,
  children,
  contentProps,
  ...props
}) => {
  const contentRef = useLayerZIndexRef(contentProps?.ref);

  return (
    <ArkUiPortal>
      {/* The positioner holds the viewport cap, so a `max-h-*` on the content can only lower it. */}
      <ArkUiSelect.Positioner
        {...props}
        className='flex max-h-(--available-height) flex-col outline-none'
      >
        <ArkUiSelect.Content
          {...contentProps}
          ref={contentRef}
          className={cn(
            dropdownMenuClassNames,
            'flex flex-col',
            'h-full',
            'min-w-[max(240px,var(--reference-width,0px))]',
            'max-w-320',
            'max-h-(--available-height)',
            'p-0',
            'origin-(--transform-origin)',
            className,
          )}
        >
          {children}
        </ArkUiSelect.Content>
      </ArkUiSelect.Positioner>
    </ArkUiPortal>
  );
};

SelectPositioner.displayName = 'SelectPositioner';
