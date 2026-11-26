import { type ReactNode, useState } from 'react';
import type {
  ChangeDetails,
  PositionOptions,
  SelectHighlightReason,
  SelectReason,
} from '@wallarm-org/behaviors';
import { SelectHiddenSelect, SelectRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import type { ListCollection, SelectDataItem } from './collection';
import { SelectContext } from './SelectContext';

export type SelectChangeDetails = ChangeDetails<SelectReason>;
export type SelectHighlightDetails = ChangeDetails<SelectHighlightReason>;

type SelectValueProps =
  | {
      multiple?: false;
      /** The selected value; `null` selects none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: SelectChangeDetails) => void;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: SelectChangeDetails) => void;
    };

export type SelectProps<T extends SelectDataItem = SelectDataItem> = TestableProps &
  SelectValueProps & {
    children?: ReactNode;
    /** The items, from the lab `createListCollection` (a `useSelectSearch` result works too). */
    collection: ListCollection<T>;
    open?: boolean;
    defaultOpen?: boolean;
    /** Called before the change; `details.cancel()` keeps the current state. */
    onOpenChange?: (open: boolean, details: SelectChangeDetails) => void;
    /** The highlighted option; `null` or not given leaves it uncontrolled, as the DS. */
    highlightedValue?: string | null;
    /** Called before the highlight moves; `details.cancel()` keeps it. */
    onHighlightChange?: (value: string | null, details: SelectHighlightDetails) => void;
    /** Whether a pick closes the list. Default `!multiple`, as in Ark. */
    closeOnSelect?: boolean;
    /** Single only: picking the selected option again clears the value. Default false. */
    deselectable?: boolean;
    /** Shows a spinner in the `SelectButton`. */
    loading?: boolean;
    disabled?: boolean;
    /** `aria-invalid` on the trigger and the invalid look of `SelectInput`. */
    invalid?: boolean;
    required?: boolean;
    /** The hidden select's `name`: what a form submits the value as. */
    name?: string;
    /** The id of the form the hidden select belongs to, when it sits outside it. */
    form?: string;
    /** The trigger's id, for a `<label htmlFor>`. */
    id?: string;
    /** Merged over the DS defaults (`bottom-start`, 4 px away, 4 px from the viewport edge). */
    positioning?: PositionOptions;
    /** Nested levels: a branch can be picked, not only opened. Default false. */
    allowParentSelection?: boolean;
  };

const toPaths = (value: string | string[] | null | undefined) => {
  if (value === undefined) return undefined;
  if (value === null) return [];
  return (Array.isArray(value) ? value : [value]).map(item => [item]);
};
const leaf = (path: string[]) => path.at(-1) ?? '';

/**
 * Select on the behaviors `select` primitive, styled as `components/Select`. Renders a `div` (Ark's
 * root, which holds the hidden form select) around its parts. `value` is `string | null`, or
 * `string[]` with `multiple`.
 */
export const Select = <T extends SelectDataItem>(props: SelectProps<T>) => {
  const {
    children,
    collection,
    multiple = false,
    value,
    defaultValue,
    onValueChange: _onValueChange,
    highlightedValue,
    loading = false,
    disabled = false,
    invalid = false,
    id,
    positioning,
    'data-testid': testId,
    ...options
  } = props;
  // Items picked while shown, so a value the search hides still has its label (Zag keeps its
  // `selectedItems` the same way).
  const [picked, setPicked] = useState<ReadonlyMap<string, SelectDataItem>>(new Map());
  const itemOf = (item: string) => collection.find(item) ?? picked.get(item);

  const handleValueChange = (paths: string[][], details: SelectChangeDetails) => {
    const values = paths.map(leaf);
    setPicked(known => {
      const next = new Map(known);
      for (const item of values) {
        const found = collection.find(item);
        if (found) next.set(item, found);
      }
      return next;
    });
    if (props.multiple) props.onValueChange?.(values, details);
    else props.onValueChange?.(values[0] ?? null, details);
  };
  const items = () => collection.tree;

  return (
    <TestIdProvider value={testId}>
      <SelectContext value={{ loading, itemOf }}>
        <SelectRoot
          {...options}
          items={items}
          multiple={multiple}
          value={toPaths(value)}
          defaultValue={toPaths(defaultValue)}
          onValueChange={handleValueChange}
          highlightedValue={highlightedValue ?? undefined}
          disabled={disabled}
          invalid={invalid}
          ids={id === undefined ? undefined : { trigger: () => id }}
          positioning={{
            placement: 'bottom-start',
            offset: { mainAxis: 4 },
            gutter: 4,
            overflowPadding: 4,
            ...positioning,
          }}
        >
          <div data-slot='select' data-testid={testId} data-invalid={invalid ? '' : undefined}>
            <SelectHiddenSelect />
            {children}
          </div>
        </SelectRoot>
      </SelectContext>
    </TestIdProvider>
  );
};

Select.displayName = 'Select';
