import { type SubmitEvent, useState } from 'react';

import type { ListStatus } from '@wallarm-org/behaviors';
import {
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteControl,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIcon,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteRoot,
  AutocompleteSeparator,
  AutocompleteStatus,
  AutocompleteTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown, Clock, FileText, Globe, Search, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Autocomplete',
  component: AutocompleteRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof AutocompleteRoot>;

export default meta;

const COUNTRIES = ['Argentina', 'Armenia', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada'];
const SERVICES = ['Cloud WAF', 'API Security', 'Scanner', 'Threat Replay Testing', 'Rules'];

/** Type "ar": the list narrows to Argentina and Armenia, with the matched letters in bold. Press Down Arrow to highlight Argentina, then Enter to fill the field with it. Type "zz" to see No matches. */
export const Basic: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete'>
    <AutocompleteLabel>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Start typing…' />
    <AutocompleteContent>
      <AutocompleteList>
        <AutocompleteGroup>
          <AutocompleteGroupLabel>Countries</AutocompleteGroupLabel>
          {COUNTRIES.map(country => (
            <AutocompleteItem key={country} value={country}>
              <AutocompleteItemText>{country}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteGroup>
      </AutocompleteList>
      <AutocompleteEmpty>No matches</AutocompleteEmpty>
    </AutocompleteContent>
  </AutocompleteRoot>
);

/** Type "au": the field completes to "australia", with "stralia" selected. Press Right Arrow to keep it, or Backspace or Escape to take it back to "au". Down Arrow fills in Austria instead. */
export const InlineComplete: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' inlineComplete>
    <AutocompleteLabel>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Type "au"…' />
    <AutocompleteContent>
      {COUNTRIES.map(country => (
        <AutocompleteItem key={country} value={country}>
          <AutocompleteItemText>{country}</AutocompleteItemText>
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);

/** Type "trt": only Threat Replay Testing matches, by its letters in order, and it is highlighted. Press Enter to fill the field with it. */
export const Fuzzy: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' filter='fuzzy' autoHighlight>
    <AutocompleteLabel>Service</AutocompleteLabel>
    <AutocompleteInput placeholder='Try "trt"…' />
    <AutocompleteContent>
      {SERVICES.map(service => (
        <AutocompleteItem key={service} value={service}>
          <AutocompleteItemText>{service}</AutocompleteItemText>
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);

const PAGES = ['Attacks', 'API inventory', 'Rules', 'Settings'];
const DOCS = ['Writing rules', 'API discovery', 'Filtering modes'];

/**
 * A search box: the chevron opens every suggestion, the × empties the field. Type "api" and press
 * Enter with nothing highlighted: Searched shows "api". Pick API discovery instead: with
 * `submitOnSelect` the choice submits too. Pages and docs are groups with icons, a separator
 * between them.
 */
export const SearchBox: StoryFn<typeof meta> = () => {
  const [searched, setSearched] = useState('nothing');

  const handleSubmit = (value: string) => setSearched(value || 'nothing');

  return (
    <>
      <AutocompleteRoot data-testid='search' submitOnSelect onSubmit={handleSubmit}>
        <AutocompleteLabel>Search</AutocompleteLabel>
        <AutocompleteControl>
          <AutocompleteInput placeholder='Pages and docs…' />
          <AutocompleteClear aria-label='Clear search'>
            <X />
          </AutocompleteClear>
          <AutocompleteTrigger aria-label='Show suggestions'>
            <ChevronDown />
          </AutocompleteTrigger>
        </AutocompleteControl>
        <AutocompleteContent>
          <AutocompleteList>
            <AutocompleteGroup>
              <AutocompleteGroupLabel>Pages</AutocompleteGroupLabel>
              {PAGES.map(page => (
                <AutocompleteItem key={page} value={page}>
                  <AutocompleteItemIcon>
                    <Globe />
                  </AutocompleteItemIcon>
                  <AutocompleteItemText>{page}</AutocompleteItemText>
                </AutocompleteItem>
              ))}
            </AutocompleteGroup>
            <AutocompleteSeparator />
            <AutocompleteGroup>
              <AutocompleteGroupLabel>Docs</AutocompleteGroupLabel>
              {DOCS.map(doc => (
                <AutocompleteItem key={doc} value={doc}>
                  <AutocompleteItemIcon>
                    <FileText />
                  </AutocompleteItemIcon>
                  <AutocompleteItemText>{doc}</AutocompleteItemText>
                </AutocompleteItem>
              ))}
            </AutocompleteGroup>
          </AutocompleteList>
          <AutocompleteEmpty>No matches</AutocompleteEmpty>
        </AutocompleteContent>
      </AutocompleteRoot>
      <output data-testid='search-searched'>Searched: {searched}</output>
    </>
  );
};

const CITIES = [
  'Amsterdam',
  'Berlin',
  'Frankfurt',
  'Lisbon',
  'London',
  'Madrid',
  'Paris',
  'Singapore',
  'Tokyo',
].map(city => ({ value: city.toLowerCase(), label: city }));
const RECENT = [
  { value: 'paris', label: 'Paris' },
  { value: 'tokyo', label: 'Tokyo' },
];

/** Focus City: `openOnFocus` opens the recent searches, Paris and Tokyo (`emptyItems`), before anything is typed. Type "l": the list switches to the cities, `items`, that hold an l. */
export const RecentSearches: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const shown = value ? CITIES : RECENT;

  return (
    <AutocompleteRoot
      data-testid='autocomplete'
      items={CITIES}
      emptyItems={RECENT}
      openOnFocus
      value={value}
      onValueChange={setValue}
    >
      <AutocompleteLabel>City</AutocompleteLabel>
      <AutocompleteInput placeholder='Focus to see recent…' />
      <AutocompleteContent>
        <AutocompleteList>
          {shown.map(city => (
            <AutocompleteItem key={city.value} value={city.value} label={city.label}>
              {value ? null : (
                <AutocompleteItemIcon>
                  <Clock />
                </AutocompleteItemIcon>
              )}
              <AutocompleteItemText>{city.label}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteList>
        <AutocompleteEmpty>No cities</AutocompleteEmpty>
      </AutocompleteContent>
    </AutocompleteRoot>
  );
};

const RULES = Array.from({ length: 30 }, (_, index) => `Rule ${index + 1}`);

/** Results a server filters: type "1" and the list says Loading… for a moment (`status`, `aria-busy`), then the rules that hold a 1. `filter={false}` keeps what the server sent. */
export const Loading: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [status, setStatus] = useState<ListStatus>('idle');

  const handleValueChange = (next: string) => {
    setValue(next);
    setStatus('loading');
    setTimeout(() => {
      setResults(RULES.filter(rule => rule.includes(next.trim())));
      setStatus('idle');
    }, 600);
  };

  return (
    <AutocompleteRoot
      data-testid='autocomplete'
      filter={false}
      status={status}
      value={value}
      onValueChange={handleValueChange}
    >
      <AutocompleteLabel>Rule</AutocompleteLabel>
      <AutocompleteInput placeholder='Type a number…' />
      <AutocompleteContent>
        <AutocompleteList>
          {results.map(rule => (
            <AutocompleteItem key={rule} value={rule}>
              <AutocompleteItemText>{rule}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteList>
        <AutocompleteStatus>
          {status === 'loading' ? 'Loading…' : `${results.length} rules`}
        </AutocompleteStatus>
        <AutocompleteEmpty>No rules</AutocompleteEmpty>
      </AutocompleteContent>
    </AutocompleteRoot>
  );
};

/** The field is the form control. Press Send with it empty: `required` stops the form. Type a host and Send: Sent shows `host=…`. Reset brings back the default text. The second field is `readOnly`, the third `disabled`. */
export const Forms: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = [...new FormData(event.currentTarget)].map(
      ([key, value]) => `${key}=${typeof value === 'string' ? value : value.name}`,
    );
    setSent(fields.join('&'));
  };

  return (
    <form onSubmit={handleSubmit}>
      <AutocompleteRoot data-testid='host' name='host' required>
        <AutocompleteLabel>Host</AutocompleteLabel>
        <AutocompleteInput placeholder='api.example.com' />
        <AutocompleteContent>
          {['api.example.com', 'app.example.com'].map(host => (
            <AutocompleteItem key={host} value={host}>
              <AutocompleteItemText>{host}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteContent>
      </AutocompleteRoot>
      <AutocompleteRoot data-testid='region' name='region' readOnly defaultValue='eu-central'>
        <AutocompleteLabel>Region (read-only)</AutocompleteLabel>
        <AutocompleteInput />
      </AutocompleteRoot>
      <AutocompleteRoot data-testid='zone' name='zone' disabled defaultValue='zone-a'>
        <AutocompleteLabel>Zone (disabled)</AutocompleteLabel>
        <AutocompleteInput />
      </AutocompleteRoot>
      <button type='submit'>
        <Search />
        Send
      </button>
      <button type='reset'>Reset</button>
      <output data-testid='forms-sent'>Sent: {sent}</output>
    </form>
  );
};
