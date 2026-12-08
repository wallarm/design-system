import type { Meta, StoryFn } from 'storybook-react-rsbuild';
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
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../../recipes';

// The example of the "createAsyncOptions" page: a combobox whose cities come from a fake server
// through `useAsyncOptions`.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createAsyncOptions',
  component: ComboboxRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof ComboboxRoot>;

export default meta;

const root = 'flex w-240 flex-col gap-4';
const input = inputRecipe({ error: false, size: 'default' });
const panel = cn(menuPanelClasses, 'w-240 max-h-240');
const list = 'flex flex-col gap-1';
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-selected:bg-states-primary-active',
);
const note = 'px-8 py-6 text-sm text-text-secondary';
// The empty part says "No cities" only once a load has answered with nothing.
const empty = cn(note, 'not-data-empty:hidden data-loading:hidden');
const status = cn(note, 'not-data-loading:hidden');
const failure = 'flex items-center justify-between gap-8 px-8 py-4 text-sm text-text-danger';
const retryButton = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

type City = { value: string; label: string };

const CITIES: City[] = [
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
  'Vienna',
  'Warsaw',
  'Zurich',
].map(label => ({ value: label.toLowerCase(), label }));

// The text the fake server fails for.
const FAILING_QUERY = 'oops';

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

const searchCities = async (query: string, { signal }: AsyncOptionsContext) => {
  await wait(800, signal);
  const text = query.trim().toLowerCase();
  if (text === FAILING_QUERY) throw new Error('The server is down');
  return CITIES.filter(city => city.label.toLowerCase().includes(text));
};

/** Type "b": Loading… shows at once, then every city with a b in it. Add "u": the list keeps those cities until Bucharest and Budapest land. Type "zz" to see No cities; clear the field and it asks for a city name again. Type "oops": the fake server fails and Retry shows; pressing it loads "oops" again, and focus stays in the field. */
export const Search: StoryFn<typeof meta> = () => {
  const cities = useAsyncOptions(searchCities, { minLength: 1 });
  // Choosing a city puts its label in the input: that isn't a new search.
  const handleQueryChange = (query: string, details: TextChangeDetails<string>) => {
    if (details.reason === 'input-change') cities.setQuery(query, details);
  };
  const handleRetry = () => cities.reload();
  const failed = cities.status === 'error';
  // An empty field hasn't searched yet: it asks for text instead of saying "No cities".
  const blank = cities.query.trim() === '';

  return (
    <ComboboxRoot
      data-testid='async-options-search'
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
        <ComboboxStatus className={status}>
          {cities.status === 'loading' ? 'Loading…' : null}
        </ComboboxStatus>
        <ComboboxEmpty className={failed ? 'hidden' : empty}>
          {blank ? 'Type a city name' : 'No cities'}
        </ComboboxEmpty>
        {failed ? (
          <div className={failure}>
            Couldn’t load cities
            <button type='button' className={retryButton} onClick={handleRetry}>
              Retry
            </button>
          </div>
        ) : null}
      </ComboboxContent>
    </ComboboxRoot>
  );
};
