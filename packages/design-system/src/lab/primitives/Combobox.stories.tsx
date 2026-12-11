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
  ComboboxChipsOverflow,
  ComboboxClear,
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
  ComboboxTrigger,
  ComboboxValueIcon,
  useVirtualizer,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronDown, MapPin, Minus, Plus, X } from '../../icons';
import {
  badgeRecipe,
  checkboxClasses,
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
  tagRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Combobox',
  component: ComboboxRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

// The DS Select look: an Input-shaped field with a chevron, over the Select's dropdown panel.
const root = 'flex w-240 flex-col gap-4';
const field = 'group/field relative';
// Room for the chevron at the end, and for the value icon at the start once one shows.
const input = cn(
  inputRecipe({ error: false, size: 'default' }),
  'pe-36 group-has-[[data-slot=combobox-value-icon]]/field:ps-36',
);
const valueIcon =
  'pointer-events-none absolute start-12 top-1/2 inline-flex -translate-y-1/2 text-icon-secondary [&_svg]:icon-md';
// `SelectArrow`'s chevron, as a button that opens and closes the list.
const trigger =
  'absolute end-12 top-1/2 inline-flex -translate-y-1/2 cursor-pointer text-icon-secondary [&_svg]:icon-md [&_svg]:transition-transform data-[state=open]:[&_svg]:rotate-180';
// The DS Select panel is 240px wide (the content writes `min-width: max-content`, so `min-w-*` can't), and its rows sit 1px apart.
const panel = cn(menuPanelClasses, 'w-240 max-h-240');
const list = 'flex flex-col gap-1';
// The engine hides items that don't match with `hidden`, which `flex` would override. A selected
// row keeps `SelectOption`'s background.
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-selected:bg-states-primary-active [&[hidden]]:hidden',
);
const itemIcon = 'inline-flex text-icon-secondary';
// What the field's text matched, marked in place: bold, on the item's own background.
const itemText = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-text-primary';
const empty = 'px-8 py-6 text-sm text-text-secondary not-data-empty:hidden';

const REGIONS = [
  { value: 'fra', label: 'Frankfurt' },
  { value: 'ams', label: 'Amsterdam' },
  { value: 'sin', label: 'Singapore' },
  { value: 'tok', label: 'Tokyo' },
  { value: 'nyc', label: 'New York' },
];

