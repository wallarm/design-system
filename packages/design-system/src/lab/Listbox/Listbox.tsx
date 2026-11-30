import type { ComponentProps, ComponentPropsWithRef, FC, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import type {
  ChangeDetails,
  ListboxItemData as ListboxItemDataPart,
  ListboxReason,
  ListHighlightDetails,
} from '@wallarm-org/behaviors';
import { ListboxRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { ListboxDescription } from './ListboxDescription';
import { ListboxIndicator } from './ListboxIndicator';
import { ListboxItem } from './ListboxItem';
import { ListboxLabel } from './ListboxLabel';

export type ListboxChangeDetails = ChangeDetails<ListboxReason>;

/** An option as data (UI SDK's `ListboxItem` data), plus a second line for the default row. */
export type ListboxItemData = ListboxItemDataPart & { description?: string };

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

export type ListboxProps = Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'onChange' | 'children'
> &
  TestableProps &
  ListboxValueProps & {
    /** Disables every option. */
    disabled?: boolean;
    /** Which arrows move focus, and the layout. Defaults to vertical. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap at the ends. Defaults to `false`. */
    loop?: boolean;
    asChild?: boolean;
    /**
     * Every option in order, for a list that renders only some (a window): the keys, typeahead,
     * Shift ranges and Ctrl/Cmd+A run over them, mounted or not. Without children each renders as
     * a default row (label, description, indicator). Pass the same array while they are the same.
     */
    items?: ListboxItemData[];
    /** A keyboard move landed, mounted or not: scroll the window to `details.index`. */
    onHighlight?: (value: string, details: ListHighlightDetails) => void;
    /** The options, or UI SDK's render function over `items` (give each option its `index`). */
    children?: ReactNode | ((state: { items: ListboxItemData[] }) => ReactNode);
  };

// The default row for an item given as data.
const defaultRows = ({ items }: { items: ListboxItemData[] }) =>
  items.map((item, index) => (
    <ListboxItem key={item.value} value={item.value} disabled={item.disabled} index={index}>
      <ListboxLabel>{item.label ?? item.value}</ListboxLabel>
      {item.description && <ListboxDescription>{item.description}</ListboxDescription>}
      <ListboxIndicator />
    </ListboxItem>
  ));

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
  children,
  'data-testid': testId,
  ...props
}) => {
  const { items } = props;
  const content =
    typeof children === 'function'
      ? children({ items: items ?? [] })
      : (children ?? (items && defaultRows({ items })));

  return (
    <TestIdProvider value={testId}>
      <ListboxRoot
        // The rest keeps the value union; TS loses it through the destructuring above.
        {...(props as ComponentProps<typeof ListboxRoot>)}
        orientation={orientation}
        data-testid={testId}
        className={cn(listboxVariants({ orientation }), className)}
      >
        {content}
      </ListboxRoot>
    </TestIdProvider>
  );
};

Listbox.displayName = 'Listbox';
