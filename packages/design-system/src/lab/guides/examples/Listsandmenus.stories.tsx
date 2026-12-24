import type { AsyncOptionsContext, TextChangeDetails } from '@wallarm-org/behaviors';
import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxRoot,
  ComboboxStatus,
  useAsyncOptions,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Listsandmenus',
  component: ComboboxRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

const root = 'flex w-240 flex-col gap-4';
const input = inputRecipe({ error: false, size: 'default' });
const panel = cn(menuPanelClasses, 'max-h-240 w-240');
const list = 'flex flex-col gap-1';
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-selected:bg-states-primary-active',
);
const note = 'px-8 py-6 text-sm text-text-secondary';
// The empty part says "No …" only once a load has answered with nothing.
const empty = cn(note, 'not-data-empty:hidden data-loading:hidden');
const status = cn(note, 'not-data-loading:hidden');

type Option = { value: string; label: string };

const CITIES: Option[] = [
  'Amsterdam',
  'Athens',
  'Barcelona',
  'Berlin',
  'Bern',
  'Brussels',
  'Bucharest',
  'Budapest',
  'Copenhagen',
  'Dublin',
  'Helsinki',
  'Lisbon',
  'Ljubljana',
  'London',
  'Madrid',
  'Milan',
  'Oslo',
  'Paris',
  'Prague',
  'Riga',
  'Rome',
  'Sofia',
  'Stockholm',
  'Tallinn',
  'Vienna',
  'Vilnius',
  'Warsaw',
  'Zagreb',
  'Zurich',
].map(label => ({ value: label.toLowerCase(), label }));

const RULES: Option[] = Array.from({ length: 100 }, (_, index) => ({
  value: `rule-${index + 1}`,
  label: `Rule ${index + 1}`,
}));
const PAGE = 20;

// A stand-in for `fetch`: answers after `ms`, or rejects as soon as `signal` aborts.
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

const matches = (query: string) => (option: Option) =>
  option.label.toLowerCase().includes(query.trim().toLowerCase());

const searchCities = async (query: string, { signal }: AsyncOptionsContext) => {
  await wait(600, signal);
  return CITIES.filter(matches(query));
};

const loadRules = async (query: string, { signal, page }: AsyncOptionsContext) => {
  await wait(600, signal);
  const found = RULES.filter(matches(query));
  const start = page * PAGE;
  return { items: found.slice(start, start + PAGE), hasMore: start + PAGE < found.length };
};

/** Type "b": Loading shows for a moment, then every city with a b in it. Add "u": only Bucharest and Budapest are left. Press Down Arrow, then Enter to choose Bucharest. Type "zz" to see No cities. */
export const AsyncSearch: StoryFn<typeof meta> = () => {
  const cities = useAsyncOptions(searchCities, { minLength: 1 });
  // Choosing a city puts its label in the input: that isn't a new search.
  const handleQueryChange = (query: string, details: TextChangeDetails<string>) => {
    if (details.reason === 'input-change') cities.setQuery(query);
  };

  return (
    <ComboboxRoot
      data-testid='lists-async-search'
      items={cities.items}
      filter={false}
      status={cities.status}
      onQueryChange={handleQueryChange}
      className={root}
    >
      <ComboboxLabel className={fieldLabelClasses}>City</ComboboxLabel>
      <ComboboxInput placeholder='Search cities…' className={input} />
      <ComboboxContent className={panel}>
        <ComboboxList className={list}>
          {cities.items.map(city => (
            <ComboboxItem key={city.value} value={city.value} className={item}>
              {city.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxStatus className={status}>Loading…</ComboboxStatus>
        <ComboboxEmpty className={empty}>No cities</ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};

/** Click the field: Rule 1 to Rule 20 load. Scroll the list down, or press Down Arrow until Rule 20: Rule 21 to Rule 40 are added. Type "7": the search starts again from its first page. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const rules = useAsyncOptions(loadRules, { immediate: true });
  const handleQueryChange = (query: string, details: TextChangeDetails<string>) => {
    if (details.reason === 'input-change') rules.setQuery(query);
  };

  return (
    <ComboboxRoot
      data-testid='lists-load-more'
      items={rules.items}
      filter={false}
      status={rules.status}
      onQueryChange={handleQueryChange}
      onLoadMore={rules.loadMore}
      className={root}
    >
      <ComboboxLabel className={fieldLabelClasses}>Rule</ComboboxLabel>
      <ComboboxInput placeholder='Search rules…' className={input} />
      <ComboboxContent className={panel}>
        <ComboboxList className={list}>
          {rules.items.map(rule => (
            <ComboboxItem key={rule.value} value={rule.value} className={item}>
              {rule.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
        <ComboboxStatus className={status}>Loading…</ComboboxStatus>
        <ComboboxEmpty className={empty}>No rules</ComboboxEmpty>
      </ComboboxContent>
    </ComboboxRoot>
  );
};
