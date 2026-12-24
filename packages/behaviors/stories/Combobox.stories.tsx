import { type SubmitEvent, useLayoutEffect, useState } from 'react';

import {
  type ListHighlightDetails,
  type ListStatus,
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
  ComboboxControl,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxFormInput,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxRoot,
  ComboboxSelectAll,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  ComboboxValueIcon,
  ComboboxValueInput,
  useVirtualizer,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, ChevronDown, MapPin, Minus, Plus, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Combobox',
  component: ComboboxRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

const REGIONS = [
  { value: 'fra', label: 'Frankfurt' },
  { value: 'ams', label: 'Amsterdam' },
  { value: 'sin', label: 'Singapore' },
  { value: 'tok', label: 'Tokyo' },
  { value: 'nyc', label: 'New York' },
];
const regionLabel = (value: string) =>
  REGIONS.find(region => region.value === value)?.label ?? value;

/** Type "am": the list narrows to Amsterdam, with "Am" in bold. Press Down Arrow, then Enter: the field shows Amsterdam and its pin. Delete the text and press Escape: Amsterdam comes back. */
export const Single: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox'>
    <ComboboxLabel>Region</ComboboxLabel>
    <ComboboxControl>
      <ComboboxValueIcon />
      <ComboboxInput placeholder='Start typing…' />
      <ComboboxTrigger aria-label='Show regions'>
        <ChevronDown />
      </ComboboxTrigger>
    </ComboboxControl>
    <ComboboxContent>
      <ComboboxList>
        {REGIONS.map(region => (
          <ComboboxItem key={region.value} value={region.value}>
            <ComboboxItemIcon>
              <MapPin />
            </ComboboxItemIcon>
            <ComboboxItemText>{region.label}</ComboboxItemText>
            <ComboboxItemIndicator>
              <Check />
            </ComboboxItemIndicator>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty>No regions</ComboboxEmpty>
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
    <ComboboxRoot data-testid='combobox' value={value} onValueChange={onValueChange} autoHighlight>
      <ComboboxLabel>Tag</ComboboxLabel>
      <ComboboxControl>
        <ComboboxInput placeholder='Type a new tag…' />
        <ComboboxTrigger aria-label='Show tags'>
          <ChevronDown />
        </ComboboxTrigger>
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxList>
          {tags.map(tag => (
            <ComboboxItem key={tag} value={tag}>
              <ComboboxItemText>{tag}</ComboboxItemText>
              <ComboboxItemIndicator>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
          <ComboboxCreate onCreate={addTag}>
            <Plus />
            Create a tag
          </ComboboxCreate>
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

/** Frankfurt and Singapore are chips. Press Left Arrow in the empty field to walk the chips, and Backspace to remove one. Choose Select all: the chips that don't fit fold into "+N more". The × clears them all. */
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
    >
      <ComboboxLabel>Regions</ComboboxLabel>
      <ComboboxControl>
        <ComboboxChips>
          {value.map(region => (
            <ComboboxChip key={region} value={region}>
              {regionLabel(region)}
              <ComboboxChipRemove aria-label={`Remove ${regionLabel(region)}`}>
                <X />
              </ComboboxChipRemove>
            </ComboboxChip>
          ))}
          <ComboboxChipsOverflow text />
          <ComboboxInput placeholder='Add a region…' />
        </ComboboxChips>
        <ComboboxClear aria-label='Clear regions'>
          <X />
        </ComboboxClear>
        <ComboboxTrigger aria-label='Show regions'>
          <ChevronDown />
        </ComboboxTrigger>
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxList>
          <ComboboxSelectAll>
            Select all
            <Check />
            <Minus />
          </ComboboxSelectAll>
          {REGIONS.map(region => (
            <ComboboxItem key={region.value} value={region.value}>
              <ComboboxItemText>{region.label}</ComboboxItemText>
              <ComboboxItemIndicator keepMounted>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxEmpty>No regions</ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

const PROTECTION = ['Cloud WAF', 'API Security', 'Bot protection'];
const TESTING = ['Scanner', 'Threat Replay'];

/** Open Service: the items sit in two groups, each named by its label, with a rule between them. Type "s": the arrows walk the matches across both groups as one list, and a group with no match hides with its label. */
export const Groups: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox'>
    <ComboboxLabel>Service</ComboboxLabel>
    <ComboboxControl>
      <ComboboxInput placeholder='Start typing…' />
      <ComboboxTrigger aria-label='Show services'>
        <ChevronDown />
      </ComboboxTrigger>
    </ComboboxControl>
    <ComboboxContent>
      <ComboboxList>
        <ComboboxGroup>
          <ComboboxGroupLabel>Protection</ComboboxGroupLabel>
          {PROTECTION.map(service => (
            <ComboboxItem key={service} value={service}>
              <ComboboxItemText>{service}</ComboboxItemText>
              <ComboboxItemIndicator>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxGroup>
        <ComboboxSeparator />
        <ComboboxGroup>
          <ComboboxGroupLabel>Testing</ComboboxGroupLabel>
          {TESTING.map(service => (
            <ComboboxItem key={service} value={service}>
              <ComboboxItemText>{service}</ComboboxItemText>
              <ComboboxItemIndicator>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxGroup>
      </ComboboxList>
      <ComboboxEmpty>No services</ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);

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
    >
      <ComboboxLabel>Item</ComboboxLabel>
      <ComboboxInput placeholder='Search 10,000 items…' />
      <ComboboxContent>
        {/* The list scrolls; a box inside it is as tall as every row, each row at its offset. */}
        <ComboboxList ref={virtualizer.connect}>
          <div style={{ height: size }}>
            {items.map(row => {
              const entry = shown[row.index];
              return entry ? (
                <ComboboxItem
                  key={entry.value}
                  value={entry.value}
                  index={row.index}
                  data-testid={`row-${entry.value}`}
                  style={{ top: row.start, height: ROW }}
                >
                  {entry.label}
                </ComboboxItem>
              ) : null;
            })}
          </div>
        </ComboboxList>
        <ComboboxEmpty>No items</ComboboxEmpty>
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

/** A tree searched as one list: each rule shows its path under its label. Type "sql": SQLi comes first, then Scanner, found through SQL tools. RCE is disabled, so the arrows skip it. */
export const Levels: StoryFn<typeof meta> = () => (
  <ComboboxRoot data-testid='combobox' items={RULE_ITEMS} filter='fuzzy'>
    <ComboboxLabel>Rule</ComboboxLabel>
    <ComboboxControl>
      <ComboboxInput placeholder='Search rules…' />
      <ComboboxTrigger aria-label='Show rules'>
        <ChevronDown />
      </ComboboxTrigger>
    </ComboboxControl>
    <ComboboxContent>
      <ComboboxList>
        {RULE_ITEMS.map(rule => (
          <ComboboxItem
            key={rule.value}
            value={rule.value}
            label={rule.label}
            keywords={rule.keywords}
            disabled={rule.disabled}
          >
            <ComboboxItemText>{rule.label}</ComboboxItemText>
            <small>{rule.keywords?.[0]}</small>
          </ComboboxItem>
        ))}
      </ComboboxList>
      <ComboboxEmpty>No rules</ComboboxEmpty>
    </ComboboxContent>
  </ComboboxRoot>
);

/** `allowCustomValue`: type "eu-west-3", which no item has, and press Enter or Tab away: the text is the value, and the line reads it. Choosing an item works as before. */
export const CustomValue: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);
  const onValueChange = (next: string | string[] | null) =>
    setValue(Array.isArray(next) ? (next[0] ?? null) : next);
  return (
    <>
      <ComboboxRoot
        data-testid='combobox'
        allowCustomValue
        value={value}
        onValueChange={onValueChange}
      >
        <ComboboxLabel>Zone</ComboboxLabel>
        <ComboboxInput placeholder='Pick or type a zone…' />
        <ComboboxContent>
          <ComboboxList>
            {['eu-central-1', 'eu-west-1', 'us-east-1'].map(zone => (
              <ComboboxItem key={zone} value={zone}>
                <ComboboxItemText>{zone}</ComboboxItemText>
                <ComboboxItemIndicator>
                  <Check />
                </ComboboxItemIndicator>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </ComboboxRoot>
      <output data-testid='combobox-value'>Value: {value ?? 'none'}</output>
    </>
  );
};

const CITIES = ['Amsterdam', 'Berlin', 'Frankfurt', 'Lisbon', 'London', 'Madrid', 'Paris'];

/** Results a server filters: type "l" and the status says Loading… while the list is `aria-busy`, then the cities that hold an l, and their count. `filter={false}` keeps what the server sent. */
export const AsyncSearch: StoryFn<typeof meta> = () => {
  const [results, setResults] = useState(CITIES);
  const [status, setStatus] = useState<ListStatus>('idle');

  const onQueryChange = (query: string, details: TextChangeDetails<string>) => {
    if (details.reason !== 'input-change') return;
    setStatus('loading');
    setTimeout(() => {
      const needle = query.trim().toLowerCase();
      setResults(CITIES.filter(city => city.toLowerCase().includes(needle)));
      setStatus('idle');
    }, 600);
  };

  return (
    <ComboboxRoot
      data-testid='combobox'
      filter={false}
      status={status}
      onQueryChange={onQueryChange}
    >
      <ComboboxLabel>City</ComboboxLabel>
      <ComboboxInput placeholder='Search cities…' />
      <ComboboxContent>
        <ComboboxList>
          {results.map(city => (
            <ComboboxItem key={city} value={city}>
              <ComboboxItemText>{city}</ComboboxItemText>
              <ComboboxItemIndicator>
                <Check />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxStatus>
          {status === 'loading' ? 'Loading…' : `${results.length} cities`}
        </ComboboxStatus>
        <ComboboxEmpty>No cities</ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

/**
 * Two fields in a form. Region is `required`: Send with it empty stops the form. Its
 * `ComboboxFormInput` submits the value. Pick Regions too (two at most, `maxSelected`): one
 * `ComboboxValueInput` per value submits each, and `ComboboxValue` sums them up. Send: Sent lists
 * what the form got. Reset restores the defaults.
 */
export const Forms: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing');
  const [regions, setRegions] = useState<string[]>(['ams']);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = [...new FormData(event.currentTarget)].map(
      ([key, value]) => `${key}=${typeof value === 'string' ? value : value.name}`,
    );
    setSent(fields.join('&') || 'nothing');
  };
  const onRegionsChange = (next: string | string[] | null) =>
    setRegions(Array.isArray(next) ? next : []);

  return (
    <form onSubmit={handleSubmit}>
      <ComboboxRoot data-testid='region' name='region' required>
        <ComboboxLabel>Region</ComboboxLabel>
        <ComboboxInput placeholder='Pick a region…' />
        <ComboboxFormInput />
        <ComboboxContent>
          <ComboboxList>
            {REGIONS.map(region => (
              <ComboboxItem key={region.value} value={region.value}>
                <ComboboxItemText>{region.label}</ComboboxItemText>
                <ComboboxItemIndicator>
                  <Check />
                </ComboboxItemIndicator>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </ComboboxRoot>
      <ComboboxRoot
        data-testid='regions'
        name='regions'
        multiple
        maxSelected={2}
        items={REGIONS}
        value={regions}
        onValueChange={onRegionsChange}
      >
        <ComboboxLabel>Regions (two at most)</ComboboxLabel>
        <ComboboxValue>{regions.map(regionLabel).join(', ') || 'None picked'}</ComboboxValue>
        <ComboboxInput placeholder='Add a region…' />
        {regions.map(region => (
          <ComboboxValueInput key={region} value={region} />
        ))}
        <ComboboxContent>
          <ComboboxList>
            {REGIONS.map(region => (
              <ComboboxItem key={region.value} value={region.value}>
                <ComboboxItemText>{region.label}</ComboboxItemText>
                <ComboboxItemIndicator keepMounted>
                  <Check />
                </ComboboxItemIndicator>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </ComboboxRoot>
      <div>
        <button type='submit'>Send</button>
        <button type='reset'>Reset</button>
      </div>
      <output data-testid='forms-sent'>Sent: {sent}</output>
    </form>
  );
};

/** The first field is `readOnly`: it takes focus and its list opens, but nothing changes. The second is `disabled`: Tab passes over it. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <ComboboxRoot data-testid='read-only' items={REGIONS} readOnly defaultValue='fra'>
      <ComboboxLabel>Region (read-only)</ComboboxLabel>
      <ComboboxInput />
      <ComboboxContent>
        <ComboboxList>
          {REGIONS.map(region => (
            <ComboboxItem key={region.value} value={region.value}>
              <ComboboxItemText>{region.label}</ComboboxItemText>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
    <ComboboxRoot data-testid='disabled' items={REGIONS} disabled defaultValue='tok'>
      <ComboboxLabel>Region (disabled)</ComboboxLabel>
      <ComboboxInput />
      <ComboboxContent>
        <ComboboxList>
          {REGIONS.map(region => (
            <ComboboxItem key={region.value} value={region.value}>
              <ComboboxItemText>{region.label}</ComboboxItemText>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </ComboboxRoot>
  </>
);
