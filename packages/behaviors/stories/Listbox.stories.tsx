import { type ChangeEvent, useState } from 'react';

import type { ListStatus } from '@wallarm-org/behaviors';
import {
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemDescription,
  ListboxItemIndicator,
  ListboxItemText,
  ListboxRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Listbox',
  component: ListboxRoot,
} satisfies Meta<typeof ListboxRoot>;

export default meta;

const fruit = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Date', 'Fig', 'Grape'];

/** Banana is selected and takes Tab. Press Down Arrow: focus moves to Cherry, but Banana stays selected. Press Space or Enter, or click, to select Cherry. */
export const Single: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' defaultValue='banana'>
    <ListboxItem value='apple'>
      <ListboxItemText>Apple</ListboxItemText>
      <ListboxItemIndicator>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
    <ListboxItem value='banana'>
      <ListboxItemText>Banana</ListboxItemText>
      <ListboxItemIndicator>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
    <ListboxItem value='cherry'>
      <ListboxItemText>Cherry</ListboxItemText>
      <ListboxItemIndicator>
        <Check />
      </ListboxItemIndicator>
    </ListboxItem>
  </ListboxRoot>
);

const PLANS = [
  { value: 'free', label: 'Free', description: 'One API, community support' },
  { value: 'team', label: 'Team', description: 'Ten APIs, email support' },
  { value: 'enterprise', label: 'Enterprise', description: 'Every API, a support engineer' },
];

/** Each option has a description under its name: a screen reader hears "Team, Ten APIs, email support". Team is selected. */
export const Descriptions: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Plan' defaultValue='team'>
    {PLANS.map(plan => (
      <ListboxItem key={plan.value} value={plan.value}>
        <ListboxItemText>{plan.label}</ListboxItemText>
        <ListboxItemDescription>{plan.description}</ListboxItemDescription>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Click Banana to add it to Apple. Shift+click Date: the selection becomes Banana to Date. Shift+Down Arrow then adds Fig. Ctrl+A (Cmd+A) selects every option. */
export const MultipleWithRange: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit' multiple defaultValue={['apple']}>
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()}>
        <ListboxItemText>{name}</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Focus Apple, then type B: focus moves to Banana. Type B again for Blueberry, or type "ch" quickly for Cherry. */
export const Typeahead: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Fruit'>
    {fruit.map(name => (
      <ListboxItem key={name} value={name.toLowerCase()}>
        <ListboxItemText>{name}</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Focus Apple and press Down Arrow twice: focus runs past the Vegetables label and lands on Kale, as if the groups were one list. */
export const Groups: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Food'>
    <ListboxGroup data-testid='group-fruit'>
      <ListboxGroupLabel>Fruit</ListboxGroupLabel>
      <ListboxItem value='apple'>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana'>
        <ListboxItemText>Banana</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxGroup>
    <hr role='none' />
    <ListboxGroup data-testid='group-vegetables'>
      <ListboxGroupLabel>Vegetables</ListboxGroupLabel>
      <ListboxItem value='kale'>
        <ListboxItemText>Kale</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='leek'>
        <ListboxItemText>Leek</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxGroup>
  </ListboxRoot>
);

/** In the first list, focus Apple and press Down Arrow: focus skips Banana (disabled) and lands on Cherry. The second list is disabled: Tab passes over it. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div data-testid='listbox-disabled-story'>
    <ListboxRoot data-testid='listbox-disabled-option' aria-label='Disabled option' multiple>
      <ListboxItem value='apple'>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana' disabled>
        <ListboxItemText>Banana (disabled)</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='cherry'>
        <ListboxItemText>Cherry</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxRoot>
    <ListboxRoot
      data-testid='listbox-disabled'
      aria-label='Disabled listbox'
      disabled
      defaultValue='apple'
    >
      <ListboxItem value='apple'>
        <ListboxItemText>Apple</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
      <ListboxItem value='banana'>
        <ListboxItemText>Banana</ListboxItemText>
        <ListboxItemIndicator>
          <Check />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxRoot>
  </div>
);

/** M is selected. Press Right Arrow to move focus to L, then Space to select it. Up and Down Arrow do nothing in a horizontal list. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='listbox' aria-label='Size' orientation='horizontal' defaultValue='m'>
    {['S', 'M', 'L', 'XL'].map(size => (
      <ListboxItem key={size} value={size.toLowerCase()}>
        {size}
      </ListboxItem>
    ))}
  </ListboxRoot>
);

/** Type "an" in Filter: only Banana is left and keeps its selection. Type "ch": Banana leaves the list, Cherry takes Tab, and Selected still says banana. */
export const Filtered: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState<string | null>('banana');
  const shown = fruit.filter(name => name.toLowerCase().includes(query.toLowerCase()));

  const handleQuery = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);

  return (
    <>
      <input
        data-testid='listbox-filter'
        aria-label='Filter'
        placeholder='Filter'
        value={query}
        onChange={handleQuery}
      />
      <output data-testid='listbox-value'>Selected: {value ?? 'none'}</output>
      <ListboxRoot data-testid='listbox' aria-label='Fruit' value={value} onValueChange={setValue}>
        {shown.map(name => (
          <ListboxItem key={name} value={name.toLowerCase()}>
            <ListboxItemText>{name}</ListboxItemText>
            <ListboxItemIndicator>
              <Check />
            </ListboxItemIndicator>
          </ListboxItem>
        ))}
      </ListboxRoot>
    </>
  );
};

/** `deselectable`: click Banana, the selected option, again (or press Space on it): the value clears and the line reads none. */
export const Deselectable: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('banana');

  return (
    <>
      <ListboxRoot
        data-testid='listbox'
        aria-label='Fruit'
        deselectable
        value={value}
        onValueChange={setValue}
      >
        {fruit.slice(0, 5).map(name => (
          <ListboxItem key={name} value={name.toLowerCase()}>
            <ListboxItemText>{name}</ListboxItemText>
            <ListboxItemIndicator>
              <Check />
            </ListboxItemIndicator>
          </ListboxItem>
        ))}
      </ListboxRoot>
      <output data-testid='listbox-value'>Selected: {value ?? 'none'}</output>
    </>
  );
};

const HOSTS = Array.from({ length: 40 }, (_, index) => ({
  value: `host-${index + 1}`,
  label: `host-${String(index + 1).padStart(2, '0')}.example.com`,
}));
const PAGE = 10;

/** A paged list: 10 hosts load at first. Focus the list and press End: `onLoadMore` asks for 10 more, the list is `aria-busy` while they load and the line says Loading… Each option's `index` sets `aria-posinset`, out of the `items` passed. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(PAGE);
  const [status, setStatus] = useState<ListStatus>('idle');
  const shown = HOSTS.slice(0, count);

  const handleLoadMore = () => {
    if (count >= HOSTS.length) return;
    setStatus('loading');
    setTimeout(() => {
      setCount(current => current + PAGE);
      setStatus('idle');
    }, 600);
  };

  return (
    <>
      <ListboxRoot
        data-testid='listbox'
        aria-label='Host'
        items={shown}
        onLoadMore={handleLoadMore}
        status={status}
      >
        {shown.map((host, index) => (
          <ListboxItem key={host.value} value={host.value} index={index}>
            <ListboxItemText>{host.label}</ListboxItemText>
            <ListboxItemIndicator>
              <Check />
            </ListboxItemIndicator>
          </ListboxItem>
        ))}
      </ListboxRoot>
      <output data-testid='listbox-status'>
        {status === 'loading' ? 'Loading…' : `${shown.length} of ${HOSTS.length}`}
      </output>
    </>
  );
};
