import { useLayoutEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ListHighlightDetails,
  type PathNode,
  pathItems,
  type TextChangeDetails,
} from '@wallarm-org/behaviors';
import {
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxRoot,
  ComboboxSelectAll,
  ComboboxValueIcon,
  useVirtualizer,
} from '@wallarm-org/behaviors/react';
import { MapPin, X } from '../../icons';
import {
  badgeRecipe,
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  tagRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/Combobox',
  component: ComboboxRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Combobox primitive on the behaviors kernel, styled with the DS recipes: a `role="combobox"` text field that filters a list and holds the chosen item. Focus stays in the field; ArrowUp/ArrowDown move the highlight (named by `aria-activedescendant`), Enter or a press chooses it and the field shows its label, Escape closes and puts the label back. Closing with text nobody chose restores the value\'s label, unless `allowCustomValue`. A `ComboboxCreate` option offers to create an item from the text. With `multiple`, each value is a `ComboboxChip` in the `ComboboxChips` toolbar around the field: the arrow toward the chips walks them, Backspace or Delete removes one, and Backspace in an empty field removes the last. `ComboboxItemText` marks what the text matched in `<mark>`, `ComboboxItemIcon` is hidden from screen readers and filtering, and `ComboboxValueIcon` copies the chosen item\'s icon next to the field. With `multiple`, `ComboboxSelectAll` toggles every item the text matches. An agent sets it by value or label through `setValue`, and `setQuery` writes the text and filters.',
      },
    },
  },
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

const fieldClass = inputRecipe({ error: false });
const panelClass = cn(menuPanelClasses, 'w-240 max-h-240');
// The engine hides items that don't match with `hidden`, which `flex` would override.
const itemClass = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
// What the field's text matched, marked in place: bold, on the item's own background.
const matchClass = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-text-primary';

const REGIONS = [
  { value: 'fra', label: 'Frankfurt' },
  { value: 'ams', label: 'Amsterdam' },
  { value: 'sin', label: 'Singapore' },
  { value: 'tok', label: 'Tokyo' },
  { value: 'nyc', label: 'New York' },
];

