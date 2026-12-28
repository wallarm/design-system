import { definePrimitive, tabs } from '@wallarm-org/behaviors';
import { createParts, usePart, usePrimitive } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { X } from '../../../../icons';
import {
  cn,
  focusRingClasses,
  inputGroupAddonRecipe,
  inputGroupRecipe,
  inputRecipe,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

// The shipped `TabsRoot`, `TabsTrigger`… are `createParts(tabs, …)` too. This set renames the
// parts and gives the trigger a `data-slot` of its own with a `{ as, slot }` spec.
const {
  Root: Sections,
  List: SectionList,
  Trigger: SectionTab,
  Indicator: SectionLine,
  Content: SectionPanel,
} = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: { as: 'button', slot: 'section-tab' },
  indicator: 'span',
  content: 'div',
});

// A search field whose clear button is present only while there is text, as DS SearchInput's.
const searchField = definePrimitive({
  name: 'searchField',
  state: (_options: Record<never, never>) => ({ value: '' }),
  api: ctx => ({ clear: () => ctx.store.set({ value: '' }) }),
  slots: {
    root: {},
    input: {
      on: {
        input: (event, ctx) => {
          if (event.target instanceof HTMLInputElement) {
            ctx.store.set({ value: event.target.value });
          }
        },
      },
      // A cleared value empties the field.
      track: state => state.value,
      update: (el, ctx) => {
        if (ctx.store.get().value === '' && el instanceof HTMLInputElement) el.value = '';
      },
    },
    clear: {
      role: 'button',
      focus: 'native',
      present: state => state.value !== '',
      press: ctx => ctx.api.clear(),
    },
  },
});
const {
  Root: Search,
  Input: SearchText,
  Clear: SearchClear,
} = createParts(searchField, {
  root: 'div',
  input: { as: 'input', slot: 'input' },
  clear: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Core/Render a primitive',
  component: Sections,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Sections>;

export default meta;

const list = tabsListRecipe({ size: 'medium' });
const tab = tabsTriggerRecipe({ size: 'medium' });
const line = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const panel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');
const root = 'w-600';

/** Focus Overview, then press Right Arrow: Settings is selected and its panel shows, as with `TabsTrigger`. Each tab is a `button` with `data-slot="section-tab"` and `data-testid="sections--trigger"`. */
export const RenamedParts: StoryFn<typeof meta> = () => (
  <Sections data-testid='sections' defaultValue='overview' className={root}>
    <SectionList aria-label='Sections' className={list}>
      <SectionTab value='overview' className={tab}>
        Overview
      </SectionTab>
      <SectionTab value='settings' className={tab}>
        Settings
      </SectionTab>
      <SectionTab value='logs' className={tab}>
        Logs
      </SectionTab>
      <SectionLine className={line} />
    </SectionList>
    <SectionPanel value='overview' className={panel}>
      Overview panel
    </SectionPanel>
    <SectionPanel value='settings' className={panel}>
      Settings panel
    </SectionPanel>
    <SectionPanel value='logs' className={panel}>
      Logs panel
    </SectionPanel>
  </Sections>
);

/** The root here is `usePrimitive` plus `usePart`, not `Sections`. Click Logs or press the arrows: the generated parts inside find this instance and work as before. */
export const HandWrittenRoot: StoryFn<typeof meta> = () => {
  const handle = usePrimitive(tabs, { defaultValue: 'logs' });
  const children = (
    <>
      <SectionList aria-label='Sections' className={list}>
        <SectionTab value='overview' className={tab}>
          Overview
        </SectionTab>
        <SectionTab value='logs' className={tab}>
          Logs
        </SectionTab>
        <SectionLine className={line} />
      </SectionList>
      <SectionPanel value='overview' className={panel}>
        Overview panel
      </SectionPanel>
      <SectionPanel value='logs' className={panel}>
        Logs panel
      </SectionPanel>
    </>
  );
  const rendered = usePart(
    handle,
    'root',
    {},
    { children, className: root, 'data-testid': 'sections' },
  );
  return <>{rendered}</>;
};

const searchRoot = cn(inputGroupRecipe({ size: 'default' }), 'w-320');
const searchText = inputRecipe({ size: 'default' });
const searchAddon = inputGroupAddonRecipe({ align: 'inline-end' });
// DS SearchInput's clear: `invisible` keeps its box while the field is empty.
const searchClear = 'flex cursor-pointer text-icon-secondary data-hidden:invisible';

/** Type in the field: the clear button shows, and pressing it empties the field. While the field is empty the button stays in the page with `inert`, `aria-hidden` and `data-hidden`, so the field's width never changes. */
export const KeptMounted: StoryFn<typeof meta> = () => (
  <Search data-testid='search' className={searchRoot}>
    <SearchText aria-label='Search' placeholder='Search' className={searchText} />
    <span className={searchAddon}>
      <SearchClear keepMounted='inert' aria-label='Clear' tabIndex={-1} className={searchClear}>
        <X size='md' />
      </SearchClear>
    </span>
  </Search>
);