/** Type "am": the list narrows to Amsterdam, with "Am" in bold. Press Down Arrow, then Enter: the field shows Amsterdam and its pin. Delete the text and press Escape: Amsterdam comes back. */
export const Single: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox' className={root}>
    <ComboboxLabel className={fieldLabelClasses}>Region</ComboboxLabel>
    <div className={field}>
      <ComboboxValueIcon className={valueIcon} />
      <ComboboxInput placeholder='Start typing…' className={input} />
      <ComboboxTrigger aria-label='Show regions' className={trigger}>
        <ChevronDown />
      </ComboboxTrigger>
    </div>
    <ComboboxContent className={panel}>
      <ComboboxList className={list}>
        {REGIONS.map(region => (
          <ComboboxItem key={region.value} value={region.value} className={item}>
            <ComboboxItemIcon className={itemIcon}>
              <MapPin />
            </ComboboxItemIcon>
            <ComboboxItemText className={itemText}>{region.label}</ComboboxItemText>
            <ComboboxItemIndicator className={menuItemIndicatorClasses}>
              <Check />
            </ComboboxItemIndicator>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className={empty}>No regions</ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);

/** Type "ops": no tag matches, so Create a tag is highlighted. Press Enter: ops joins the list and becomes the value. Type "back" instead and Enter chooses backend. */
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
      className={root}
    >
      <ComboboxLabel className={fieldLabelClasses}>Tag</ComboboxLabel>
      <div className={field}>
        <ComboboxInput placeholder='Type a new tag…' className={input} />
        <ComboboxTrigger aria-label='Show tags' className={trigger}>
          <ChevronDown />
        </ComboboxTrigger>
      </div>
      <ComboboxContent className={panel}>
        <ComboboxList className={list}>
          {tags.map(tag => (
            <ComboboxItem key={tag} value={tag} className={item}>
              <ComboboxItemText className={itemText}>{tag}</ComboboxItemText>
              <ComboboxItemIndicator className={menuItemIndicatorClasses}>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
          <ComboboxCreate onCreate={addTag} className={item}>
            <Plus className='text-icon-secondary' />
            Create a tag
          </ComboboxCreate>
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

// `SelectInput` with `multiple`: the box holds the chips, then the clear button and the chevron.
const chipsField = 'relative';
const chips = cn(
  inputRecipe({ error: false, size: 'default' }),
  'h-auto min-h-36 flex-wrap items-center gap-4 py-5 ps-6 pe-56',
  // The ring of a focused input, while focus is anywhere in the box.
  'focus-within:border-border-strong-primary focus-within:ring-3 focus-within:ring-focus-primary',
);
// `Tag` at the size `SelectInput` gives it. The chips the box can't fit get `hidden`.
const chip = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'large',
  }),
  'gap-2 [&[hidden]]:hidden',
);
const chipRemove = 'inline-flex cursor-pointer';
const chipsInput =
  'h-24 min-w-64 flex-1 bg-transparent outline-none placeholder:text-text-secondary';
const clear =
  'absolute end-36 top-1/2 inline-flex -translate-y-1/2 cursor-pointer text-icon-secondary [&_svg]:icon-md';
// The DS checkbox reads `data-state`; these parts write `data-selected` or `data-checked`.
const checkbox = cn(
  checkboxClasses,
  'my-0 ms-auto self-center data-selected:border-none data-selected:bg-bg-fill-brand [&_svg]:invisible data-selected:[&_svg]:visible',
);
const selectAllCheckbox = cn(
  checkboxClasses,
  'my-0 ms-auto self-center group-data-checked:border-none group-data-checked:bg-bg-fill-brand group-data-indeterminate:border-none group-data-indeterminate:bg-bg-fill-brand',
);
const regionLabel = (value: string) =>
  REGIONS.find(region => region.value === value)?.label ?? value;

/** Frankfurt and Singapore are chips. Press Left Arrow in the empty field to walk the chips, and Backspace to remove one. Choose Select all: the chips that don't fit fold into "+N more". */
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
      className='flex w-400 flex-col gap-4'
    >
      <ComboboxLabel className={fieldLabelClasses}>Regions</ComboboxLabel>
      <div className={chipsField}>
        <ComboboxChips className={chips}>
          {value.map(region => (
            <ComboboxChip key={region} value={region} className={chip}>
              {regionLabel(region)}
              <ComboboxChipRemove
                aria-label={`Remove ${regionLabel(region)}`}
                className={chipRemove}
              >
                <X />
              </ComboboxChipRemove>
            </ComboboxChip>
          ))}
          <ComboboxChipsOverflow text className={chip} />
          <ComboboxInput placeholder='Add a region…' className={chipsInput} />
        </ComboboxChips>
        <ComboboxClear aria-label='Clear regions' className={clear}>
          <X />
        </ComboboxClear>
        <ComboboxTrigger aria-label='Show regions' className={trigger}>
          <ChevronDown />
        </ComboboxTrigger>
      </div>
      <ComboboxContent className={panel}>
        <ComboboxList className={list}>
          <ComboboxSelectAll className={cn(item, 'group')}>
            Select all
            <span aria-hidden='true' className={selectAllCheckbox}>
              <span className='hidden group-data-checked:flex'>
                <Check />
              </span>
              <span className='hidden group-data-indeterminate:flex'>
                <Minus />
              </span>
            </span>
          </ComboboxSelectAll>
          {REGIONS.map(region => (
            <ComboboxItem key={region.value} value={region.value} className={item}>
              <ComboboxItemText className={itemText}>{region.label}</ComboboxItemText>
              <ComboboxItemIndicator keepMounted className={checkbox}>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxEmpty className={empty}>No regions</ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

const ROW = 32;
const MANY = Array.from({ length: 10_000 }, (_, index) => ({
  value: `item-${index + 1}`,
  label: `Item ${index + 1}`,
}));

/** 10,000 items, with only the rows in view mounted. Press Down Arrow to open the list, then End: the highlight reaches Item 10000 and the list scrolls to it. Type "999" to filter the data. */
export const Virtualized: StoryFn<typeof meta> = () => {
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const shown = needle ? MANY.filter(entry => entry.label.toLowerCase().includes(needle)) : MANY;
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
      className={root}
    >
      <ComboboxLabel className={fieldLabelClasses}>Item</ComboboxLabel>
      <ComboboxInput placeholder='Search 10,000 items…' className={input} />
      <ComboboxContent className={cn(menuPanelClasses, 'w-240')}>
        <div ref={virtualizer.connect} className='max-h-240 overflow-auto'>
          <ComboboxList className='relative' style={{ height: size }}>
            {items.map(row => {
              const entry = shown[row.index];
              return entry ? (
                <ComboboxItem
                  key={entry.value}
                  value={entry.value}
                  index={row.index}
                  data-testid={`row-${entry.value}`}
                  className={cn(item, 'absolute inset-x-0')}
                  style={{ top: row.start, height: ROW }}
                >
                  {entry.label}
                </ComboboxItem>
              ) : null;
            })}
          </ComboboxList>
        </div>
        <ComboboxEmpty className={empty}>No items</ComboboxEmpty>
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
const path = 'text-xs text-text-secondary';

/** A tree searched as one list: each rule shows its path under its label. Type "sql": SQLi comes first, then Scanner, found through SQL tools. RCE is disabled, so the arrows skip it. */
export const Levels: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox' items={RULE_ITEMS} filter='fuzzy' className={root}>
    <ComboboxLabel className={fieldLabelClasses}>Rule</ComboboxLabel>
    <div className={field}>
      <ComboboxInput placeholder='Search rules…' className={input} />
      <ComboboxTrigger aria-label='Show rules' className={trigger}>
        <ChevronDown />
      </ComboboxTrigger>
    </div>
    <ComboboxContent className={panel}>
      <ComboboxList className={list}>
        {RULE_ITEMS.map(rule => (
          <ComboboxItem
            key={rule.value}
            value={rule.value}
            label={rule.label}
            keywords={rule.keywords}
            disabled={rule.disabled}
            className={cn(item, 'flex-col items-start gap-0')}
          >
            <span>{rule.label}</span>
            <span className={path}>{rule.keywords?.[0]}</span>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty className={empty}>No rules</ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);