export const Single: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox' className='flex w-240 flex-col gap-4'>
    <ComboboxLabel className={fieldLabelClasses}>Region</ComboboxLabel>
    <div className='relative'>
      <ComboboxValueIcon className='absolute top-1/2 left-8 inline-flex -translate-y-1/2 text-text-secondary' />
      <ComboboxInput placeholder='Start typing…' className={cn(fieldClass, 'pl-28')} />
    </div>
    <ComboboxContent className={panelClass}>
      <ComboboxList>
        {REGIONS.map(region => (
          <ComboboxItem key={region.value} value={region.value} className={itemClass}>
            <ComboboxItemIcon className='inline-flex text-text-secondary'>
              <MapPin size='sm' />
            </ComboboxItemIcon>
            <ComboboxItemText className={matchClass}>{region.label}</ComboboxItemText>
            <ComboboxItemIndicator className='ml-auto'>✓</ComboboxItemIndicator>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
        No regions
      </ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);

export const CreateOption: StoryFn<typeof meta> = () => {
  const [tags, setTags] = useState(['backend', 'frontend', 'security']);
  const [value, setValue] = useState<string | null>(null);
  const addTag = (tag: string) => {
    setTags(current => [...current, tag]);
    setValue(tag);
  };
  const onValueChange = (next: string | string[] | null) =>
    setValue(Array.isArray(next) ? (next[0] ?? null) : next);
  return (
    <ComboboxRoot
      data-testid='combobox'
      value={value}
      onValueChange={onValueChange}
      autoHighlight
      className='flex w-240 flex-col gap-4'
    >
      <ComboboxLabel className={fieldLabelClasses}>Tag</ComboboxLabel>
      <ComboboxInput placeholder='Type a new tag…' className={fieldClass} />
      <ComboboxContent className={panelClass}>
        <ComboboxList>
          {tags.map(tag => (
            <ComboboxItem key={tag} value={tag} className={itemClass}>
              {tag}
            </ComboboxItem>
          ))}
          <ComboboxCreate onCreate={addTag} className={itemClass}>
            Create a tag
          </ComboboxCreate>
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

const chipsClass = cn(
  inputRecipe({ error: false }),
  'flex h-auto min-h-36 flex-wrap items-center gap-4 py-4',
);
const chipClass = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'gap-2',
);
const chipInputClass = 'min-w-64 flex-1 bg-transparent outline-none';
const regionLabel = (value: string) =>
  REGIONS.find(region => region.value === value)?.label ?? value;

export const Multiple: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['fra', 'sin']);
  const onValueChange = (next: string | string[] | null) =>
    setValue(Array.isArray(next) ? next : []);
  return (
    <ComboboxRoot
      data-testid='combobox'
      multiple
      items={REGIONS}
      value={value}
      onValueChange={onValueChange}
      className='flex w-320 flex-col gap-4'
    >
      <ComboboxLabel className={fieldLabelClasses}>Regions</ComboboxLabel>
      <ComboboxChips className={chipsClass}>
        {value.map(region => (
          <ComboboxChip key={region} value={region} className={chipClass}>
            {regionLabel(region)}
            <ComboboxChipRemove
              aria-label={`Remove ${regionLabel(region)}`}
              className='inline-flex cursor-pointer'
            >
              <X size='sm' />
            </ComboboxChipRemove>
          </ComboboxChip>
        ))}
        <ComboboxInput placeholder='Add a region…' className={chipInputClass} />
      </ComboboxChips>
      <ComboboxContent className={panelClass}>
        <ComboboxList>
          <ComboboxSelectAll className={cn(itemClass, 'group')}>
            Select all
            <span aria-hidden='true' className='ml-auto hidden group-data-checked:inline'>
              ✓
            </span>
          </ComboboxSelectAll>
          {REGIONS.map(region => (
            <ComboboxItem key={region.value} value={region.value} className={itemClass}>
              <ComboboxItemText className={matchClass}>{region.label}</ComboboxItemText>
              <ComboboxItemIndicator className='ml-auto'>✓</ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
          No regions
        </ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

const ROW = 32;
const MANY = Array.from({ length: 10_000 }, (_, index) => ({
  value: `item-${index + 1}`,
  label: `Item ${index + 1}`,
}));

/**
 * 10 000 items with only the rows in view mounted (`useVirtualizer`). Each row passes its `index`;
 * End, PageDown and the arrows reach rows that aren't mounted, and `onHighlight` scrolls to them.
 * The story filters the data itself and passes `filter={false}`, so the window and the list agree.
 */
export const Virtualized: StoryFn<typeof meta> = () => {
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const shown = needle ? MANY.filter(item => item.label.toLowerCase().includes(needle)) : MANY;
  const { items, size, virtualizer } = useVirtualizer({
    count: () => shown.length,
    estimate: () => ROW,
  });
  // The rows change without a scroll when the text filters them.
  const count = shown.length;
  useLayoutEffect(() => {
    if (count >= 0) virtualizer.refresh();
  }, [count, virtualizer]);
  const onQueryChange = (query: string, details: TextChangeDetails<string>) =>
    setSearch(details.reason === 'input-change' ? query : '');
  const onHighlight = (_value: string | null, details: ListHighlightDetails) => {
    if (details.index >= 0) virtualizer.scrollToIndex(details.index);
  };
  return (
    <ComboboxRoot
      data-testid='combobox'
      items={shown}
      filter={false}
      onQueryChange={onQueryChange}
      onHighlight={onHighlight}
      className='flex w-240 flex-col gap-4'
    >
      <ComboboxLabel className={fieldLabelClasses}>Item</ComboboxLabel>
      <ComboboxInput placeholder='Search 10,000 items…' className={fieldClass} />
      <ComboboxContent className={cn(menuPanelClasses, 'w-240')}>
        <div ref={virtualizer.connect} className='max-h-240 overflow-auto'>
          <ComboboxList className='relative' style={{ height: size }}>
            {items.map(row => {
              const item = shown[row.index];
              return item ? (
                <ComboboxItem
                  key={item.value}
                  value={item.value}
                  index={row.index}
                  data-testid={`row-${item.value}`}
                  className={cn(itemClass, 'absolute inset-x-0')}
                  style={{ top: row.start, height: ROW }}
                >
                  {item.label}
                </ComboboxItem>
              ) : null;
            })}
          </ComboboxList>
        </div>
        <ComboboxEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
          No items
        </ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

const RULES: PathNode[] = [
  {
    value: 'attacks',
    label: 'Attacks',
    children: [
      { value: 'sqli', label: 'SQLi' },
      { value: 'xss', label: 'XSS' },
      { value: 'rce', label: 'RCE', disabled: true },
    ],
  },
  {
    value: 'tools',
    label: 'SQL tools',
    children: [
      { value: 'scanner', label: 'Scanner' },
      { value: 'fuzzer', label: 'Fuzzer' },
    ],
  },
  { value: 'bots', label: 'Bots', lazy: true },
];
const RULE_ITEMS = pathItems(RULES);

/**
 * A tree searched as one list (`pathItems`): each leaf shows its own label and its path, and a
 * query finds any depth through the path. `sql` ranks SQLi above Scanner, found through SQL tools.
 */
export const Levels: StoryFn<typeof meta> = () => (
  <ComboboxRoot
    data-testid='combobox'
    items={RULE_ITEMS}
    filter='fuzzy'
    className='flex w-240 flex-col gap-4'
  >
    <ComboboxLabel className={fieldLabelClasses}>Rule</ComboboxLabel>
    <ComboboxInput placeholder='Search rules…' className={fieldClass} />
    <ComboboxContent className={panelClass}>
      <ComboboxList>
        {RULE_ITEMS.map(item => (
          <ComboboxItem
            key={item.value}
            value={item.value}
            label={item.label}
            keywords={item.keywords}
            disabled={item.disabled}
            className={cn(itemClass, 'flex-col items-start')}
          >
            <span>{item.label}</span>
            <span className='text-xs text-text-secondary'>{item.keywords?.[0]}</span>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
        No rules
      </ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);
