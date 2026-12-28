// The lab FilterCascade against DS components/FilterCascade: look parity on the DS stories (closed,
// open, a level open, the search list), analytics on the real targets, and the DS bugs kept fixed.
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as DsStories from '../../../components/FilterCascade/FilterCascade.stories';
import { defined } from '../../testing/dom';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './FilterCascade.stories';
import { OPEN_LOOK } from './FilterCascadeTrigger';
import {
  createFilterCascadeCollection,
  FilterCascade,
  FilterCascadeCheckboxItem,
  FilterCascadeClear,
  FilterCascadeContent,
  FilterCascadeSearch,
  FilterCascadeSection,
  FilterCascadeTrigger,
} from './index';

const ds = (name: string) => {
  const Story = storyComponent(DsStories, name);
  return <Story />;
};
const lab = (name: string) => {
  const story: unknown = Reflect.get(LabStories, name);
  return labStory(story);
};

const PARITY = {
  ignoreSlots: [
    // Kernel and Zag markup with no look of their own: the hidden select, the positioner, the
    // indicator span, the tooltip trigger wrapper.
    'select-hidden-select',
    'select-positioner',
    'cascade-select-positioner',
    'select-item-indicator',
    'cascade-select-item-indicator',
    'select-indicator',
    // The kernel's List (the tree) and the top level's group inside the top panel: DS's panel is
    // its listbox, with the search and sections in it (select-api #9).
    'select-listbox',
    'filter-cascade-level-group',
  ],
  ignoreAttrs: {
    // Zag's root state, which no style reads.
    'filter-cascade': ['data-state', 'data-disabled'],
    // Set, the control is the tooltip trigger and carries its state (DS's keeps the menu's); the
    // pressed look reads `data-open` (OPEN_LOOK).
    'filter-cascade-control': ['data-state'],
    // Zag gives a leaf `aria-expanded="false"` (R26) and `data-selected`, which no style reads.
    'filter-cascade-item': ['aria-expanded', 'data-selected'],
  },
  labOnlyClasses: { 'filter-cascade-control': OPEN_LOOK },
};

const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));
const open = (testId: string) => async () => {
  await act(async () => fireEvent.click(screen.getByTestId(`${testId}--trigger`)));
  await settle();
};
const hoverText = (text: string) => async () => {
  await act(async () =>
    fireEvent.pointerMove(defined(screen.getAllByText(text)[0], text), { pointerType: 'mouse' }),
  );
  await settle();
};
const steps =
  (...list: (() => Promise<void>)[]) =>
  async () => {
    for (const step of list) await step();
  };

describe('Look parity (DS stories)', () => {
  for (const name of [
    'Default',
    'ScopeFilter',
    'Picked',
    'ParentPicked',
    'LoadError',
    'Disabled',
  ]) {
    it(`${name}, closed`, async () => {
      expect(await lookParity(lab(name), ds(name), PARITY)).toBe('');
    });
  }

  it('Default, a level open', async () => {
    const prepare = steps(open('filter-cascade'), hoverText('Europe'));
    expect(await lookParity(lab('Default'), ds('Default'), { ...PARITY, prepare })).toBe('');
  });

  it('Default, open', async () => {
    const prepare = open('filter-cascade');
    expect(await lookParity(lab('Default'), ds('Default'), { ...PARITY, prepare })).toBe('');
  });

  it('Picked, open on its loaded level', async () => {
    const prepare = steps(open('filter-cascade-picked'), wait(10));
    expect(await lookParity(lab('Picked'), ds('Picked'), { ...PARITY, prepare })).toBe('');
  });

  it('LoadError, open', async () => {
    const prepare = open('filter-cascade-error');
    expect(await lookParity(lab('LoadError'), ds('LoadError'), { ...PARITY, prepare })).toBe('');
  });

  it('ScopeFilter, open', async () => {
    const prepare = open('filter-cascade-scope');
    expect(await lookParity(lab('ScopeFilter'), ds('ScopeFilter'), { ...PARITY, prepare })).toBe(
      '',
    );
  });
});

const wait = (ms: number) => () => act(() => new Promise<void>(resolve => setTimeout(resolve, ms)));
const typeQuery = (query: string) => async () => {
  await act(async () =>
    fireEvent.change(
      defined(screen.getAllByRole('textbox', { name: 'Search Scope' })[0], 'the search'),
      { target: { value: query } },
    ),
  );
  await settle();
};

