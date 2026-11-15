import type { ComponentProps, ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, ListboxReason } from '@wallarm-org/behaviors';
import { ListboxRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';

export type ListboxChangeDetails = ChangeDetails<ListboxReason>;

type ListboxValueProps =
  | {
      multiple?: false;
      /** The selected option; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: ListboxChangeDetails) => void;
      /** Whether pressing the selected option clears it. Defaults to `false`. */
      deselectable?: boolean;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ListboxChangeDetails) => void;
      deselectable?: never;
    };

export type ListboxProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  ListboxValueProps & {
    /** Disables every option. */
    disabled?: boolean;
    /** Which arrows move focus, and the layout. Defaults to vertical. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap at the ends. Defaults to `false`. */
    loop?: boolean;
    asChild?: boolean;
  };

// SelectContent's list and its ScrollAreaContent, flattened: the options' column with its inset.
const listboxVariants = cva('flex gap-1 p-8 outline-none', {
  variants: {
    orientation: {
      vertical: 'flex-col',
      horizontal: 'flex-row',
    },
  },
});

/**
 * A list of options on the page, drawn like Select's: one value, `string | null`, or `string[]`
 * with `multiple`. One tab stop; arrows and typeahead move focus, click / Space / Enter select,
 * Shift ranges and Ctrl/Cmd+A with `multiple`.
 */
export const Listbox: FC<ListboxProps> = ({
  orientation = 'vertical',
  className,
  'data-testid': testId,
  ...props
}) => (
  <TestIdProvider value={testId}>
    <ListboxRoot
      // The rest keeps the value union; TS loses it through the destructuring above.
      {...(props as ComponentProps<typeof ListboxRoot>)}
      orientation={orientation}
      data-testid={testId}
      className={cn(listboxVariants({ orientation }), className)}
    />
  </TestIdProvider>
);

Listbox.displayName = 'Listbox';