describe('Look parity (DS stories, open)', () => {
  it('ParentPicked, open on its loaded level', async () => {
    const prepare = steps(open('filter-cascade-parent'), wait(500));
    expect(await lookParity(lab('ParentPicked'), ds('ParentPicked'), { ...PARITY, prepare })).toBe(
      '',
    );
  });

  it('ParentPicked, the search list: matches at every depth as treeitems with their trail', async () => {
    const prepare = steps(open('filter-cascade-parent'), wait(500), typeQuery('stag'));
    expect(await lookParity(lab('ParentPicked'), ds('ParentPicked'), { ...PARITY, prepare })).toBe(
      '',
    );
  });

  it('LoadError, a level that failed: its parent row stays above Couldn’t load (R44)', async () => {
    const prepare = steps(open('filter-cascade-error'), hoverText('Sandbox'), wait(10));
    const report = await lookParity(lab('LoadError'), ds('LoadError'), { ...PARITY, prepare });
    // DS hides the parent row and its error row has no slot; the lab keeps the row (R44).
    expect(report.split('\n').filter(line => !line.startsWith(' '))).toEqual([
      'filter-cascade-item[filter-cascade-error--item#9]: missing in ark',
      'filter-cascade-item-icon[#9]: missing in ark',
      'filter-cascade-item-text[#9]: missing in ark',
      'filter-cascade-level-error: missing in ark',
      // The Retry is the kernel's retry trigger, a `type=button` (DS: a submit button, E2).
      'select-retry-trigger: missing in ark',
    ]);
  });

  it('ScopeFilter, no results', async () => {
    const prepare = steps(open('filter-cascade-scope'), typeQuery('nothing like this'));
    expect(await lookParity(lab('ScopeFilter'), ds('ScopeFilter'), { ...PARITY, prepare })).toBe(
      '',
    );
  });
});

describe('Keyboard open and the focus on close (as DS)', () => {
  const highlighted = () =>
    screen.getByTestId('filter-cascade--content').querySelectorAll('[data-highlighted]');
  // The list (the tree) takes the focus a frame after it opens.
  const focused = (testId: string) =>
    waitFor(() => expect(screen.getByTestId(`${testId}--listbox`)).toHaveFocus());

  it.each(['{Enter}', ' '])(
    '%s opens on the top level with nothing highlighted; ↓ then highlights and opens',
    async key => {
      render(lab('Default'));
      act(() => screen.getByTestId('filter-cascade--trigger').focus());
      await userEvent.keyboard(key);
      await focused('filter-cascade');
      expect(highlighted()).toHaveLength(0);
      expect(screen.getAllByTestId('filter-cascade--level')).toHaveLength(1);
      await userEvent.keyboard('{ArrowDown}');
      expect(highlighted()[0]).toHaveTextContent('Europe');
      expect(screen.getAllByTestId('filter-cascade--level')).toHaveLength(2);
    },
  );

  it('a picked path is still highlighted on a keyboard open', async () => {
    render(lab('Picked'));
    act(() => screen.getByTestId('filter-cascade-picked--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await focused('filter-cascade-picked');
    const content = screen.getByTestId('filter-cascade-picked--content');
    expect(content.querySelectorAll('[data-highlighted]').length).toBeGreaterThan(0);
  });

  // The content hands the focus to the trigger before it leaves: never to the page between.
  const focusLeavesFor = (content: HTMLElement) => {
    const to: (Element | null)[] = [];
    content.addEventListener('focusout', event =>
      to.push(event.relatedTarget instanceof Element ? event.relatedTarget : null),
    );
    return to;
  };

  it('Escape and the first pick move the focus from the content straight to the trigger', async () => {
    render(lab('Default'));
    const trigger = () => screen.getByTestId('filter-cascade--trigger');
    await userEvent.click(trigger());
    await focused('filter-cascade');
    let to = focusLeavesFor(screen.getByTestId('filter-cascade--listbox'));
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(to).toEqual([trigger()]);

    await userEvent.click(trigger());
    await focused('filter-cascade');
    to = focusLeavesFor(screen.getByTestId('filter-cascade--listbox'));
    await userEvent.click(screen.getByRole('treeitem', { name: 'Europe' }));
    await userEvent.click(await screen.findByRole('treeitem', { name: 'Amsterdam' }));
    await settle();
    expect(to).toEqual([trigger()]);
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAccessibleName('Region, Europe › Amsterdam');
  });
});

describe('the search list (the lab Select gap, closed)', () => {
  it('lists the matches as leaf treeitems in the top level, each with its trail', async () => {
    render(lab('ParentPicked'));
    await open('filter-cascade-parent')();
    await wait(500)();
    await typeQuery('api')();
    const content = screen.getByTestId('filter-cascade-parent--content');
    expect(within(content).queryAllByRole('option')).toEqual([]);
    const rows = within(content).getAllByRole('treeitem');
    expect(rows.map(row => row.textContent)).toEqual(['apiStaging US']);
    expect(rows[0]).not.toHaveAttribute('aria-expanded');
    expect(screen.getAllByTestId('filter-cascade-parent--level')).toHaveLength(1);
  });

  it('↓ in the search highlights the first option after a keyboard open too (DS)', async () => {
    render(lab('ScopeFilter'));
    screen.getByTestId('filter-cascade-scope--trigger').focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    await userEvent.keyboard('{ArrowDown}');
    const content = screen.getByTestId('filter-cascade-scope--content');
    const first = within(content).getAllByRole('treeitem')[0];
    expect(first).toHaveAttribute('data-highlighted');
  });

  it('Enter on a match picks its full path (R10)', async () => {
    render(lab('ScopeFilter'));
    await open('filter-cascade-scope')();
    await typeQuery('staging')();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(screen.getByTestId('filter-cascade-scope--trigger')).toHaveAccessibleName(
      'Scope, Staging EU',
    );
  });
});

describe('DS bugs kept fixed', () => {
  it('a value repeated across levels picks its own path (R27)', async () => {
    const offices = createFilterCascadeCollection([
      { value: 'eu', label: 'Europe', children: [{ value: 'hq', label: 'EU office' }] },
      { value: 'us', label: 'United States', children: [{ value: 'hq', label: 'US office' }] },
    ]);
    const values: string[][] = [];
    const handleValueChange = (details: { value: string[] }) => values.push(details.value);
    render(
      <FilterCascade
        label='Office'
        collection={offices}
        onValueChange={handleValueChange}
        data-testid='office'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>,
    );
    await userEvent.click(screen.getByTestId('office--trigger'));
    await userEvent.hover(screen.getByText('United States'));
    await userEvent.click(screen.getByText('US office'));
    expect(values).toEqual([['us', 'hq']]);
    expect(screen.getByTestId('office--trigger')).toHaveAccessibleName(
      'Office, United States › US office',
    );
  });

  it('a click onto a fresh branch loads it once, its parent row above the outlines (R44, R45)', async () => {
    const calls: string[][] = [];
    const scopes = createFilterCascadeCollection([{ value: 'eu1', label: 'EU 1' }], {
      getValue: (item: { value: string; label: string }) => item.value,
      getLabel: item => item.label,
      hasChildren: () => true,
    });
    const loadChildren = (_item: unknown, path: string[]) => {
      calls.push(path);
      return new Promise<{ value: string; label: string }[]>(() => undefined);
    };
    render(
      <FilterCascade
        label='Scope'
        collection={scopes}
        loadChildren={loadChildren}
        parentLabel='Deployment level'
        data-testid='scope'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>,
    );
    await userEvent.click(screen.getByTestId('scope--trigger'));
    await userEvent.click(screen.getByText('EU 1'));
    expect(calls).toEqual([['eu1']]);
    expect(screen.getByText('Deployment level')).toBeInTheDocument();
    const loading = screen.getByTestId('scope--level-loading');
    expect(loading.closest('[role=group]')).toHaveAttribute('aria-busy', 'true');
    expect(loading).not.toHaveAttribute('aria-busy');
  });

  it('Backspace on the trigger clears and keeps the focus on it', async () => {
    render(lab('Picked'));
    const trigger = screen.getByTestId('filter-cascade-picked--trigger');
    act(() => trigger.focus());
    await userEvent.keyboard('{Backspace}');
    expect(screen.getByTestId('filter-cascade-picked--trigger')).toHaveAccessibleName('Scope');
    expect(screen.getByTestId('filter-cascade-picked--trigger')).toHaveFocus();
  });

  it('Tab stays in the open popup', async () => {
    render(lab('ScopeFilter'));
    await userEvent.click(screen.getByTestId('filter-cascade-scope--trigger'));
    const content = screen.getByTestId('filter-cascade-scope--content');
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      expect(content.contains(document.activeElement)).toBe(true);
    }
  });
});

describe('analytics', () => {
  it('consumer attributes land on the trigger, ✕, options, search and checkbox row', async () => {
    render(
      <FilterCascade
        label='Region'
        collection={createFilterCascadeCollection(
          Array.from({ length: 8 }, (_, index) => ({
            value: `r${index}`,
            label: `Region ${index}`,
          })),
        )}
        defaultValue={['r1']}
        data-testid='region'
      >
        <FilterCascadeTrigger data-analytics-id='REGION_TRIGGER'>
          <FilterCascadeClear data-analytics-id='REGION_CLEAR' />
        </FilterCascadeTrigger>
        <FilterCascadeContent>
          <FilterCascadeSearch data-analytics-id='REGION_SEARCH' />
          <FilterCascadeSection>
            <FilterCascadeCheckboxItem checked={false} data-analytics-id='REGION_TOGGLE'>
              Toggle
            </FilterCascadeCheckboxItem>
          </FilterCascadeSection>
        </FilterCascadeContent>
      </FilterCascade>,
    );
    expect(screen.getByTestId('region--trigger')).toHaveAttribute(
      'data-analytics-id',
      'REGION_TRIGGER',
    );
    expect(screen.getByTestId('region--clear')).toHaveAttribute(
      'data-analytics-id',
      'REGION_CLEAR',
    );
    await userEvent.click(screen.getByTestId('region--trigger'));
    expect(screen.getByRole('textbox', { name: 'Search Region' })).toHaveAttribute(
      'data-analytics-id',
      'REGION_SEARCH',
    );
    expect(screen.getByTestId('region--checkbox-item')).toHaveAttribute(
      'data-analytics-id',
      'REGION_TOGGLE',
    );
  });
});
