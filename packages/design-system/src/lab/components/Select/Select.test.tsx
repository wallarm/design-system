// Ported from components/Select/Select.test.tsx (all 31 scenarios) and its __tests__ (SelectEmptyState,
// SelectSeparator, SelectWithSearch, useSelectSearch: 12), with the lab API (`value: string | null`
// or `string[]`, `onValueChange(value, details)`) and the lab collection. The rest pins the lab API,
// look parity with the DS Basic, Multiple and WithSelectInput stories, the DS defaults, the plain
// field props, the oracle bugs the lab fixes and checkPattern.

import type { ComponentProps, Ref } from 'react';
import { createRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type {
  ChangeDetails,
  ListHighlightDetails,
  PathNode,
  PositionOptions,
} from '@wallarm-org/behaviors';
import { useVirtualizer } from '@wallarm-org/behaviors/react';
import { checkPattern, patternProblems } from '@wallarm-org/behaviors/testing';

import {
  createFilterCascadeCollection,
  FilterCascade,
  FilterCascadeContent,
  FilterCascadeGroupLabel,
  FilterCascadeItems,
  type FilterCascadeLevelData,
  FilterCascadeLevels,
  FilterCascadeParentItem,
  FilterCascadeSearch,
  FilterCascadeTrigger,
} from '../../../components/FilterCascade';
import * as Ark from '../../../components/Select';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../../utils/testId';
import { byTestId, defined, ofType, query, queryAll } from '../../testing/dom';
import { stubFindInPage, textNodes } from '../../testing/findInPage';
import { renderStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { parentLayer } from '../../testing/parentLayer';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import { scrollTo, stubScrollers } from '../../testing/stubScrollers';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldError, FieldLabel } from '../Field';
import { Input } from '../Input';
import * as Lab from './index';
import {
  createListCollection,
  Select,
  SelectApply,
  SelectButton,
  SelectCancel,
  SelectCheckboxItem,
  type SelectCheckboxItemCheckedChangeDetails,
  type SelectCheckboxItemCheckedChangeReason,
  type SelectCheckboxItemProps,
  SelectClearTrigger,
  SelectContent,
  SelectContentLevel,
  type SelectDataItem,
  SelectEmptyState,
  SelectFilterButton,
  SelectFilterClear,
  SelectFooter,
  SelectGroup,
  SelectGroupLabel,
  SelectHeader,
  type SelectHighlightChangeDetails,
  type SelectHighlightChangeReason,
  type SelectHighlightDetails,
  SelectInput,
  type SelectLevelData,
  SelectLevelEmpty,
  SelectLevelGroupLabel,
  SelectLevelItem,
  SelectLevelItems,
  SelectLevelParentItem,
  SelectLevels,
  type SelectLevelsProps,
  type SelectLoadChildrenDetails,
  type SelectOpenChangeDetails,
  type SelectOpenChangeReason,
  SelectOption,
  SelectOptionHint,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
  type SelectProps,
  SelectSearchInput,
  type SelectSearchInputProps,
  type SelectSearchInputValueChangeDetails,
  type SelectSearchInputValueChangeReason,
  SelectSection,
  SelectSeparator,
  type SelectValueChangeDetails,
  type SelectValueChangeReason,
  useSelectSearch,
} from './index';
import * as LabStories from './Select.stories';

// The list: a listbox, or a tree once levels render.
const queryList = () => screen.queryByRole('listbox') ?? screen.queryByRole('tree');
const getList = () => queryList() ?? screen.getByRole('listbox');
const findList = () => waitFor(getList);
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

const items: [SelectDataItem, SelectDataItem, SelectDataItem] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
];

const renderSelect = (extra?: { multiple?: boolean }) => {
  const collection = createListCollection({ items });
  return render(
    <Select collection={collection} multiple={extra?.multiple ?? false} data-testid='select'>
      <SelectButton data-testid='trigger' data-analytics-id='FRAMEWORK_TRIGGER' />
      <SelectPositioner>
        <SelectContent>
          <SelectSearchInput
            value=''
            onValueChange={() => undefined}
            data-testid='search'
            data-analytics-id='FRAMEWORK_SEARCH'
          />
          {items.map(item => (
            <SelectOption
              key={item.value}
              item={item}
              data-testid={`option-${item.value}`}
              data-analytics-id={`FRAMEWORK_${item.value.toUpperCase()}`}
            >
              <SelectOptionText>{item.label}</SelectOptionText>
            </SelectOption>
          ))}
          <SelectClearTrigger data-testid='clear' data-analytics-id='FRAMEWORK_CLEAR'>
            Clear
          </SelectClearTrigger>
        </SelectContent>
      </SelectPositioner>
    </Select>,
  );
};

describe('Attribute pass-through (compound seams)', () => {
  it('forwards data-analytics-id to the SelectButton <button>', () => {
    renderSelect();
    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'FRAMEWORK_TRIGGER');
  });

  it('forwards data-analytics-props verbatim on the SelectButton', () => {
    const payload = '{"feature":"framework-picker"}';
    const collection = createListCollection({ items });
    render(
      <Select collection={collection}>
        <SelectButton
          data-testid='trigger'
          data-analytics-id='FRAMEWORK_TRIGGER'
          data-analytics-props={payload}
        />
      </Select>,
    );
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-props', payload);
  });

  it('forwards data-analytics-id to each SelectOption', async () => {
    renderSelect();
    await userEvent.click(screen.getByTestId('trigger'));

    const reactOption = await screen.findByTestId('option-react');
    expect(reactOption).toHaveAttribute('data-analytics-id', 'FRAMEWORK_REACT');

    const vueOption = screen.getByTestId('option-vue');
    expect(vueOption).toHaveAttribute('data-analytics-id', 'FRAMEWORK_VUE');
  });

  it('forwards data-analytics-id to the SelectClearTrigger <button>', async () => {
    renderSelect();
    await userEvent.click(screen.getByTestId('trigger'));

    const clear = await screen.findByTestId('clear');
    expect(clear.tagName).toBe('BUTTON');
    expect(clear).toHaveAttribute('data-analytics-id', 'FRAMEWORK_CLEAR');
  });

  it('forwards data-*, aria-*, handlers and ref on SelectContent to the list root, as the DS', async () => {
    const collection = createListCollection({ items });
    const ref = createRef<HTMLDivElement>();
    const onPointerMove = rs.fn();
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent
            ref={ref}
            data-analytics-id='FRAMEWORK_LIST'
            aria-label='Frameworks'
            onPointerMove={onPointerMove}
          >
            <SelectOption item={items[0]}>
              <SelectOptionText>React</SelectOptionText>
            </SelectOption>
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    const list = await screen.findByTestId('select--content');
    expect(list).toHaveAttribute('data-analytics-id', 'FRAMEWORK_LIST');
    expect(list).toHaveAttribute('aria-label', 'Frameworks');
    expect(ref.current).toBe(list);
    fireEvent.pointerMove(list);
    expect(onPointerMove).toHaveBeenCalledTimes(1);
  });

  it('forwards data-analytics-id to the SelectSearchInput input', async () => {
    renderSelect();
    await userEvent.click(screen.getByTestId('trigger'));

    const searchContainer = await screen.findByTestId('search');
    const input = searchContainer.querySelector('input');
    expect(input).toHaveAttribute('data-analytics-id', 'FRAMEWORK_SEARCH');
  });
});

describe('Click resolution', () => {
  it('resolves clicks on a SelectOption to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    renderSelect();
    await userEvent.click(screen.getByTestId('trigger'));
    const reactOption = await screen.findByTestId('option-react');
    await userEvent.click(reactOption);
    expect(captured).toHaveBeenCalledWith('FRAMEWORK_REACT');
  });

  it('resolves clicks on the SelectButton to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    renderSelect();
    await userEvent.click(screen.getByTestId('trigger'));
    expect(captured).toHaveBeenCalledWith('FRAMEWORK_TRIGGER');
  });
});

describe('State persistence', () => {
  it('keeps analytics-id on the trigger after open → close cycle', async () => {
    renderSelect();
    const trigger = screen.getByTestId('trigger');

    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');

    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-id', 'FRAMEWORK_TRIGGER');
  });

  it('keeps analytics-id on a SelectOption after value change', async () => {
    renderSelect({ multiple: true });
    await userEvent.click(screen.getByTestId('trigger'));

    const reactOption = await screen.findByTestId('option-react');
    await userEvent.click(reactOption);

    // closeOnSelect defaults to `!multiple`, so a multi-select list stays open after a pick.
    const reactOptionAfter = await screen.findByTestId('option-react');
    expect(reactOptionAfter).toHaveAttribute('data-analytics-id', 'FRAMEWORK_REACT');
  });
});

describe('Size variants', () => {
  const collection = createListCollection({ items });

  it('SelectButton defaults to the default (36px) height with no size prop', () => {
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-36');
  });

  it('SelectButton renders the medium (32px) height', () => {
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' size='medium' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-32');
  });

  it('SelectButton renders the small (24px) height', () => {
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' size='small' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-24');
  });

  it('SelectButton renders the inline-edit (28px) height', () => {
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' size='inline-edit' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-28');
  });

  it('SelectInput defaults to the default (36px) height with no size prop', () => {
    render(
      <Select collection={collection} multiple data-testid='select'>
        <SelectInput data-testid='trigger' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-36');
  });

  it('SelectInput renders the medium (32px) height', () => {
    render(
      <Select collection={collection} multiple data-testid='select'>
        <SelectInput data-testid='trigger' size='medium' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-32');
  });

  it('SelectInput renders the small (24px) height', () => {
    render(
      <Select collection={collection} multiple data-testid='select'>
        <SelectInput data-testid='trigger' size='small' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-24');
  });

  it('SelectInput scales its item Tags to medium at small size (large would leave no vertical margin in a 24px row)', () => {
    render(
      <Select collection={collection} multiple defaultValue={['react']} data-testid='select'>
        <SelectInput data-testid='trigger' size='small' />
      </Select>,
    );
    expect(screen.getAllByTestId('select--tag')[0]?.className).toContain('h-20');
  });

  it('SelectInput keeps its item Tags at large for medium/default sizes', () => {
    render(
      <Select collection={collection} multiple defaultValue={['react']} data-testid='select'>
        <SelectInput data-testid='trigger' size='medium' />
      </Select>,
    );
    expect(screen.getAllByTestId('select--tag')[0]?.className).toContain('h-24');
  });

  it('SelectInput tag close keeps the `{select}--close` test id', () => {
    render(
      <Select collection={collection} multiple defaultValue={['react']} data-testid='select'>
        <SelectInput data-testid='trigger' />
      </Select>,
    );
    expect(screen.getAllByTestId('select--close').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('select--tag--close')).toBeNull();
  });

  it('a tag close press reports remove-press, not imperative (R203)', async () => {
    const onValueChange = rs.fn();
    render(
      <Select
        collection={collection}
        multiple
        defaultValue={['react', 'vue']}
        onValueChange={onValueChange}
        data-testid='select'
      >
        <SelectInput data-testid='trigger' />
      </Select>,
    );
    await userEvent.click(defined(screen.getAllByTestId('select--close')[0]));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['vue'],
      expect.objectContaining({ reason: 'remove-press', event: expect.any(MouseEvent) }),
    );
  });

  it('SelectInput renders the inline-edit (28px) height', () => {
    render(
      <Select collection={collection} multiple data-testid='select'>
        <SelectInput data-testid='trigger' size='inline-edit' />
      </Select>,
    );
    expect(screen.getByTestId('trigger').className).toContain('h-28');
  });

  it('SelectInput keeps its item Tags at large for inline-edit size', () => {
    render(
      <Select collection={collection} multiple defaultValue={['react']} data-testid='select'>
        <SelectInput data-testid='trigger' size='inline-edit' />
      </Select>,
    );
    expect(screen.getAllByTestId('select--tag')[0]?.className).toContain('h-24');
  });
});

// The DS tests wait for the listbox to take focus, then focus the search: in jsdom Ark focuses the
// list first. The lab focuses the search on open, as Ark does in the browser (measured), so these
// wait for the search instead; the keys after that are the DS tests'.
const openSearch = async () => {
  await userEvent.click(screen.getByTestId('trigger'));
  const input = within(await screen.findByTestId('search')).getByRole('textbox');
  await waitFor(() => expect(input).toHaveFocus());
  return input;
};

describe('SelectSearchInput keyboard', () => {
  const SearchableSelect = ({
    onKeyDown,
    onValueChange,
  }: {
    onKeyDown?: () => void;
    onValueChange?: (value: string | object | null, details: SelectValueChangeDetails) => void;
  }) => {
    const [query, setQuery] = useState('');
    const collection = createListCollection({ items });
    return (
      <Select collection={collection} onValueChange={onValueChange} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput
              value={query}
              onValueChange={setQuery}
              onKeyDown={onKeyDown}
              data-testid='search'
            />
          </SelectHeader>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>
    );
  };

  it('types a space instead of picking the highlighted option, and composes onKeyDown', async () => {
    const onKeyDown = rs.fn();
    render(<SearchableSelect onKeyDown={onKeyDown} />);
    const input = await openSearch();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.type(input, 'a b');

    expect(input).toHaveValue('a b');
    expect(screen.getByTestId('option-react')).toHaveAttribute('aria-selected', 'false');
    expect(onKeyDown).toHaveBeenCalled();
  });

  it('regression: a space typed while an option is highlighted is inserted and picks nothing', async () => {
    const onValueChange = rs.fn();
    render(<SearchableSelect onValueChange={onValueChange} />);
    const input = await openSearch();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByTestId('option-react')).toHaveAttribute('data-highlighted', ''),
    );

    await userEvent.keyboard(' ');
    expect(input).toHaveValue(' ');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('option-react')).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'true');
  });

  it('Home and End stay in the input and do not move the highlight', async () => {
    render(<SearchableSelect />);
    await openSearch();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByTestId('option-react')).toHaveAttribute('data-highlighted', ''),
    );

    await userEvent.keyboard('{End}');
    expect(screen.getByTestId('option-angular')).not.toHaveAttribute('data-highlighted');
    await userEvent.keyboard('{Home}');
    expect(screen.getByTestId('option-react')).toHaveAttribute('data-highlighted', '');
  });

  it('still lets arrows and Enter reach the list from the input', async () => {
    const onValueChange = rs.fn();
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} onValueChange={onValueChange} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput value='' onValueChange={rs.fn()} data-testid='search' />
          </SelectHeader>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await openSearch();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByTestId('option-vue')).toHaveAttribute('data-highlighted', ''),
    );
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith(
      'vue',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });
});

describe('SelectPositioner contentProps and size override', () => {
  const renderPositioner = (props: ComponentProps<typeof SelectPositioner>) => {
    const collection = createListCollection({ items });
    return render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner {...props}>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
  };

  it('forwards ref, style and data-* to the popup content element', async () => {
    const ref = createRef<HTMLDivElement>();
    renderPositioner({
      contentProps: {
        ref,
        style: { width: 200 },
        'data-testid': 'panel',
        'data-analytics-id': 'PANEL',
      },
    });
    await userEvent.click(screen.getByTestId('trigger'));
    const panel = await screen.findByTestId('panel');
    // The popup around the listbox, the kernel's List inside it (select-api #9).
    expect(panel).toHaveAttribute('role', 'presentation');
    expect(panel.contains(screen.getByRole('listbox'))).toBe(true);
    expect(panel).toHaveAttribute('data-analytics-id', 'PANEL');
    expect(panel.style.width).toBe('200px');
    expect(ref.current).toBe(panel);
  });

  it('lets className replace the default min/max width via tailwind-merge', async () => {
    renderPositioner({
      className: 'min-w-128 max-w-360',
      contentProps: { 'data-testid': 'panel' },
    });
    await userEvent.click(screen.getByTestId('trigger'));
    const panel = await screen.findByTestId('panel');
    expect(panel.className).toContain('min-w-128');
    expect(panel.className).toContain('max-w-360');
    expect(panel.className).not.toContain('min-w-240');
    expect(panel.className).not.toContain('max-w-320');
  });

  it('keeps the default sizes without a className', async () => {
    renderPositioner({ contentProps: { 'data-testid': 'panel' } });
    await userEvent.click(screen.getByTestId('trigger'));
    const panel = await screen.findByTestId('panel');
    expect(panel.className).toContain('min-w-[max(240px,var(--reference-width))]');
    expect(panel.className).toContain('max-w-320');
  });
});

describe('SelectFooter variants', () => {
  it('default variant keeps the original classes', () => {
    render(<SelectFooter data-testid='footer'>x</SelectFooter>);
    const footer = screen.getByTestId('footer');
    for (const cls of ['bg-component-outline-button-bg', 'py-8', 'px-16', 'border-t']) {
      expect(footer.className).toContain(cls);
    }
    expect(footer.className).not.toContain('justify-end');
  });

  it('actions variant right-aligns inside the 8px inset', () => {
    render(
      <SelectFooter variant='actions' data-testid='footer'>
        x
      </SelectFooter>,
    );
    const footer = screen.getByTestId('footer');
    for (const cls of ['justify-end', 'p-8', 'border-t', 'border-border-primary-light']) {
      expect(footer.className).toContain(cls);
    }
    expect(footer.className).not.toContain('px-16');
  });
});

describe('Consumer data-testid on Select parts', () => {
  it('accepts a consumer data-testid on content, group, group label and footer', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent data-testid='my-list'>
            <SelectGroup data-testid='my-group' data-slot='custom-group'>
              <SelectGroupLabel data-testid='my-label'>Frameworks</SelectGroupLabel>
              <SelectOption item={items[0]}>
                <SelectOptionText>React</SelectOptionText>
              </SelectOption>
            </SelectGroup>
          </SelectContent>
          <SelectFooter data-testid='my-footer'>footer</SelectFooter>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    expect(await screen.findByTestId('my-list')).toBeInTheDocument();
    // Inverted (intended deviation, lab rule): the kernel owns `data-slot`, so a consumer's does
    // not replace it (lab README → Popover). Ark's group has none, so the DS passes it through.
    expect(screen.getByTestId('my-group')).toHaveAttribute('data-slot', 'select-item-group');
    expect(screen.getByTestId('my-label')).toHaveTextContent('Frameworks');
    expect(screen.getByTestId('my-footer')).toHaveTextContent('footer');
  });

  it('falls back to the cascaded ids without a consumer data-testid', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton />
        <SelectPositioner>
          <SelectContent>
            <SelectGroup>
              <SelectGroupLabel>Frameworks</SelectGroupLabel>
            </SelectGroup>
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    expect(await screen.findByTestId('select--content')).toBeInTheDocument();
  });
});

describe('SelectOptionHint', () => {
  it('renders right-side text and keeps the option row on one line', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            <SelectOption item={items[0]} data-testid='option'>
              <SelectOptionText>React</SelectOptionText>
              <SelectOptionHint data-testid='hint'>12</SelectOptionHint>
            </SelectOption>
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    expect(await screen.findByTestId('hint')).toHaveTextContent('12');
    expect(screen.getByTestId('hint')).toHaveAttribute('data-slot', 'select-option-hint');
    expect(screen.getByTestId('option').className).toContain(
      'has-[>[data-slot=select-option-hint]]:flex-nowrap',
    );
  });
});

describe('Select item leading element', () => {
  const agentItems = [
    { value: 'radar', label: 'Radar', leading: <span data-testid='lead-radar' /> },
    { value: 'sift', label: 'Sift', icon: () => <svg data-testid='icon-sift' /> },
  ];

  it('shows the picked item leading element in the trigger', () => {
    const collection = createListCollection({ items: agentItems });
    render(
      <Select collection={collection} defaultValue='radar'>
        <SelectButton data-testid='trigger' />
      </Select>,
    );
    expect(within(screen.getByTestId('trigger')).getByTestId('lead-radar')).toBeTruthy();
  });

  it('still shows the icon component when there is no leading element', () => {
    const collection = createListCollection({ items: agentItems });
    render(
      <Select collection={collection} defaultValue='sift'>
        <SelectButton data-testid='trigger' />
      </Select>,
    );
    expect(within(screen.getByTestId('trigger')).getByTestId('icon-sift')).toBeTruthy();
  });

  it('shows the leading element in a SelectInput chip', () => {
    const collection = createListCollection({ items: agentItems });
    render(
      <Select collection={collection} multiple defaultValue={['radar']} data-testid='select'>
        <SelectInput />
      </Select>,
    );
    expect(
      within(defined(screen.getAllByTestId('select--tag')[0])).getByTestId('lead-radar'),
    ).toBeTruthy();
  });
});

// __tests__/SelectEmptyState.test.tsx
describe('SelectEmptyState', () => {
  it('renders the default "No results" description', () => {
    render(<SelectEmptyState />);
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('renders a custom description override', () => {
    render(<SelectEmptyState description='No results for "rust"' />);
    expect(screen.getByText('No results for "rust"')).toBeInTheDocument();
    expect(screen.queryByText('No results')).not.toBeInTheDocument();
  });
});

// __tests__/SelectSeparator.test.tsx
describe('SelectSeparator', () => {
  it('renders a horizontal separator without a Menu context', () => {
    render(<SelectSeparator />);
    const separator = screen.getByRole('separator');
    expect(separator.tagName).toBe('HR');
    expect(separator).toHaveAttribute('data-slot', 'select-separator');
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('omits data-testid when no TestIdProvider is present', () => {
    render(<SelectSeparator />);
    expect(screen.getByRole('separator')).not.toHaveAttribute('data-testid');
  });

  it('derives a cascaded data-testid from the provider', () => {
    render(
      <TestIdProvider value='my-select'>
        <SelectSeparator />
      </TestIdProvider>,
    );
    expect(screen.getByRole('separator')).toHaveAttribute('data-testid', 'my-select--separator');
  });

  it('merges className and forwards extra props', () => {
    render(<SelectSeparator className='mt-0' id='sep-1' />);
    const separator = screen.getByRole('separator');
    expect(separator).toHaveClass('mt-0', 'h-px');
    expect(separator).toHaveAttribute('id', 'sep-1');
  });

  it('in a Select it is the kernel separator: role=none, hidden from the listbox (select-api)', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} defaultOpen data-testid='select'>
        <SelectButton />
        <SelectPositioner>
          <SelectContent>
            <SelectOption item={items[0]}>
              <SelectOptionText>React</SelectOptionText>
            </SelectOption>
            <SelectSeparator />
            <SelectOption item={items[1]}>
              <SelectOptionText>Vue</SelectOptionText>
            </SelectOption>
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    const separator = await screen.findByTestId('select--content--separator');
    expect(separator.tagName).toBe('HR');
    expect(separator).toHaveAttribute('role', 'none');
    expect(separator).toHaveAttribute('aria-hidden', 'true');
    expect(separator).toHaveAttribute('data-slot', 'select-separator');
    expect(screen.queryByRole('separator')).toBeNull();
  });
});

// __tests__/SelectWithSearch.test.tsx runs the DS WithSearch story; the lab has no stories yet, so
// this is that story's markup (itemToString, useSelectSearch, header search, empty state, groups).
const searchSkills = [
  { label: 'React', value: 'react', category: 'Frontend' },
  { label: 'Vue', value: 'vue', category: 'Frontend' },
  { label: 'Node.js', value: 'nodejs', category: 'Backend' },
  { label: 'Java', value: 'java', category: 'Backend' },
  { label: 'JavaScript', value: 'javascript', category: 'Language' },
  { label: 'SQL', value: 'sql', category: 'Database' },
];
function WithSearch() {
  const collection = createListCollection({
    items: searchSkills,
    itemToString: item => item.label,
    groupBy: item => item.category ?? '',
  });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  return (
    <Select collection={filteredCollection} data-testid='select-with-search'>
      <SelectButton />
      <SelectPositioner>
        <SelectHeader>
          <SelectSearchInput value={searchValue} onValueChange={onSearchChange} />
        </SelectHeader>
        <SelectContent>
          {filteredCollection.size === 0 ? (
            <SelectEmptyState description={`No results for "${searchValue}"`} />
          ) : (
            filteredCollection.group().map(([category, group]) => (
              <SelectGroup key={category}>
                <SelectGroupLabel>{category}</SelectGroupLabel>
                {group.map(skill => (
                  <SelectOption key={skill.value} item={skill}>
                    <SelectOptionText>{skill.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectGroup>
            ))
          )}
        </SelectContent>
      </SelectPositioner>
    </Select>
  );
}

// WithSearch with a given value: `defaultValue`, or a controlled one the test sets.
function SearchWith(props: { defaultValue?: string; value?: string | null }) {
  const collection = createListCollection({
    items: searchSkills,
    itemToString: item => item.label,
  });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  return (
    <Select collection={filteredCollection} data-testid='sw' {...props}>
      <SelectButton />
      <SelectPositioner>
        <SelectHeader>
          <SelectSearchInput value={searchValue} onValueChange={onSearchChange} />
        </SelectHeader>
        <SelectContent>
          {filteredCollection.items.map(skill => (
            <SelectOption key={skill.value} item={skill}>
              <SelectOptionText>{skill.label}</SelectOptionText>
            </SelectOption>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Select>
  );
}

describe('Selected labels the search hides (Zag selectedItemMap)', () => {
  const hideBySearch = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByTestId('sw--button'));
    await user.type(
      within(await screen.findByTestId('sw--search-input')).getByRole('textbox'),
      'java',
    );
    await waitFor(() => expect(screen.getAllByTestId('sw--content--option')).toHaveLength(2));
  };

  it('defaultValue plus a search that hides it: the trigger keeps the label', async () => {
    const user = userEvent.setup();
    render(<SearchWith defaultValue='react' />);
    await hideBySearch(user);
    expect(screen.getByTestId('sw--button')).toHaveTextContent('React');
  });

  it('a controlled value set while its option is visible, then hidden by the search, keeps its label', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SearchWith value={null} />);
    rerender(<SearchWith value='vue' />);
    expect(screen.getByTestId('sw--button')).toHaveTextContent('Vue');
    await hideBySearch(user);
    expect(screen.getByTestId('sw--button')).toHaveTextContent('Vue');
  });
});

describe('Select WithSearch story (documented useSelectSearch pattern)', () => {
  const TEST_ID = 'select-with-search';
  const trigger = () => screen.getByTestId(`${TEST_ID}--button`);
  const options = () => screen.queryAllByTestId(`${TEST_ID}--content--option`);
  const search = async () =>
    within(await screen.findByTestId(`${TEST_ID}--search-input`)).getByRole('textbox');
  const highlighted = () => options().find(option => option.hasAttribute('data-highlighted'));

  it('keyboard highlight stays on options the search left visible', async () => {
    const user = userEvent.setup();
    render(<WithSearch />);

    await user.click(trigger());
    await user.type(await search(), 'java');
    await waitFor(() => expect(options()).toHaveLength(2));

    await user.keyboard('{ArrowDown}');

    await waitFor(() => expect(highlighted()).toHaveTextContent('Java'));
  });

  it('keeps a selected value in the trigger while the search hides it', async () => {
    const user = userEvent.setup();
    render(<WithSearch />);

    await user.click(trigger());
    await user.click(
      await screen.findByText('React', {
        selector: `[data-testid='${TEST_ID}--content--option-text']`,
      }),
    );
    await user.click(trigger());
    await user.type(await search(), 'java');

    await waitFor(() => expect(options()).toHaveLength(2));
    expect(trigger()).toHaveTextContent('React');
  });
});

// __tests__/useSelectSearch.test.ts
describe('useSelectSearch', () => {
  interface Item {
    value: string;
    label: string;
    description?: string;
  }
  const searchItems: Item[] = [
    { value: 'js', label: 'JavaScript', description: 'Scripting language' },
    { value: 'ts', label: 'TypeScript', description: 'Typed superset' },
    { value: 'py', label: 'Python', description: 'General purpose' },
  ];
  const buildCollection = () =>
    createListCollection({ items: searchItems, itemToString: item => item.label });

  it('returns the original collection when searchValue is empty', () => {
    const collection = buildCollection();
    const { result } = renderHook(() => useSelectSearch(collection));

    expect(result.current.searchValue).toBe('');
    expect(result.current.filteredCollection).toBe(collection);
  });

  it('filters by case-insensitive substring match on the stringified label', () => {
    const collection = buildCollection();
    const { result } = renderHook(() => useSelectSearch(collection));

    act(() => {
      result.current.onSearchChange('script');
    });

    expect(result.current.searchValue).toBe('script');
    expect(result.current.filteredCollection.items.map(item => item.value)).toEqual(['js', 'ts']);
  });

  it('returns an empty collection when nothing matches', () => {
    const collection = buildCollection();
    const { result } = renderHook(() => useSelectSearch(collection));

    act(() => {
      result.current.onSearchChange('rust');
    });

    expect(result.current.filteredCollection.size).toBe(0);
  });

  it('supports a custom filterFn matching against the raw item', () => {
    const collection = buildCollection();
    const { result } = renderHook(() =>
      useSelectSearch(collection, {
        filterFn: (_itemString, item, query) =>
          item.description?.toLowerCase().includes(query.toLowerCase()) ?? false,
      }),
    );

    act(() => {
      result.current.onSearchChange('typed');
    });

    expect(result.current.filteredCollection.items.map(item => item.value)).toEqual(['ts']);
  });

  it('filters flat when every item has an empty children list', () => {
    const collection = createListCollection({
      items: searchItems.map(item => ({ ...item, children: [] })),
      groupBy: () => 'all',
    });
    const { result } = renderHook(() => useSelectSearch(collection));

    act(() => {
      result.current.onSearchChange('script');
    });

    // Flat filtering keeps `groupBy`, as a top-level search.
    expect(result.current.filteredCollection.search?.in).toBe('top');
    expect(result.current.filteredCollection.group()).toEqual([
      ['all', [expect.objectContaining({ value: 'js' }), expect.objectContaining({ value: 'ts' })]],
    ]);
  });

  it('filter: false keeps the items (the server filtered them) and searches the top list', () => {
    const collection = buildCollection();
    const { result } = renderHook(() => useSelectSearch(collection, { filter: false }));

    act(() => {
      result.current.onSearchChange('rust');
    });

    expect(result.current.searchValue).toBe('rust');
    expect(result.current.filteredCollection.items).toBe(collection.items);
    expect(result.current.filteredCollection.search).toEqual(
      expect.objectContaining({ query: 'rust', in: 'top', searchable: true }),
    );
  });

  it('filter: false forces the top list for nested items and ignores searchThreshold (R106)', () => {
    const collection = createListCollection<SelectDataItem>({
      items: searchItems.map(item => ({
        ...item,
        children: [{ value: `${item.value}-1`, label: `${item.label} 1` }],
      })),
    });
    const { result } = renderHook(() =>
      useSelectSearch(collection, { filter: false, searchIn: 'all', searchThreshold: 100 }),
    );

    act(() => {
      result.current.onSearchChange('script');
    });

    expect(result.current.filteredCollection.items).toBe(collection.items);
    expect(result.current.filteredCollection.search?.in).toBe('top');
    expect(result.current.filteredCollection.search?.searchable).toBe(true);
  });
});

describe('Props', () => {
  it('pins the public props, with no third-party type', () => {
    type Single = SelectProps<SelectDataItem, false, 'leaf'>;
    type Multiple = SelectProps<SelectDataItem, true, 'leaf'>;
    type Pins = [
      // R77: a content level's custom value is any non-string.
      Equals<Single['value'], string | object | null | undefined>,
      Equals<Single['defaultValue'], string | object | null | undefined>,
      Equals<
        Single['onValueChange'],
        ((value: string | object | null, details: SelectValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: SelectValueChangeDetails) => void) | undefined
      >,
      Equals<SelectValueChangeDetails, ChangeDetails<SelectValueChangeReason>>,
      // Every word a setValue sender passes (selectPrimitive + SelectInputTags), R203.
      Equals<
        SelectValueChangeReason,
        | 'item-press'
        | 'list-navigation'
        | 'action'
        | 'clear-press'
        | 'remove-press'
        | 'content-commit'
        | 'reset'
        | 'imperative'
      >,
      Equals<SelectProps['open'], boolean | undefined>,
      Equals<SelectProps['defaultOpen'], boolean | undefined>,
      Equals<
        SelectProps['onOpenChange'],
        ((open: boolean, details: SelectOpenChangeDetails) => void) | undefined
      >,
      Equals<SelectOpenChangeDetails, ChangeDetails<SelectOpenChangeReason>>,
      // Every word a setOpen / openOn / layer-dismiss sender passes; no Tab (Tab never closes)
      // and no 'list-navigation' (openOn gets only trigger-press), R203.
      Equals<
        SelectOpenChangeReason,
        | 'trigger-press'
        | 'item-press'
        | 'escape-key'
        | 'outside-press'
        | 'focus-out'
        | 'action'
        | 'content-commit'
        | 'parent-close'
        | 'back'
        | 'imperative'
      >,
      Equals<SelectProps['highlightedValue'], string | null | undefined>,
      Equals<
        SelectProps['onHighlightChange'],
        ((value: string | null, details: SelectHighlightChangeDetails) => void) | undefined
      >,
      Equals<SelectHighlightChangeDetails, ChangeDetails<SelectHighlightChangeReason>>,
      // Every word a highlight( sender passes (R221), `imperative` too (FilterCascadeSearch's).
      Equals<
        SelectHighlightChangeReason,
        | 'item-hover'
        | 'item-press'
        | 'list-navigation'
        | 'trigger-press'
        | 'item-removed'
        | 'close'
        | 'imperative'
      >,
      Equals<SelectProps['defaultHighlightedValue'], string | null | undefined>,
      Equals<SelectProps['positioning'], PositionOptions | undefined>,
      Equals<SelectProps['closeOnSelect'], boolean | undefined>,
      Equals<SelectProps['deselectable'], boolean | undefined>,
      Equals<SelectProps['loading'], boolean | undefined>,
      Equals<SelectProps['disabled'], boolean | undefined>,
      Equals<SelectProps['invalid'], boolean | undefined>,
      Equals<SelectProps['required'], boolean | undefined>,
      Equals<SelectProps['name'], string | undefined>,
      Equals<SelectProps['form'], string | undefined>,
      Equals<SelectProps['id'], string | undefined>,
      Equals<SelectProps['allowParentSelection'], boolean | undefined>,
      Equals<SelectProps['data-testid'], string | undefined>,
      // Dropped Ark props (API.md → Dropped).
      Equals<
          | 'ids'
          | 'readOnly'
          | 'onSelect'
          | 'loopFocus'
          | 'autoComplete'
          | 'dir'
          | 'lazyMount'
          | 'unmountOnExit'
          | 'onInteractOutside'
          | 'onExitComplete'
          | 'scrollToIndexFn'
          | 'composite' extends keyof SelectProps
          ? true
          : false,
        false
      >,
      Equals<'id' extends keyof ComponentProps<typeof SelectButton> ? true : false, false>,
      Equals<ComponentProps<typeof SelectSearchInput>['ref'], Ref<HTMLInputElement> | undefined>,
      Equals<ComponentProps<typeof SelectOption>['ref'], Ref<HTMLDivElement> | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('ref lands on the interactive element: the trigger button, the search input, the option', async () => {
    const button = createRef<HTMLButtonElement>();
    const input = createRef<HTMLInputElement>();
    const option = createRef<HTMLDivElement>();
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} open>
        <SelectButton ref={button} data-testid='trigger' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput ref={input} value='' onValueChange={rs.fn()} />
          </SelectHeader>
          <SelectContent>
            <SelectOption ref={option} item={items[0]} data-testid='react'>
              <SelectOptionText>React</SelectOptionText>
            </SelectOption>
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await screen.findByTestId('react');
    expect(button.current).toBe(screen.getByTestId('trigger'));
    expect(input.current?.tagName).toBe('INPUT');
    expect(option.current).toBe(screen.getByTestId('react'));
  });

  it('maps the value: string | null single, string[] multiple', async () => {
    const onSingle = rs.fn();
    const collection = createListCollection({ items });
    const { unmount } = render(
      <Select collection={collection} defaultValue='vue' onValueChange={onSingle} deselectable>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    expect(screen.getByTestId('trigger')).toHaveTextContent('Vue');
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(await screen.findByTestId('option-vue'));
    expect(onSingle).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'item-press' }),
    );
    unmount();

    const onMultiple = rs.fn();
    render(
      <Select collection={collection} multiple value={['react']} onValueChange={onMultiple}>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(await screen.findByTestId('option-vue'));
    expect(onMultiple).toHaveBeenLastCalledWith(['react', 'vue'], expect.anything());
    // Controlled: the value stays until the consumer changes it.
    expect(screen.getByTestId('option-vue')).toHaveAttribute('aria-selected', 'false');
  });

  it('details.cancel() in onValueChange keeps the old value', async () => {
    const collection = createListCollection({ items });
    const onValueChange = (_value: unknown, details: SelectValueChangeDetails) => details.cancel();
    render(
      <Select collection={collection} defaultValue='react' onValueChange={onValueChange}>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(await screen.findByTestId('option-vue'));
    expect(screen.getByTestId('trigger')).toHaveTextContent('React');
  });
});

describe('Field props (plain, no Ark Field)', () => {
  it('id names the trigger; invalid, required, name and form reach the trigger and the form', () => {
    const collection = createListCollection({ items });
    render(
      <form data-testid='form'>
        <label htmlFor='framework'>Framework</label>
        <Select
          collection={collection}
          id='framework'
          invalid
          required
          name='framework'
          defaultValue='vue'
          data-testid='select'
        >
          <SelectButton data-testid='trigger' />
        </Select>
        <Select collection={collection} invalid>
          <SelectInput data-testid='input' />
        </Select>
      </form>,
    );
    const trigger = screen.getByRole('combobox', { name: 'Framework' });
    expect(trigger).toBe(screen.getByTestId('trigger'));
    // SelectInput's invalid look comes from the `invalid` prop, not from an Ark Field.
    expect(screen.getByTestId('input')).toHaveAttribute('data-invalid');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-required', 'true');
    const data = new FormData(byTestId('form', HTMLFormElement));
    expect(data.get('framework')).toBe('vue');
  });

  it('disabled disables the trigger and the clear button', () => {
    const collection = createListCollection({ items });
    const onValueChange = rs.fn();
    render(
      <Select
        collection={collection}
        multiple
        disabled
        defaultValue={['vue']}
        onValueChange={onValueChange}
        data-testid='select'
      >
        <SelectInput data-testid='trigger' />
      </Select>,
    );
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-disabled');
    expect(screen.getByTestId('trigger')).toHaveAttribute('tabindex', '-1');
    fireEvent.click(screen.getByTestId('trigger'));
    expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
    // The DS clear icon has no test id (Ark ClearTrigger as is): found by its aria-label.
    const clear = screen.getByLabelText('Clear value');
    expect(clear).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(clear);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('trigger')).toHaveTextContent('Vue');
  });
});

// A Select in a lab Field, with a search input and a description (R64, R65).
const InField = (props: {
  field?: Partial<ComponentProps<typeof Field>>;
  select?: Partial<SelectProps>;
  input?: boolean;
  error?: boolean;
}) => {
  const collection = createListCollection({ items });
  return (
    <Field id='fw' {...props.field}>
      <FieldLabel>Framework</FieldLabel>
      <Select collection={collection} data-testid='select' {...props.select}>
        {props.input ? (
          <SelectInput data-testid='trigger' />
        ) : (
          <SelectButton data-testid='trigger' />
        )}
        <SelectPositioner>
          <SelectContent>
            <SelectSearchInput value='' onValueChange={() => undefined} data-testid='search' />
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>
      <FieldDescription>Pick one.</FieldDescription>
      {props.error && <FieldError>Required</FieldError>}
    </Field>
  );
};

describe('In the lab Field', () => {
  it('a Select in a Field is labelled by FieldLabel and described by FieldDescription', () => {
    for (const input of [false, true]) {
      const { container, unmount } = render(<InField input={input} />);
      const trigger = screen.getByRole('combobox', { name: 'Framework' });
      expect(trigger).toBe(screen.getByTestId('trigger'));
      expect(trigger).toHaveAttribute('aria-labelledby', 'field::fw::label');
      // Ark gives the trigger no description; the lab does (R65).
      expect(trigger).toHaveAttribute('aria-describedby', 'field::fw::helper-text');
      expect(trigger).toHaveAccessibleDescription('Pick one.');
      expect(trigger).not.toHaveAttribute('aria-errormessage');
      // The trigger takes the control id, as UI SDK's (Ark's hidden select takes it, W1): the
      // label names the trigger, and nothing names the hidden select.
      expect(trigger).toHaveAttribute('id', 'fw');
      expect(screen.getByText('Framework')).toHaveAttribute('for', 'fw');
      const hidden = query(container, 'select', HTMLSelectElement);
      expect(hidden).not.toHaveAttribute('id');
      expect(hidden).not.toHaveAttribute('aria-labelledby');
      expect(hidden).not.toHaveAttribute('aria-describedby');
      expect(hidden.labels).toHaveLength(0);
      unmount();
    }
  });

  it('the open list has the FieldLabel as its name, as the trigger has', async () => {
    render(<InField />);
    await userEvent.click(screen.getByTestId('trigger'));
    expect(getList()).toHaveAttribute('aria-labelledby', 'field::fw::label');
  });

  it('an invalid, required Field: the trigger is invalid, required and names the error', () => {
    const { container } = render(<InField field={{ invalid: true, required: true }} error />);
    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-required', 'true');
    expect(trigger).toHaveAttribute('aria-errormessage', 'field::fw::error-text');
    expect(screen.getByTestId('select')).toHaveAttribute('data-invalid');
    expect(container.querySelector('select')).toBeRequired();
  });

  it('own invalid, required and id win over the Field (R56); id stays the trigger id', async () => {
    const { container } = render(
      <InField
        field={{ invalid: true, required: true }}
        select={{ invalid: false, required: false, id: 'mine' }}
        error
      />,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger).not.toHaveAttribute('aria-invalid');
    // A valid Select names no error, though the Field's FieldError is mounted.
    expect(trigger).not.toHaveAttribute('aria-errormessage');
    expect(trigger).not.toHaveAttribute('aria-required');
    expect(trigger).toHaveAttribute('id', 'mine');
    // After the found-control microtask: the trigger is the control part, so the label follows
    // its own id and the Field writes nothing onto the hidden select.
    await act(async () => undefined);
    expect(screen.getByText('Framework')).toHaveAttribute('for', 'mine');
    expect(screen.getByRole('combobox', { name: 'Framework' })).toBe(trigger);
    expect(container.querySelector('select')).not.toBeRequired();
    expect(container.querySelector('select')).not.toHaveAttribute('aria-invalid');
  });

  it("a Select with no disabled prop inherits the Field's", async () => {
    const { unmount } = render(<InField field={{ disabled: true }} />);
    expect(screen.getByTestId('trigger')).toBeDisabled();
    await userEvent.click(screen.getByTestId('trigger'));
    expect(queryList()).toBe(null);
    unmount();
    render(<InField field={{ disabled: true }} select={{ disabled: false }} />);
    expect(screen.getByTestId('trigger')).toBeEnabled();
  });

  it("a readOnly Field: the trigger keeps focus but does not open, as Zag's isInteractive", async () => {
    const user = userEvent.setup();
    render(
      <InField
        field={{ readOnly: true }}
        select={{ multiple: true, defaultValue: ['vue'] }}
        input
      />,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('data-readonly');
    expect(screen.getByTestId('select')).toHaveAttribute('data-readonly');
    await user.click(trigger);
    expect(trigger).toHaveFocus();
    await user.keyboard('{Enter}{ArrowDown} ');
    expect(queryList()).toBe(null);
    // Nor does the clear button change the value.
    fireEvent.click(screen.getByLabelText('Clear value'));
    expect(trigger).toHaveTextContent('Vue');
  });

  it('clicking the FieldLabel opens the list, as UI SDK (the browser clicks the trigger)', async () => {
    const user = userEvent.setup();
    render(<InField />);
    await user.click(screen.getByText('Framework'));
    expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(getList()).toBeVisible();
  });

  it('a trigger that is not the control part still takes the label, never the hidden select', () => {
    const collection = createListCollection({ items });
    const { container } = render(
      <Field id='fw'>
        <FieldLabel>Framework</FieldLabel>
        <Select collection={collection} name='fw'>
          <Lab.SelectButtonTag data-testid='trigger'>Vue</Lab.SelectButtonTag>
        </Select>
      </Field>,
    );
    const label = query(container, 'label', HTMLLabelElement);
    const hidden = query(container, 'select', HTMLSelectElement);
    expect(document.getElementById(label.htmlFor)).toBe(screen.getByTestId('trigger'));
    expect(hidden).not.toHaveAttribute('id');
    expect(hidden.labels).toHaveLength(0);
  });

  it('clicking the FieldLabel opens a SelectInput list (the Field clicks the div `for` cannot name)', async () => {
    const user = userEvent.setup();
    render(<InField input />);
    const trigger = screen.getByTestId('trigger');
    await user.click(screen.getByText('Framework'));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(getList()).toBeVisible();
    // A second click closes it, as a second trigger click does.
    await user.click(screen.getByText('Framework'));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('clicking the FieldLabel of a read-only Field only focuses a SelectInput', async () => {
    const user = userEvent.setup();
    render(<InField input field={{ readOnly: true }} />);
    await user.click(screen.getByText('Framework'));
    expect(screen.getByTestId('trigger')).toHaveFocus();
    expect(queryList()).toBe(null);
  });

  it('a Select in a Field submits its value by name; required and invalid still hold', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form aria-label='page'>
        <InField field={{ required: true, invalid: true }} select={{ name: 'framework' }} error />
      </form>,
    );
    const form = query(container, 'form', HTMLFormElement);
    const hidden = query(container, 'select', HTMLSelectElement);
    expect(hidden).toBeRequired();
    expect(hidden.validity.valueMissing).toBe(true);
    const trigger = screen.getByRole('combobox', { name: 'Framework' });
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAccessibleErrorMessage('Required');
    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: 'Vue' }));
    // The Field reads the validity a microtask after the change.
    await act(async () => undefined);
    expect([...new FormData(form).entries()]).toEqual([['framework', 'vue']]);
    expect(hidden.validity.valid).toBe(true);
  });

  it("the search input never takes the field's id", async () => {
    const user = userEvent.setup();
    const { container } = render(<InField field={{ invalid: true, disabled: false }} error />);
    await user.click(screen.getByTestId('trigger'));
    const search = within(screen.getByTestId('search')).getByRole('textbox');
    expect(search).not.toHaveAttribute('id');
    expect(search).not.toHaveAttribute('aria-describedby');
    expect(search).not.toHaveAttribute('aria-errormessage');
    expect(search).toHaveAttribute('aria-invalid', 'false');
    expect(document.querySelectorAll('[id="fw"]')).toHaveLength(1);
    expect(screen.getByTestId('trigger')).toHaveAttribute('id', 'fw');
    expect(container.querySelector('select')).not.toHaveAttribute('id');
  });

  it('checkPattern combobox in a Field gives 0 problems', async () => {
    const { container } = render(
      <div>
        <InField />
      </div>,
    );
    await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
      act,
      exempt: ['moved DOM focus'],
    });
  });
});

describe('Oracle bugs the lab does not copy (API.md)', () => {
  it('a value the search hides stays in the hidden select (Zag drops it)', async () => {
    const user = userEvent.setup();
    const { container } = render(<WithSearch />);
    await user.click(screen.getByTestId('select-with-search--button'));
    await user.click(
      await screen.findByText('React', { selector: '[data-slot=select-item-text]' }),
    );
    await user.click(screen.getByTestId('select-with-search--button'));
    await user.type(
      within(await screen.findByTestId('select-with-search--search-input')).getByRole('textbox'),
      'java',
    );
    const hidden = query(container, 'select', HTMLSelectElement);
    expect([...hidden.selectedOptions].map(option => option.value)).toEqual(['react']);
  });

  it('a search that hides the highlighted option moves the highlight to the first match', async () => {
    const user = userEvent.setup();
    render(<WithSearch />);
    await user.click(screen.getByTestId('select-with-search--button'));
    const input = within(await screen.findByTestId('select-with-search--search-input')).getByRole(
      'textbox',
    );
    // The search takes focus a frame after the open.
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getAllByTestId('select-with-search--content--option')[0]).toHaveAttribute(
        'data-highlighted',
      ),
    );
    await user.type(input, 'sq');
    const options = () => screen.getAllByTestId('select-with-search--content--option');
    await waitFor(() => expect(options()).toHaveLength(1));
    await waitFor(() => expect(options()[0]).toHaveAttribute('data-highlighted'));
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('select-with-search--button')).toHaveTextContent('SQL');
  });

  it('Enter on a button in the popup presses that button', async () => {
    const onClick = rs.fn();
    const onValueChange = rs.fn();
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} onValueChange={onValueChange} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
          <SelectFooter>
            <button type='button' data-testid='see-all' onClick={onClick}>
              See all
            </button>
          </SelectFooter>
        </SelectPositioner>
      </Select>,
    );
    act(() => screen.getByTestId('trigger').focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    await userEvent.tab();
    expect(screen.getByTestId('see-all')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('DS defaults', () => {
  it('content mounts on the first open and unmounts after its exit animation', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    expect(queryList()).toBeNull();
    await userEvent.click(screen.getByTestId('trigger'));
    await findList();
    // The popup animates out, the listbox inside it.
    const content = getList().closest<HTMLElement>('[data-state]');
    await userEvent.keyboard('{Escape}');
    expect(content).toHaveAttribute('data-state', 'closed');
    if (content) fireEvent.animationEnd(content);
    expect(queryList()).toBeNull();
  });

  it('positioning: bottom-start by default, merged under the consumer', async () => {
    const placement = async (positioning?: PositionOptions) => {
      const collection = createListCollection({ items });
      const { unmount } = render(
        <Select collection={collection} open positioning={positioning}>
          <SelectButton />
          <SelectPositioner contentProps={{ 'data-testid': 'panel' }}>
            <SelectContent />
          </SelectPositioner>
        </Select>,
      );
      let found = '';
      await waitFor(() => {
        const positioner = ofType(screen.getByTestId('panel').parentElement, HTMLElement);
        found = `${positioner.getAttribute('data-side')}-${positioner.getAttribute('data-align')}`;
        expect(found).not.toContain('null');
      });
      unmount();
      return found;
    };
    // jsdom has no viewport, so flip has room nowhere; give it one.
    const width = rs.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    const height = rs.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    try {
      expect(await placement()).toBe('bottom-start');
      expect(await placement({ placement: 'right' })).toBe('right-center');
    } finally {
      width.mockRestore();
      height.mockRestore();
    }
  });
});

// The DS Basic, Multiple and WithSelectInput stories' markup, built from either kit.
const skills = [
  { label: 'React', value: 'react' },
  { label: 'Vue', value: 'vue' },
  { label: 'Angular', value: 'angular' },
  { label: 'Node.js', value: 'nodejs' },
  { label: 'Python', value: 'python' },
  { label: 'Java', value: 'java' },
  { label: 'TypeScript', value: 'typescript', description: 'Language' },
  { label: 'JavaScript', value: 'javascript', description: 'Language' },
  { label: 'SQL', value: 'sql' },
  { label: 'MongoDB', value: 'mongodb' },
];
const MULTIPLE_VALUE = ['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript'];
// One parity case: the story's props, the same for either kit.
interface KitCase {
  open?: boolean;
  multiple?: boolean;
  input?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  defaultValue?: string | string[];
}
const kitItems = ({ input = false, multiple = false }: KitCase) => ({
  items: skills,
  isItemDisabled: (item: { value: string }) => !input && !multiple && item.value === 'angular',
});
const labStory = ({ open = false, multiple = false, input = false, ...extra }: KitCase) => {
  const collection = Lab.createListCollection(kitItems({ input, multiple }));
  return (
    <div className='w-300'>
      <Lab.Select
        collection={collection}
        open={open}
        multiple={multiple}
        data-testid='select'
        {...extra}
      >
        {input || multiple ? <Lab.SelectInput /> : <Lab.SelectButton />}
        <Lab.SelectPositioner>
          <Lab.SelectContent>
            {collection.items.map(skill => (
              <Lab.SelectOption key={skill.value} item={skill}>
                <Lab.SelectOptionText>{skill.label}</Lab.SelectOptionText>
                <Lab.SelectOptionIndicator />
              </Lab.SelectOption>
            ))}
          </Lab.SelectContent>
        </Lab.SelectPositioner>
      </Lab.Select>
    </div>
  );
};
const arkStory = ({
  open = false,
  multiple = false,
  input = false,
  defaultValue,
  ...extra
}: KitCase) => {
  const collection = Ark.createListCollection(kitItems({ input, multiple }));
  return (
    <div className='w-300'>
      <Ark.Select
        collection={collection}
        open={open}
        multiple={multiple}
        data-testid='select'
        {...extra}
        // Ark's value is always an array.
        defaultValue={typeof defaultValue === 'string' ? [defaultValue] : defaultValue}
      >
        {input || multiple ? <Ark.SelectInput /> : <Ark.SelectButton />}
        <Ark.SelectPositioner>
          <Ark.SelectContent>
            {collection.items.map(skill => (
              <Ark.SelectOption key={skill.value} item={skill}>
                <Ark.SelectOptionText>{skill.label}</Ark.SelectOptionText>
                <Ark.SelectOptionIndicator />
              </Ark.SelectOption>
            ))}
          </Ark.SelectContent>
        </Ark.SelectPositioner>
      </Ark.Select>
    </div>
  );
};

// What the lab draws another way than Ark (see API.md → Look):
// - the hidden select carries the kernel's data-slot (Ark's has no part attributes);
// - the scroll area is the lab ScrollArea, as in lab DropdownMenu (see lab/components/ScrollArea/API.md);
//   Ark's List is the ScrollArea root, so its `[data-part=thumb]` selectors read as the select
//   scope's, and the lab root keeps Ark's `select-list` slot. Zag renders the corner `visible`
//   before its first measure (never in jsdom); the lab writes it on the first measure;
// - a disabled div trigger and the clear icon get `aria-disabled` (the kernel adapter; Ark puts a
//   bare `disabled` on them, which a div ignores).
const scrollArea = scrollAreaParity({ scope: 'select', root: 'select-list' });
const CORNER_STATE: Record<string, string[]> = { 'scroll-area-corner': ['data-state'] };
const SELECT_PARITY = {
  // `select-listbox`: the kernel's List, the listbox inside the popup (select-api #9).
  ignoreSlots: ['select-hidden-select', 'select-listbox'],
  // Lab only: the list is at least as wide as the trigger, still never under the DS's 240px.
  classAliases: {
    ...scrollArea.classAliases,
    'min-w-240': 'min-w-[max(240px,var(--reference-width))]',
  },
  labOnlyClasses: scrollArea.labOnlyClasses,
  ignoreAttrs: CORNER_STATE,
};
const DISABLED_PARITY = {
  ...SELECT_PARITY,
  labOnlyAttrs: { 'select-trigger': ['aria-disabled'], 'select-clear-trigger': ['aria-disabled'] },
};

describe('Look parity with components/Select (Basic, Multiple, WithSelectInput)', () => {
  const cases: [string, KitCase, typeof SELECT_PARITY][] = [
    ['Basic', {}, SELECT_PARITY],
    ['Basic, open', { open: true }, SELECT_PARITY],
    ['Basic, open with a value', { open: true, defaultValue: 'vue' }, SELECT_PARITY],
    ['Multiple', { multiple: true, defaultValue: MULTIPLE_VALUE }, SELECT_PARITY],
    [
      'Multiple, invalid',
      { multiple: true, invalid: true, defaultValue: MULTIPLE_VALUE },
      SELECT_PARITY,
    ],
    [
      'Multiple, disabled',
      { multiple: true, disabled: true, defaultValue: MULTIPLE_VALUE },
      DISABLED_PARITY,
    ],
    ['Multiple, open', { multiple: true, open: true, defaultValue: MULTIPLE_VALUE }, SELECT_PARITY],
    ['WithSelectInput', { input: true }, SELECT_PARITY],
    ['WithSelectInput, invalid', { input: true, invalid: true }, SELECT_PARITY],
    ['WithSelectInput, disabled', { input: true, disabled: true }, DISABLED_PARITY],
    ['WithSelectInput, open', { input: true, open: true, defaultValue: 'java' }, SELECT_PARITY],
  ];
  // lookParity lets Zag's dismissable set up before it unmounts, so no warning is expected at all.
  for (const [name, props, parity] of cases) {
    it(`${name}: root, trigger, chips, content, scroll area and every option look the same`, async () => {
      const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
      try {
        expect(await lookParity(labStory(props), arkStory(props), parity)).toBe('');
        await frame();
        await act(() => new Promise(resolve => setTimeout(resolve)));
        // The name check's warnings are the setup's (KNOWN_UNNAMED `select.trigger`).
        expect(warn.mock.calls.filter(([m]) => !/has no accessible name/.test(String(m)))).toEqual(
          [],
        );
      } finally {
        warn.mockRestore();
      }
    });
  }
});

describe('Behavior', () => {
  const Fixture = (props: { multiple?: boolean }) => {
    const collection = createListCollection({
      items: skills.slice(0, 4),
      isItemDisabled: item => item.value === 'angular',
    });
    return (
      <div>
        <Select collection={collection} multiple={props.multiple} data-testid='select'>
          <SelectButton aria-label='Framework' />
          <SelectPositioner>
            <SelectContent>
              {collection.items.map(skill => (
                <SelectOption key={skill.value} item={skill}>
                  <SelectOptionText>{skill.label}</SelectOptionText>
                  <SelectOptionIndicator />
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
    );
  };

  it("passes checkPattern combobox (exempt: 'moved DOM focus', R16) and listbox", async () => {
    const { container, unmount } = render(<Fixture />);
    // Measured: Ark moves DOM focus into the popup, where the APG keeps it on the combobox; the
    // rest of the combobox pattern holds.
    await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
      act,
      exempt: ['moved DOM focus'],
    });
    unmount();
    render(<Fixture multiple />);
    act(() => screen.getByTestId('select--button').focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    await checkPattern(getList(), 'listbox', { act });
  });

  // The lab ScrollArea (tabStop false): an overflowing list adds no tab stop and moves no focus.
  const openAndTab = async () => {
    const { unmount } = render(
      <>
        <Fixture />
        <button type='button' data-testid='after'>
          After
        </button>
      </>,
    );
    act(() => screen.getByTestId('select--button').focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    const list = getList();
    const focused = document.activeElement === list;
    const stops = [...list.querySelectorAll('[tabindex]')];
    // The scroll area is around the listbox (the kernel's List), inside the popup.
    const overflowing = list.closest('[data-overflow-y]') !== null;
    await userEvent.keyboard('{Tab}');
    const after = document.activeElement?.getAttribute('data-testid') ?? null;
    const open = queryList() !== null;
    unmount();
    return { focused, stops, overflowing, after, open };
  };

  it('an overflowing list: no viewport tab stop, initial focus and Tab unchanged', async () => {
    const fits = await openAndTab();
    const spies = [
      rs.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(600),
      rs.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100),
      rs.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(100),
      rs.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100),
    ];
    const long = await openAndTab();
    for (const spy of spies) spy.mockRestore();
    expect([fits.overflowing, long.overflowing]).toEqual([false, true]);
    expect(long.stops).toEqual([]);
    expect(long.focused).toBe(fits.focused);
    expect({ after: long.after, open: long.open }).toEqual({ after: fits.after, open: fits.open });
  });
});

// FilterCascade's Region tree, as the kernel tests measure it.
const REGIONS = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'amsterdam', label: 'Amsterdam' },
      { value: 'frankfurt', label: 'Frankfurt' },
    ],
  },
  {
    value: 'us',
    label: 'United States',
    children: [
      { value: 'virginia', label: 'Virginia' },
      { value: 'oregon', label: 'Oregon' },
    ],
  },
  { value: 'singapore', label: 'Singapore' },
];

type NestedRootProps = Omit<SelectProps, 'collection'>;

function Nested({
  search = false,
  searchThreshold,
  filter,
  apply = false,
  renderItem,
  ...props
}: NestedRootProps & {
  search?: boolean;
  searchThreshold?: number;
  filter?: false;
  apply?: boolean;
  renderItem?: ComponentProps<typeof SelectLevels>['renderItem'];
}) {
  const collection = createListCollection({ items: REGIONS });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection, {
    searchThreshold,
    filter,
  });
  return (
    <Select {...props} collection={filteredCollection} data-testid='region'>
      <SelectButton aria-label='Region' />
      <SelectPositioner>
        <SelectLevels
          renderItem={renderItem}
          header={
            search ? (
              <SelectSearchInput value={searchValue} onValueChange={onSearchChange} />
            ) : undefined
          }
          footer={
            apply ? (
              <SelectFooter>
                <SelectCancel />
                <SelectApply />
              </SelectFooter>
            ) : undefined
          }
        />
      </SelectPositioner>
    </Select>
  );
}

const region = () => screen.getByRole('combobox', { name: 'Region' });
const treeitem = (name: string) => screen.getByRole('treeitem', { name });
const activeText = () => {
  const id = queryList()?.getAttribute('aria-activedescendant');
  if (!id) return null;
  // oxlint-disable-next-line wds/no-data-slot-locator -- the active row's text part renders no test id; its slot names it
  return document.getElementById(id)?.querySelector('[data-slot=select-item-text]')?.textContent;
};
const openRegion = async (key = '{ArrowDown}') => {
  act(() => region().focus());
  await userEvent.keyboard(key);
  await frame();
};

describe('Nested levels and Apply', () => {
  it('nested Select opens levels beside each other', async () => {
    const onValueChange = rs.fn();
    // A layout: the first panel's top at 55, United States at 97 (the measured second row).
    const rect = rs.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const top =
        this.getAttribute('role') === 'treeitem' && this.textContent?.startsWith('United States')
          ? 97
          : this.getAttribute('data-testid') === 'region--level'
            ? 55
            : 0;
      return {
        x: 0,
        y: top,
        top,
        left: 0,
        right: 0,
        bottom: top,
        width: 0,
        height: 0,
        toJSON: () => ({}),
      };
    });
    render(<Nested onValueChange={onValueChange} />);
    await openRegion();
    expect(activeText()).toBe('Europe');
    const panels = () => screen.getAllByTestId('region--level');
    expect(panels()).toHaveLength(2);
    // The depth is on the treeitems (ARIA allows none on a group), one per level.
    expect(
      panels().map(panel => within(panel).getAllByRole('treeitem')[0]?.getAttribute('aria-level')),
    ).toEqual(['1', '2']);
    expect(screen.getAllByRole('group').some(group => group.hasAttribute('aria-level'))).toBe(
      false,
    );
    // FilterCascadeLevel's panel: 320 px, each next one overlapping the previous by 4 px.
    for (const panel of panels()) expect(panel).toHaveClass('w-320', 'not-first:-ml-4', 'p-8');
    expect(panels()[1]?.parentElement).toBe(panels()[0]?.parentElement);
    expect(
      within(defined(panels()[1])).getByRole('treeitem', { name: 'Amsterdam' }),
    ).toBeInTheDocument();
    // A branch shows ›, a leaf the check slot.
    // oxlint-disable-next-line wds/no-data-slot-locator -- the chevron is a decorative icon with no test id; whether the row has it is the subject
    expect(treeitem('Europe').querySelector('[data-slot=select-level-chevron]')).not.toBe(null);
    // oxlint-disable-next-line wds/no-data-slot-locator -- the chevron is a decorative icon with no test id; whether the row has it is the subject
    expect(treeitem('Singapore').querySelector('[data-slot=select-level-chevron]')).toBe(null);
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    expect(activeText()).toBe('United States');
    expect(screen.queryByRole('treeitem', { name: 'Amsterdam' })).toBe(null);
    // PANEL_INSET 9: the next panel's first row lines up with its opener (97 - 55 - 9).
    expect(panels()[1]).toHaveStyle({ marginTop: '33px' });
    expect(panels()[0]).toHaveStyle({ marginTop: '' });
    rect.mockRestore();
    // R25: no typeahead in levels.
    await userEvent.keyboard('s');
    expect(activeText()).toBe('United States');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    await frame();
    expect(onValueChange).toHaveBeenLastCalledWith(
      'oregon',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(region()).toHaveAttribute('aria-expanded', 'false');
    expect(region()).toHaveTextContent('Oregon');
  });

  it('ArrowDown in the search field hands the levels the focus, as FilterCascadeSearch', async () => {
    const user = userEvent.setup();
    // Three top regions: below the nested default of 8 (R49).
    render(<Nested search searchThreshold={0} />);
    await user.click(region());
    const input = within(await screen.findByTestId('region--search-input')).getByRole('textbox');
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(getList()).toHaveFocus();
    expect(activeText()).toBe('Europe');
  });

  it('search shows full paths and selects one', async () => {
    const onValueChange = rs.fn();
    const user = userEvent.setup();
    render(<Nested search searchThreshold={0} valueMode='path' onValueChange={onValueChange} />);
    await user.click(region());
    const input = within(await screen.findByTestId('region--search-input')).getByRole('textbox');
    await waitFor(() => expect(input).toHaveFocus());
    // R14: branches match too.
    await user.type(input, 'st');
    expect(getList().querySelector('[aria-level]')).toBe(null);
    const rows = screen.getAllByRole('option');
    // oxlint-disable-next-line wds/no-data-slot-locator -- a row's text part renders no test id; its slot names it
    expect(rows.map(row => row.querySelector('[data-slot=select-item-text]')?.textContent)).toEqual(
      ['Amsterdam', 'United States'],
    );
    // FilterCascade: the label, then where it sits (the ancestors joined with ' › '), no <mark>.
    expect(rows[0]).toHaveTextContent('AmsterdamEurope');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the path is a decorative span with no test id; its slot names it
    expect(rows[0]?.querySelector('[data-slot=select-level-path]')?.textContent).toBe('Europe');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the path is a decorative span with no test id; its slot names it
    expect(rows[1]?.querySelector('[data-slot=select-level-path]')).toBe(null);
    expect(rows[0]?.querySelector('mark')).toBe(null);
    // The search list is the top panel, with the field still in it and still focused.
    expect(screen.getAllByTestId('region--level')).toHaveLength(1);
    expect(input).toHaveFocus();
    // R10: a result selects its full path; a branch result too, as FilterCascade's (its search
    // list holds leaves), without allowParentSelection.
    await user.click(defined(rows[1]));
    expect(onValueChange).toHaveBeenLastCalledWith(['us'], expect.objectContaining({}));
    expect(queryList()).toBe(null);
    await user.click(region());
    await user.type(
      within(await screen.findByTestId('region--search-input')).getByRole('textbox'),
      '{Backspace}{Backspace}st',
    );
    await user.click(defined(screen.getAllByRole('option')[0]));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['europe', 'amsterdam'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(region()).toHaveTextContent('Amsterdam');
  });

  it('valueMode path gives the path, leaf gives the key', async () => {
    type PathSingle = SelectProps<SelectDataItem, false, 'path'>;
    type PathMultiple = SelectProps<SelectDataItem, true, 'path'>;
    type LeafMultiple = SelectProps<SelectDataItem, true, 'leaf'>;
    type Pins = [
      // R77: `[...keys, contentKey, custom]` for a content level's custom value.
      Equals<PathSingle['value'], Array<string | object> | undefined>,
      Equals<
        PathSingle['onValueChange'],
        ((value: Array<string | object>, details: SelectValueChangeDetails) => void) | undefined
      >,
      Equals<PathMultiple['value'], string[][] | undefined>,
      Equals<
        PathMultiple['onValueChange'],
        ((value: string[][], details: SelectValueChangeDetails) => void) | undefined
      >,
      Equals<LeafMultiple['value'], string[] | undefined>,
      Equals<SelectProps['valueMode'], 'leaf' | 'path' | undefined>,
      // A plain boolean `multiple` (InlineEditSelect passes one) gives the union.
      Equals<
        SelectProps<SelectDataItem, boolean, 'leaf'>['value'],
        string | object | string[] | null | undefined
      >,
    ];
    const pins: Pins = [true, true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);

    const onPath = rs.fn();
    const { unmount } = render(<Nested valueMode='path' onValueChange={onPath} />);
    await openRegion();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    expect(onPath).toHaveBeenLastCalledWith(['europe', 'frankfurt'], expect.anything());
    unmount();

    const onPaths = rs.fn();
    const multi = render(
      <Nested
        multiple
        valueMode='path'
        defaultValue={[['us', 'virginia']]}
        onValueChange={onPaths}
      />,
    );
    await openRegion();
    expect(activeText()).toBe('Virginia');
    await userEvent.click(treeitem('Oregon'));
    expect(onPaths).toHaveBeenLastCalledWith(
      [
        ['us', 'virginia'],
        ['us', 'oregon'],
      ],
      expect.anything(),
    );
    multi.unmount();

    // Leaf: the key in and out; the lab finds its path in the tree.
    const onLeaf = rs.fn();
    const { container } = render(
      <Nested defaultValue='oregon' name='region' onValueChange={onLeaf} />,
    );
    const hidden = query(container, 'select', HTMLSelectElement);
    expect([...hidden.selectedOptions].map(option => option.value)).toEqual(['oregon']);
    expect(region()).toHaveTextContent('Oregon');
    await openRegion();
    expect(activeText()).toBe('Oregon');
    expect(treeitem('United States')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowUp}{Enter}');
    expect(onLeaf).toHaveBeenLastCalledWith('virginia', expect.anything());
  });

  it('Apply and Cancel', async () => {
    const onValueChange = rs.fn();
    const collection = createListCollection({ items });
    const { container } = render(
      <Select
        collection={collection}
        defaultValue='react'
        name='framework'
        onValueChange={onValueChange}
        data-testid='select'
      >
        <SelectButton />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
                <SelectOptionIndicator />
              </SelectOption>
            ))}
          </SelectContent>
          <SelectFooter>
            <SelectCancel data-analytics-id='CANCEL' />
            <SelectApply data-analytics-id='APPLY' />
          </SelectFooter>
        </SelectPositioner>
      </Select>,
    );
    const trigger = screen.getByTestId('select--button');
    const hidden = () =>
      [...query(container, 'select', HTMLSelectElement).selectedOptions].map(
        option => option.value,
      );
    const option = (name: string) => screen.getByRole('option', { name });
    await userEvent.click(trigger);
    const apply = screen.getByTestId('select--apply');
    const cancel = screen.getByTestId('select--cancel');
    // DS Buttons (WithFooter's): ghost Cancel, primary Apply; analytics on the buttons.
    expect(apply).toHaveTextContent('Apply');
    expect(apply).toHaveAttribute('data-analytics-id', 'APPLY');
    expect(apply.tagName).toBe('BUTTON');
    expect(cancel).toHaveTextContent('Cancel');
    expect(cancel).toHaveAttribute('data-analytics-id', 'CANCEL');
    // R23: the options show the draft; the trigger and the form keep the committed value.
    await userEvent.click(option('Vue'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
    expect(option('React')).toHaveAttribute('aria-selected', 'false');
    expect(trigger).toHaveTextContent('React');
    expect(hidden()).toEqual(['react']);
    await userEvent.click(apply);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'action' }),
    );
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('Vue');
    expect(hidden()).toEqual(['vue']);
    // Cancel drops the draft.
    await userEvent.click(trigger);
    await userEvent.click(option('Angular'));
    await userEvent.click(screen.getByTestId('select--cancel'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    expect(option('Vue')).toHaveAttribute('aria-selected', 'true');
    expect(option('Angular')).toHaveAttribute('aria-selected', 'false');
  });

  it('Apply and Cancel in nested levels: the rows show the draft', async () => {
    const onValueChange = rs.fn();
    render(<Nested apply multiple defaultValue={['virginia']} onValueChange={onValueChange} />);
    await openRegion();
    const box = (name: string) =>
      // oxlint-disable-next-line wds/no-data-slot-locator -- the checkbox box is a decorative span with no test id; its slot names it
      treeitem(name).querySelector('[data-slot=select-level-checkbox] > div');
    // The footer sits in the top panel, as FilterCascade's sections.
    expect(
      within(defined(screen.getAllByTestId('region--level')[0])).getByTestId('region--apply'),
    ).toBeInTheDocument();
    await userEvent.click(treeitem('Oregon'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box('Oregon')).toHaveAttribute('data-state', 'checked');
    expect(box('United States')).toHaveAttribute('data-state', 'checked');
    expect(region()).toHaveTextContent('Virginia');
    await userEvent.click(screen.getByTestId('region--apply'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['virginia', 'oregon'],
      expect.objectContaining({ reason: 'action' }),
    );
    expect(region()).toHaveAttribute('aria-expanded', 'false');
  });

  it('nested multiple shows indeterminate branches', async () => {
    const onValueChange = rs.fn();
    render(<Nested multiple defaultValue={['virginia']} onValueChange={onValueChange} />);
    await openRegion();
    const box = (name: string) =>
      // oxlint-disable-next-line wds/no-data-slot-locator -- the checkbox box is a decorative span with no test id; its slot names it
      treeitem(name).querySelector('[data-slot=select-level-checkbox] > div');
    expect(treeitem('United States')).toHaveAttribute('data-state', 'indeterminate');
    expect(box('United States')).toHaveAttribute('data-state', 'indeterminate');
    expect(box('Europe')).toHaveAttribute('data-state', 'unchecked');
    expect(box('Virginia')).toHaveAttribute('data-state', 'checked');
    await userEvent.click(treeitem('Oregon'));
    expect(onValueChange).toHaveBeenLastCalledWith(['virginia', 'oregon'], expect.anything());
    expect(box('United States')).toHaveAttribute('data-state', 'checked');
    expect(getList()).toBeInTheDocument();
  });

  it('renderItem gets the item and its state', async () => {
    const renderItem = rs.fn(
      (item: { label: string }, state: { branch: boolean; checked: boolean | 'indeterminate' }) =>
        `${item.label}:${state.branch ? 'branch' : 'leaf'}:${String(state.checked)}`,
    );
    render(<Nested multiple defaultValue={['virginia']} renderItem={renderItem} />);
    await openRegion();
    expect(treeitem('United States:branch:indeterminate')).toBeInTheDocument();
    expect(treeitem('Virginia:leaf:true')).toBeInTheDocument();
    expect(treeitem('Singapore:leaf:false')).toBeInTheDocument();
  });

  it("SelectLevels' ids: FilterCascade's from the root, scoped under its own data-testid", async () => {
    const { unmount } = render(<Nested />);
    await openRegion();
    expect(screen.getByTestId('region--levels')).toBeInTheDocument();
    expect(screen.getAllByTestId('region--level')).toHaveLength(2);
    expect(screen.getAllByTestId('region--item')[0]).toBe(treeitem('Europe'));
    unmount();
    const collection = createListCollection({ items: REGIONS });
    for (const root of ['geo', undefined]) {
      const { unmount: unmountScoped } = render(
        <Select collection={collection} data-testid={root}>
          <SelectButton aria-label='Region' />
          <SelectPositioner>
            <SelectLevels data-testid='geo-levels' />
          </SelectPositioner>
        </Select>,
      );
      await openRegion();
      expect(screen.getByTestId('geo-levels')).toBeInTheDocument();
      expect(screen.getAllByTestId('geo-levels--level')).toHaveLength(2);
      expect(screen.getAllByTestId('geo-levels--item')[0]).toBe(treeitem('Europe'));
      expect(screen.queryByTestId('geo--level')).toBe(null);
      unmountScoped();
    }
  });

  it('a SelectLevels data-testid leaves header and footer under the Select test id', async () => {
    const collection = createListCollection({ items: REGIONS });
    render(
      <Select collection={collection} data-testid='geo'>
        <SelectButton aria-label='Region' />
        <SelectPositioner>
          <SelectLevels
            data-testid='geo-levels'
            header={<SelectSearchInput value='' onValueChange={() => undefined} />}
            footer={
              <SelectFooter>
                <SelectApply />
              </SelectFooter>
            }
          />
        </SelectPositioner>
      </Select>,
    );
    await openRegion();
    expect(screen.getByTestId('geo--search-input')).toBeInTheDocument();
    expect(screen.getByTestId('geo--apply')).toBeInTheDocument();
    expect(screen.queryByTestId('geo-levels--search-input')).toBe(null);
    expect(screen.getAllByTestId('geo-levels--item')[0]).toBe(treeitem('Europe'));
  });

  it('checkPattern', async () => {
    // The combobox rules plus the cascade ones (a listbox of treeitems is not the listbox
    // pattern, so that one runs on flat only); R16 exempts the moved DOM focus, as flat.
    for (const multiple of [false, true]) {
      const { container, unmount } = render(
        <div>
          <Nested multiple={multiple} />
        </div>,
      );
      await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
        act,
        exempt: ['moved DOM focus'],
      });
      unmount();
    }
  });
});

// FilterCascade.test.tsx's Scope fixture: deployments load their applications. Its application
// values repeat under every deployment (`api`); here they carry the deployment, as R27 needs.
interface Scope extends SelectDataItem {
  kind: 'deployment' | 'application';
  children?: Scope[];
}

const deployments: Scope[] = [
  'Alpha',
  'Bravo',
  'Charlie',
  'Delta',
  'Echo',
  'Foxtrot',
  'Golf',
  'Hotel',
].map(name => ({
  kind: 'deployment',
  value: name.toLowerCase(),
  label: name,
  description: 'No policies',
}));

const scopes = createListCollection<Scope>({
  items: deployments,
  hasChildren: scope => scope.kind === 'deployment',
});

const appsOf = (deployment: Scope): Scope[] => [
  { kind: 'application', value: `${deployment.value}-api`, label: `${deployment.label} api` },
  {
    kind: 'application',
    value: `${deployment.value}-checkout`,
    label: `${deployment.label} checkout`,
  },
];

const loadApps = async (deployment: Scope) => appsOf(deployment);

const renderScope = (
  props: Partial<SelectProps<Scope, false, 'path'>> = {},
  levels: SelectLevelsProps = {},
) =>
  render(
    <div>
      <Select
        collection={scopes}
        valueMode='path'
        loadChildren={loadApps}
        parentLabel='Deployment level'
        data-testid='scope'
        {...props}
      >
        <SelectButton aria-label='Scope' />
        <SelectPositioner>
          <SelectLevels {...levels} />
        </SelectPositioner>
      </Select>
    </div>,
  );

const scope = () => screen.getByRole('combobox', { name: 'Scope' });
const openScope = async () => {
  await userEvent.click(scope());
  await frame();
};
const never = () => new Promise<Scope[]>(() => undefined);

describe('FilterCascade parity: lazy levels and the parent row', () => {
  it('loads a level when its item is first highlighted, then lists it', async () => {
    let resolve: () => void = () => undefined;
    const loadChildren = rs.fn(
      (item: Scope) =>
        new Promise<Scope[]>(done => {
          resolve = () => done(appsOf(item));
        }),
    );
    renderScope({ loadChildren });
    await openScope();
    await userEvent.hover(await screen.findByText('Bravo'));

    expect(loadChildren).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'bravo' }),
      ['bravo'],
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    // FilterCascadeLevel's skeleton, under the parent row (R44); aria-busy is on the group (R45).
    const loading = screen.getByTestId('scope--level-loading');
    expect(loading).toHaveAttribute('data-slot', 'select-level-loading');
    expect(loading).toHaveClass('flex', 'flex-col', 'gap-1');
    expect(loading).not.toHaveAttribute('aria-busy');
    expect(loading.children).toHaveLength(3);
    expect(loading.closest('[role=group]')).toHaveAttribute('aria-busy', 'true');
    expect(loading.previousElementSibling).toBe(treeitem('Deployment level'));
    await act(async () => resolve());
    expect(await screen.findByText('Bravo checkout')).toBeInTheDocument();
    expect(screen.queryByTestId('scope--level-loading')).toBe(null);
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it('picks the deployment through its parent option, and an application as a path', async () => {
    const onValueChange = rs.fn();
    renderScope({ onValueChange });
    await openScope();
    await userEvent.hover(await screen.findByText('Bravo'));
    // P5: the parent row has no description.
    const parent = await screen.findByRole('treeitem', { name: 'Deployment level' });
    // oxlint-disable-next-line wds/no-data-slot-locator -- the description is a decorative span with no test id; whether the row has it is the subject
    expect(parent.querySelector('[data-slot=select-level-description]')).toBe(null);
    await userEvent.click(parent);
    expect(onValueChange).toHaveBeenLastCalledWith(['bravo'], expect.anything());

    await openScope();
    await userEvent.hover(await screen.findByText('Charlie'));
    await userEvent.click(await screen.findByText('Charlie api'));
    expect(onValueChange).toHaveBeenLastCalledWith(['charlie', 'charlie-api'], expect.anything());
  });

  it('loads the levels of a picked path to name it', async () => {
    // R53: no pill trigger, so the value text names the loaded leaf (B10: a loaded item's label).
    renderScope({ defaultValue: ['delta', 'delta-checkout'] });
    await waitFor(() => expect(scope()).toHaveTextContent('Delta checkout'));
  });

  it('offers a retry when a level fails to load', async () => {
    const loadChildren = rs
      .fn<(item: Scope) => Promise<Scope[]>>()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(loadApps);
    renderScope({ loadChildren });
    await openScope();
    await userEvent.hover(await screen.findByText('Echo'));
    const retry = await screen.findByRole('button', { name: 'Retry' });
    // FilterCascadeLevel's error row, under the parent row (R44); a plain button, not FC's submit.
    // oxlint-disable-next-line wds/no-data-slot-locator -- the error row renders no test id here; its slot names it
    const row = retry.closest('[data-slot=select-level-error]');
    expect(row).toHaveTextContent('Couldn’t load');
    expect(row?.previousElementSibling).toBe(treeitem('Deployment level'));
    expect(retry).toHaveAttribute('data-testid', 'scope--retry');
    expect(retry).toHaveAttribute('type', 'button');
    await userEvent.click(retry);
    expect(await screen.findByText('Echo api')).toBeInTheDocument();
  });

  it('ArrowRight on a loading branch highlights its mounted parent row', async () => {
    renderScope({ loadChildren: never });
    act(() => scope().focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    await userEvent.keyboard('{ArrowRight}');
    const id = getList().getAttribute('aria-activedescendant') ?? '';
    const active = document.getElementById(id);
    expect(active?.isConnected).toBe(true);
    expect(active).toHaveAttribute('data-parent', 'true');
    expect(active).toHaveTextContent('Deployment level');
    expect(screen.getByTestId('scope--level-loading')).toBeInTheDocument();
  });

  it('E4: Enter on a failed branch picks nothing; ArrowRight, Enter picks it from its parent row', async () => {
    const onValueChange = rs.fn();
    const fail = () => Promise.reject(new Error('down'));
    renderScope({ loadChildren: fail, onValueChange });
    act(() => scope().focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    const id = getList().getAttribute('aria-activedescendant') ?? '';
    // FilterCascade names its unmounted parent row here and Enter picks it unseen (R44).
    expect(document.getElementById(id)).toHaveTextContent('Deployment level');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['alpha'], expect.anything());
  });

  it("the error row's Retry is a Tab stop and Enter reloads", async () => {
    const loadChildren = rs
      .fn<(item: Scope) => Promise<Scope[]>>()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(loadApps);
    renderScope({ loadChildren });
    act(() => scope().focus());
    // Opening highlights Alpha, which loads and fails.
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(getList()).toHaveFocus();
    await userEvent.keyboard('{Tab}');
    expect(retry).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(loadChildren).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Alpha api')).toBeInTheDocument();
    // E2: FilterCascade drops the focus to the body as Retry unmounts; the lab keeps it in the list.
    expect(getList()).toHaveFocus();
  });

  it('checkPattern with a loading level', async () => {
    const loadChildren = rs.fn(never);
    const { container } = renderScope({ loadChildren });
    await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
      act,
      exempt: ['moved DOM focus'],
    });
    expect(loadChildren).toHaveBeenCalled();
  });
});

// FilterCascade's ScopeFilter layout: one row set apart on top, then «Deployments»; each next level
// its parent row, then «Applications».
const setApart = (node: PathNode) => node.value === 'alpha';
const notSetApart = (node: PathNode) => !setApart(node);
const scopeLevel = (level: SelectLevelData) =>
  level.depth === 0 ? (
    <>
      <SelectLevelItems filter={setApart} />
      <SelectLevelGroupLabel>Deployments</SelectLevelGroupLabel>
      <SelectLevelItems filter={notSetApart} />
    </>
  ) : (
    <>
      <SelectLevelParentItem />
      <SelectLevelGroupLabel>Applications</SelectLevelGroupLabel>
      <SelectLevelItems />
    </>
  );

const fcSetApart = (item: { node: { value: string } }) => item.node.value === 'alpha';
const fcNotSetApart = (item: { node: { value: string } }) => !fcSetApart(item);
const fcScopeLevel = (level: FilterCascadeLevelData) =>
  level.depth === 0 ? (
    <>
      <FilterCascadeItems filter={fcSetApart} />
      <FilterCascadeGroupLabel>Deployments</FilterCascadeGroupLabel>
      <FilterCascadeItems filter={fcNotSetApart} />
    </>
  ) : (
    <>
      <FilterCascadeParentItem />
      <FilterCascadeGroupLabel>Applications</FilterCascadeGroupLabel>
      <FilterCascadeItems />
    </>
  );

const hoverBravo = async () => {
  await userEvent.click(screen.getByTestId('scope--trigger'));
  await frame();
  await userEvent.hover(await screen.findByText('Bravo'));
  await screen.findByText('Bravo checkout');
  // ignoreAttrs leaves aria-expanded out of the comparison: the opener's is checked here.
  expect(screen.getByText('Bravo').closest('[aria-expanded]')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
};

const panelTexts = (panel: Element) =>
  [
    // oxlint-disable-next-line wds/no-data-slot-locator -- a panel's group labels and row texts in order, which render no per-row test ids; their slots name them
    ...panel.querySelectorAll('[data-slot=select-level-group-label], [data-slot=select-item-text]'),
  ].map(el => el.textContent);

type ScopeSearchProps = Partial<Omit<SelectProps<Scope, false, 'path'>, 'collection'>> & {
  searchIn?: 'all' | 'top';
  searchThreshold?: number;
  levels?: SelectLevelsProps;
};

// FilterCascade.test.tsx's ScopeHarness with its search, on useSelectSearch.
function ScopeSearch({ searchIn, searchThreshold, levels, ...props }: ScopeSearchProps) {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(scopes, {
    searchIn,
    searchThreshold,
  });
  return (
    <Select
      collection={filteredCollection}
      valueMode='path'
      loadChildren={loadApps}
      parentLabel='Deployment level'
      data-testid='scope'
      {...props}
    >
      <SelectButton aria-label='Scope' />
      <SelectPositioner>
        <SelectLevels
          {...levels}
          header={
            <SelectSearchInput
              aria-label='Search Scope'
              value={searchValue}
              onValueChange={onSearchChange}
            />
          }
        />
      </SelectPositioner>
    </Select>
  );
}

const searchScope = () => screen.findByRole('textbox', { name: 'Search Scope' });

describe('FilterCascade parity: search', () => {
  it('finds items at every depth and lists them with their path', async () => {
    const onValueChange = rs.fn();
    render(<ScopeSearch defaultValue={['golf', 'golf-api']} onValueChange={onValueChange} />);
    // The picked path's levels load first (R47), so the search finds Golf's applications.
    await waitFor(() => expect(scope()).toHaveTextContent('Golf api'));
    await openScope();
    await userEvent.type(await searchScope(), 'golf');

    const match = screen.getByText('Golf checkout').closest('[data-testid=scope--item]');
    // The second line is where the match sits; the search list has no groups and no parent rows.
    expect(match).toHaveTextContent('Golf checkoutGolf');
    expect(screen.queryByText('Deployments')).not.toBeInTheDocument();
    expect(screen.queryByText('Deployment level')).toBe(null);
    expect(getList().querySelector('[aria-level]')).toBe(null);
    await userEvent.click(screen.getByText('Golf checkout'));
    expect(onValueChange).toHaveBeenLastCalledWith(['golf', 'golf-checkout'], expect.anything());
  });

  it('narrows the top level only when asked, and says when nothing matches', async () => {
    render(<ScopeSearch searchIn='top' levels={{ children: scopeLevel }} />);
    await openScope();
    const search = await searchScope();
    await userEvent.type(search, 'cha');
    expect(screen.getByText('Charlie')).toBeInTheDocument();
    expect(screen.queryByText('Bravo')).not.toBeInTheDocument();
    expect(screen.getByText('Deployments')).toBeInTheDocument();
    // The levels still open beside the kept item.
    await userEvent.hover(screen.getByText('Charlie'));
    expect(await screen.findByText('Charlie api')).toBeInTheDocument();
    expect(screen.getByText('Charlie').closest('[role=treeitem]')).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    // FilterCascadeLevels: an empty search shows the empty row in place of the layout.
    expect(screen.getByText('No results')).toBeInTheDocument();
    expect(screen.queryByText('Deployments')).toBe(null);
  });

  it('trims the query, as FilterCascade does', async () => {
    render(<ScopeSearch searchIn='top' />);
    await openScope();
    const search = await searchScope();
    await userEvent.type(search, 'cha ');
    expect(screen.getByText('Charlie')).toBeInTheDocument();
    expect(screen.queryByText('Bravo')).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, '  ');
    expect(screen.getByText('Bravo')).toBeInTheDocument();
    expect(screen.getByText('Charlie')).toBeInTheDocument();
    expect(screen.queryByText('No results')).not.toBeInTheDocument();
  });

  it('hands the keyboard from the search to the list', async () => {
    render(<ScopeSearch searchIn='top' />);
    await openScope();
    await userEvent.type(await searchScope(), 'cha');
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByText('Charlie').closest('[data-testid=scope--item]')).toHaveAttribute(
      'data-highlighted',
    );
  });

  it.each([
    ['with', 'Deployment level'],
    ['without', undefined],
  ])(
    'picks an unloaded lazy branch from the search list %s parentLabel',
    async (_, parentLabel) => {
      const onValueChange = rs.fn();
      const { unmount } = render(
        <ScopeSearch parentLabel={parentLabel} onValueChange={onValueChange} />,
      );
      await openScope();
      await userEvent.type(await searchScope(), 'cha');
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(onValueChange).toHaveBeenLastCalledWith(['charlie'], expect.anything());
      await waitFor(() => expect(queryList()).toBe(null));
      unmount();

      const clicked = rs.fn();
      render(<ScopeSearch parentLabel={parentLabel} onValueChange={clicked} />);
      await openScope();
      await userEvent.type(await searchScope(), 'cha');
      await userEvent.click(screen.getByText('Charlie'));
      expect(clicked).toHaveBeenLastCalledWith(['charlie'], expect.anything());
      await waitFor(() => expect(queryList()).toBe(null));
    },
  );

  it('all-levels search covers loaded levels only, and grows as one loads', async () => {
    const pending = new Map<string, () => void>();
    const loadChildren = (item: Scope) =>
      item.value === 'bravo'
        ? loadApps(item)
        : new Promise<Scope[]>(done => {
            pending.set(item.value, () => done(appsOf(item)));
          });
    render(<ScopeSearch loadChildren={loadChildren} />);
    await openScope();
    await userEvent.hover(await screen.findByText('Bravo'));
    expect(await screen.findByText('Bravo api')).toBeInTheDocument();
    await userEvent.hover(screen.getByText('Charlie'));
    await userEvent.type(await searchScope(), 'api');
    const labels = () =>
      screen
        .getAllByRole('option')
        // oxlint-disable-next-line wds/no-data-slot-locator -- a row's text part renders no test id; its slot names it
        .map(row => row.querySelector('[data-slot=select-item-text]')?.textContent);
    // Charlie is still loading; the other deployments were never opened.
    expect(labels()).toEqual(['Bravo api']);
    await act(async () => pending.get('charlie')?.());
    await waitFor(() => expect(labels()).toEqual(['Bravo api', 'Charlie api']));
    await userEvent.clear(await searchScope());
    await userEvent.type(await searchScope(), 'zzz');
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('the search field is absent below the threshold: 8 nested, none flat', async () => {
    const { unmount } = render(<ScopeSearch />);
    await openScope();
    // Eight deployments: FilterCascade's default threshold.
    expect(await searchScope()).toBeInTheDocument();
    unmount();

    const seven = render(<ScopeSearch searchThreshold={9} />);
    await openScope();
    expect(screen.queryByRole('textbox', { name: 'Search Scope' })).toBe(null);
    expect(screen.getByTestId('scope--levels')).toBeInTheDocument();
    seven.unmount();

    // Three nested regions: below 8, no field.
    render(<Nested search />);
    await userEvent.click(region());
    await frame();
    expect(screen.getByTestId('region--levels')).toBeInTheDocument();
    expect(screen.queryByTestId('region--search-input')).toBe(null);
  });

  it('a flat search has no threshold unless one is given', () => {
    const flat = createListCollection({ items });
    const { result, rerender } = renderHook(
      (threshold?: number) => useSelectSearch(flat, { searchThreshold: threshold }),
      { initialProps: undefined },
    );
    expect(result.current.filteredCollection).toBe(flat);
    rerender(4);
    expect(result.current.filteredCollection.search?.searchable).toBe(false);
  });
});

describe('FilterCascade parity: composed levels', () => {
  it('a level render function lays out group labels and filtered items', async () => {
    renderScope({}, { children: scopeLevel });
    await openScope();
    await userEvent.hover(screen.getByText('Bravo'));
    expect(await screen.findByText('Bravo api')).toBeInTheDocument();
    const [top, next] = screen.getAllByTestId('scope--level');
    expect(panelTexts(defined(top))).toEqual([
      'Alpha',
      'Deployments',
      'Bravo',
      'Charlie',
      'Delta',
      'Echo',
      'Foxtrot',
      'Golf',
      'Hotel',
    ]);
    expect(panelTexts(defined(next))).toEqual([
      'Deployment level',
      'Applications',
      'Bravo api',
      'Bravo checkout',
    ]);
    const label = screen.getAllByTestId('scope--group-label')[0];
    expect(label).toHaveAttribute('data-slot', 'select-level-group-label');
    expect(label).not.toHaveAttribute('role');
  });

  it('SelectLevelItem puts consumer attributes on the row', async () => {
    const ref = createRef<HTMLDivElement>();
    const row = (node: PathNode) => (
      <SelectLevelItem
        node={node}
        ref={node.value === 'alpha' ? ref : undefined}
        data-analytics-id={`SCOPE_${node.value}`}
        aria-describedby='scope-hint'
        className='custom-row'
      />
    );
    const level = () => <SelectLevelItems>{row}</SelectLevelItems>;
    renderScope({}, { children: level });
    await openScope();
    const alpha = screen.getByText('Alpha').closest('[role=treeitem]');
    expect(alpha).toHaveAttribute('data-analytics-id', 'SCOPE_alpha');
    expect(alpha).toHaveAttribute('aria-describedby', 'scope-hint');
    expect(alpha).toHaveAttribute('data-testid', 'scope--item');
    expect(alpha).toHaveClass('custom-row');
    expect(ref.current).toBe(alpha);
  });

  it('a custom empty replaces No results', async () => {
    render(<ScopeSearch levels={{ empty: <SelectLevelEmpty>Nothing here</SelectLevelEmpty> }} />);
    await openScope();
    await userEvent.type(await searchScope(), 'zzz');
    expect(screen.getByTestId('scope--empty')).toHaveTextContent('Nothing here');
    expect(screen.queryByText('No results')).toBe(null);
  });

  it('the search list ignores the render function', async () => {
    render(<ScopeSearch levels={{ children: scopeLevel }} />);
    await openScope();
    expect(screen.getAllByText('Deployments')).toHaveLength(1);
    await userEvent.type(await searchScope(), 'cha');
    expect(screen.queryByText('Deployments')).toBe(null);
    expect(screen.getAllByRole('option').map(row => row.textContent)).toEqual([
      'CharlieNo policies',
    ]);
  });

  it('checkPattern with group labels gives 0 problems', async () => {
    const { container } = renderScope({}, { children: scopeLevel });
    await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
      act,
      exempt: ['moved DOM focus'],
    });
  });

  it('a ScopeFilter-shaped open level looks as FilterCascade: group label, parent row, rows', async () => {
    const three = deployments.slice(0, 3);
    const labScopes = createListCollection<Scope>({
      items: three.map(item => ({ ...item, children: appsOf(item) })),
    });
    const fcScopes = createFilterCascadeCollection(three, {
      getValue: item => item.value,
      getLabel: item => item.label,
      getChildren: item => (item.kind === 'deployment' ? appsOf(item) : undefined),
      getDescription: item => item.description,
    });
    const lab = (
      <Select
        collection={labScopes}
        valueMode='path'
        parentLabel='Deployment level'
        data-testid='scope'
      >
        <SelectButton aria-label='Scope' data-testid='scope--trigger' />
        <SelectPositioner>
          <SelectLevels>{scopeLevel}</SelectLevels>
        </SelectPositioner>
      </Select>
    );
    const fc = (
      <FilterCascade
        label='Scope'
        collection={fcScopes}
        parentLabel='Deployment level'
        data-testid='scope'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent>
          <FilterCascadeLevels>{fcScopeLevel}</FilterCascadeLevels>
        </FilterCascadeContent>
      </FilterCascade>
    );
    expect(
      await lookParity(lab, fc, {
        prepare: hoverBravo,
        aliases: {
          'filter-cascade-level': 'select-level-panel',
          'filter-cascade-group-label': 'select-level-group-label',
          'filter-cascade-item': 'select-item',
          'filter-cascade-item-text': 'select-item-text',
          'filter-cascade-item-description': 'select-level-description',
        },
        // The triggers differ (R53) and the lab's level group sits inside its panel.
        ignoreSlots: [
          'select',
          'select-hidden-select',
          'select-control',
          'select-trigger',
          'select-value-text',
          'select-indicator',
          'select-positioner',
          'select-content',
          'select-levels',
          'select-level',
          'select-level-chevron',
          'select-listbox',
          'filter-cascade',
          'filter-cascade-control',
          'filter-dropdown-trigger',
          'cascade-select-positioner',
          'filter-cascade-content',
        ],
        // Zag's leaves an aria-expanded no leaf has.
        ignoreAttrs: { 'select-item': ['aria-expanded'] },
      }),
    ).toBe('');
  });
  it('the search field sits as FilterCascadeSearch: its box, the panel padding, then the rows', async () => {
    // Below FilterCascade's threshold of 8 it shows no field; the lab shows one whenever given.
    const fcScopes = createFilterCascadeCollection(deployments, {
      getValue: item => item.value,
      getLabel: item => item.label,
      getDescription: item => item.description,
    });
    const lab = (
      <Select collection={scopes} valueMode='path' data-testid='scope' defaultOpen>
        <SelectButton aria-label='Scope' />
        <SelectPositioner>
          <SelectLevels header={<SelectSearchInput value='' onValueChange={() => undefined} />} />
        </SelectPositioner>
      </Select>
    );
    const fc = (
      <FilterCascade label='Scope' collection={fcScopes} data-testid='scope' defaultOpen>
        <FilterCascadeTrigger />
        <FilterCascadeContent>
          <FilterCascadeSearch />
          <FilterCascadeLevels />
        </FilterCascadeContent>
      </FilterCascade>
    );
    const report = await lookParity(lab, fc, {
      aliases: {
        'filter-cascade-level': 'select-level-panel',
        'filter-cascade-search': 'select-levels-header',
      },
    });
    // Only the field and the slots around it: the rows are compared above.
    const around = ['select-level-panel', 'select-levels-header', 'search-input', 'input'];
    const lines = report
      .split('\n')
      .filter(line => around.some(slot => line.startsWith(`${slot}`)));
    expect(lines).toEqual([]);
  });
});

// FilterCascade.test.tsx's ScopeHarness section: «Show organization policies» under the levels.
function ScopeSection({
  onToggle,
  ...props
}: ScopeSearchProps & { onToggle?: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const handleCheckedChange = (next: boolean) => {
    setOn(next);
    onToggle?.(next);
  };
  return (
    <ScopeSearch
      {...props}
      levels={{
        footer: (
          <SelectSection>
            <SelectCheckboxItem
              checked={on}
              onCheckedChange={handleCheckedChange}
              data-analytics-id='SCOPE_ORG_POLICIES'
              data-analytics-props='{"scope":"org"}'
              className='custom-row'
            >
              Show organization policies
            </SelectCheckboxItem>
          </SelectSection>
        ),
      }}
    />
  );
}

const policies = () =>
  screen.findByRole('menuitemcheckbox', { name: 'Show organization policies' });

describe('FilterCascade parity: sections', () => {
  it('toggles a row without picking or closing', async () => {
    const onToggle = rs.fn();
    const onValueChange = rs.fn();
    render(
      <ScopeSection defaultValue={['alpha']} onToggle={onToggle} onValueChange={onValueChange} />,
    );
    await openScope();
    const row = await policies();
    await userEvent.click(row);
    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(row).toHaveAttribute('aria-checked', 'true');
    expect(row).toHaveAttribute('data-state', 'checked');
    expect(scope()).toHaveAttribute('aria-expanded', 'true');
    expect(scope()).toHaveTextContent('Alpha');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('renders the section and row with FilterCascade’s slots, test ids and look', async () => {
    render(<ScopeSection />);
    await openScope();
    const section = screen.getByTestId('scope--section');
    expect(section).toHaveAttribute('role', 'group');
    expect(section).toHaveAttribute('data-slot', 'select-section');
    expect(section).toHaveClass('before:h-px', 'before:bg-border-primary');
    // The section sits in the top panel, after its rows.
    expect(section.closest('[data-testid=scope--level]')).toBe(
      screen.getAllByTestId('scope--level')[0],
    );
    const row = await policies();
    expect(row).toHaveAttribute('type', 'button');
    expect(row).toHaveAttribute('data-slot', 'select-checkbox-item');
    expect(row).toHaveAttribute('data-testid', 'scope--checkbox-item');
    expect(row).toHaveAttribute('aria-checked', 'false');
    expect(row).toHaveAttribute('data-state', 'unchecked');
    expect(row).toHaveClass('w-full', 'data-[state=checked]:bg-states-primary-active');
  });

  it('Tab from the search reaches the checkbox item', async () => {
    render(<ScopeSection />);
    await openScope();
    await userEvent.click(await searchScope());
    // R37: one Tab model in both modes, Ark Select's stops (search, list, footer). FilterCascade
    // goes search → row (X2), skipping the list.
    await userEvent.tab();
    expect(getList()).toHaveFocus();
    await userEvent.tab();
    expect(await policies()).toHaveFocus();
    expect(scope()).toHaveAttribute('aria-expanded', 'true');
  });

  it('Tab from the checkbox item stays in the popup (R37)', async () => {
    render(<ScopeSection />);
    await openScope();
    await userEvent.click(await searchScope());
    await userEvent.tab();
    await userEvent.tab();
    const row = await policies();
    expect(row).toHaveFocus();
    // FilterCascade leaves the open popup for the body (X2): R37's oracle bug, not copied.
    await userEvent.tab();
    expect(row).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(getList()).toHaveFocus();
    expect(scope()).toHaveAttribute('aria-expanded', 'true');
  });

  it('the arrows, Home and End on the checkbox item do nothing, as FilterCascade (X2)', async () => {
    render(<ScopeSection />);
    await openScope();
    await userEvent.click(await searchScope());
    await userEvent.keyboard('{ArrowDown}');
    const highlighted = () => getList().querySelector('[data-highlighted]');
    await waitFor(() => expect(highlighted()).not.toBe(null));
    const before = highlighted();
    const levels = screen.getAllByTestId('scope--level').length;
    await userEvent.tab();
    const row = await policies();
    expect(row).toHaveFocus();
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft']) {
      await userEvent.keyboard(`{${key}}`);
      expect(highlighted()).toBe(before);
      expect(row).toHaveFocus();
      expect(scope()).toHaveAttribute('aria-expanded', 'true');
    }
    expect(screen.getAllByTestId('scope--level')).toHaveLength(levels);
  });

  it('Enter and Space toggle it and keep the highlight', async () => {
    const onValueChange = rs.fn();
    render(<ScopeSection onValueChange={onValueChange} />);
    await openScope();
    await userEvent.click(await searchScope());
    await userEvent.keyboard('{ArrowDown}');
    const highlighted = () => getList().querySelector('[data-highlighted]');
    await waitFor(() => expect(highlighted()).not.toBe(null));
    const before = highlighted();
    await userEvent.tab();
    const row = await policies();
    expect(row).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(row).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    expect(row).toHaveAttribute('aria-checked', 'false');
    expect(row).toHaveFocus();
    expect(highlighted()).toBe(before);
    expect(scope()).toHaveAttribute('aria-expanded', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a prevented click does not toggle', async () => {
    const onToggle = rs.fn();
    render(<ScopeSection onToggle={onToggle} />);
    await openScope();
    const row = await policies();
    row.addEventListener('click', event => event.preventDefault());
    await userEvent.click(row);
    expect(onToggle).not.toHaveBeenCalled();
    expect(row).toHaveAttribute('aria-checked', 'false');
  });

  it('consumer attributes land on the checkbox button', async () => {
    render(<ScopeSection />);
    await openScope();
    const row = await policies();
    expect(row.tagName).toBe('BUTTON');
    expect(row).toHaveAttribute('data-analytics-id', 'SCOPE_ORG_POLICIES');
    expect(row).toHaveAttribute('data-analytics-props', '{"scope":"org"}');
    expect(row).toHaveClass('custom-row');
  });

  it('checkPattern on the open popup', async () => {
    const { container } = render(
      <div>
        <ScopeSection />
      </div>,
    );
    await checkPattern(ofType(container.firstElementChild, Element), 'combobox', {
      act,
      exempt: ['moved DOM focus'],
    });
  });
});

describe('FilterCascade parity stories', () => {
  it('start closed, lab and FilterCascade alike', () => {
    for (const name of ['ScopeFilter', 'Picked', 'ParentPicked', 'LoadError', 'NestedDisabled']) {
      const Story = storyComponent(LabStories, name);
      const { unmount } = render(<Story />);
      const comboboxes = screen.getAllByRole('combobox');
      expect(comboboxes).toHaveLength(2);
      for (const combobox of comboboxes) expect(combobox).toHaveAttribute('aria-expanded', 'false');
      unmount();
    }
  });

  it('Picked loads the picked path on mount, so the value text names it', async () => {
    const Story = storyComponent(LabStories, 'Picked');
    render(<Story />);
    const trigger = within(screen.getByTestId('lab')).getByRole('combobox');
    await waitFor(() => expect(trigger).toHaveTextContent('checkout-api'));
  });
});

// A period select with a custom range (kernel spec §6.5, R76-R80): `Custom range` opens a level of
// two lab Inputs, committed by submit.
const WHEN = [
  {
    value: 'period',
    label: 'Period',
    children: [
      { value: 'week', label: 'Week' },
      { value: 'custom', label: 'Custom range' },
    ],
  },
  { value: 'any', label: 'Any time' },
];
type Range = { from: string; to: string };
const textField = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};
const toRange = (data: FormData): Range => ({
  from: textField(data, 'from'),
  to: textField(data, 'to'),
});
const isRange = (value: unknown): value is Range =>
  typeof value === 'object' &&
  value !== null &&
  'from' in value &&
  typeof value.from === 'string' &&
  'to' in value &&
  typeof value.to === 'string';
const formatRange = (custom: unknown) => (isRange(custom) ? `${custom.from}–${custom.to}` : '');
const renderRange = () => (
  <SelectContentLevel toValue={toRange}>
    <Input name='from' aria-label='From' />
    <Input name='to' aria-label='To' />
    <button type='submit'>Apply</button>
  </SelectContentLevel>
);

function When({
  items = WHEN,
  ...props
}: Omit<SelectProps, 'collection'> & { items?: SelectDataItem[] }) {
  const collection = createListCollection({
    items,
    isContent: item => item.value === 'custom',
  });
  return (
    <Select {...props} collection={collection} data-testid='when'>
      <SelectButton aria-label='When' />
      <SelectPositioner>
        <SelectLevels renderContent={renderRange} />
      </SelectPositioner>
    </Select>
  );
}

const when = () => screen.getByRole('combobox', { name: 'When' });
const rangeField = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
// Opens the select and the Custom range level, and fills it.
const openRange = async () => {
  act(() => when().focus());
  for (const key of ['{ArrowDown}', '{ArrowRight}', '{ArrowDown}']) {
    await userEvent.keyboard(key);
    await frame();
  }
  expect(activeText()).toBe('Custom range');
  await userEvent.keyboard('{ArrowRight}');
  await frame();
  expect(rangeField('From')).toHaveFocus();
};
const fillRange = async () => {
  await userEvent.type(rangeField('From'), '1');
  await userEvent.type(rangeField('To'), '7');
};

describe('Content level', () => {
  it('a custom range commits from two Inputs by Enter and by Apply', async () => {
    for (const valueMode of ['path', 'leaf'] as const) {
      for (const commit of ['{Enter}', 'Apply']) {
        const onValueChange = rs.fn();
        const { unmount } = render(<When valueMode={valueMode} onValueChange={onValueChange} />);
        await openRange();
        const level = screen.getByRole('dialog', { name: 'Custom range' });
        expect(level).toBe(screen.getByTestId('when--content-level'));
        expect(level.tagName).toBe('FORM');
        expect(level).toHaveAttribute('data-slot', 'select-content-level');
        expect(level).toHaveClass('w-320', 'p-8', 'gap-8');
        // The content row opens a level: it shows ›, as a branch.
        // oxlint-disable-next-line wds/no-data-slot-locator -- the chevron is a decorative icon with no test id; whether the row has it is the subject
        expect(treeitem('Custom range').querySelector('[data-slot=select-level-chevron]')).not.toBe(
          null,
        );
        await fillRange();
        if (commit === 'Apply') {
          await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
        } else await userEvent.keyboard(commit);
        await frame();
        const range = { from: '1', to: '7' };
        expect(onValueChange).toHaveBeenLastCalledWith(
          valueMode === 'path' ? ['period', 'custom', range] : range,
          expect.objectContaining({ reason: 'content-commit' }),
        );
        expect(when()).toHaveAttribute('aria-expanded', 'false');
        expect(when()).toHaveFocus();
        // No formatCustom: the content node's label.
        expect(when()).toHaveTextContent('Custom range');
        unmount();
      }
    }
  });

  it("the trigger shows formatCustom's text", async () => {
    const first = render(<When formatCustom={formatRange} />);
    await openRange();
    await fillRange();
    await userEvent.keyboard('{Enter}');
    expect(when()).toHaveTextContent('1–7');
    first.unmount();
    // Controlled, in both modes: the custom element is the value's last one (path) or the value.
    const path = render(
      <When
        valueMode='path'
        value={['period', 'custom', { from: '3', to: '9' }]}
        formatCustom={formatRange}
      />,
    );
    expect(when()).toHaveTextContent('3–9');
    path.unmount();
    render(<When value={{ from: '4', to: '5' }} formatCustom={formatRange} />);
    expect(when()).toHaveTextContent('4–5');
  });

  it('the hidden select submits the content key', async () => {
    const { container } = render(
      <form aria-label='page'>
        <When name='when' />
      </form>,
    );
    await openRange();
    await fillRange();
    await userEvent.keyboard('{Enter}');
    const form = query(container, 'form', HTMLFormElement);
    // The range form sits in the portalled popup, so the page form holds the content key only.
    expect([...new FormData(form).entries()]).toEqual([['when', 'custom']]);
  });

  it("the content level's Inputs are not wired to an enclosing Field", async () => {
    const { container } = render(
      <Field id='when-field'>
        <FieldLabel>When</FieldLabel>
        <When />
        <FieldDescription>Pick a period.</FieldDescription>
      </Field>,
    );
    await openRange();
    for (const name of ['From', 'To']) {
      expect(rangeField(name)).not.toHaveAttribute('id', 'when-field');
      expect(rangeField(name)).not.toHaveAttribute('aria-describedby');
    }
    expect(container.querySelector('select')).not.toHaveAttribute('id');
    expect(screen.getByRole('combobox', { name: 'When' })).toHaveAttribute('id', 'when-field');
  });

  it('checkPattern combobox gives 0 problems beyond the content-level exemption', async () => {
    // checkCascade opens the first content row of the top level, so the range sits there.
    const { container } = render(<When items={[{ value: 'custom', label: 'Custom range' }]} />);
    const root = ofType(container.firstElementChild, Element);
    // R80: the dialog sits beside the tree (the kernel's List), not in it as DS's (select-api #9).
    expect(await patternProblems(root, 'combobox', { act })).toEqual([]);
  });
});

// A window over 1000 items, written by hand on the kernel virtualizer (the composition API).
const THOUSAND = Array.from({ length: 1000 }, (_, i) => ({
  value: `item-${i}`,
  label: `Item ${i}`,
}));
const thousand = createListCollection({ items: THOUSAND });
/** A fixed 100px viewport with a settable scroll position, as jsdom has no layout. */
const stubScroller = (el: HTMLElement) => {
  let top = 0;
  Object.defineProperties(el, {
    clientHeight: { configurable: true, get: () => 100 },
    clientWidth: { configurable: true, get: () => 300 },
    scrollTop: {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = value;
      },
    },
    scrollTo: {
      configurable: true,
      value: (to: ScrollToOptions) => {
        top = to.top ?? top;
      },
    },
  });
};

function WindowedSelect() {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => THOUSAND.length,
    estimate: () => 20,
    overscan: 2,
  });
  const connect = (el: HTMLDivElement | null) => {
    if (el) stubScroller(el);
    return virtualizer.connect(el);
  };
  const handleHighlight = (_value: string | null, details: ListHighlightDetails) =>
    virtualizer.scrollToIndex(details.index);
  return (
    <Select collection={thousand} onHighlight={handleHighlight} data-testid='many'>
      <SelectButton />
      <SelectPositioner>
        <SelectContent viewportRef={connect} contentClassName='h-auto min-h-full'>
          <div className='relative' style={{ height: size }}>
            {items.map(row => {
              const item = defined(THOUSAND[row.index], 'row item');
              return (
                <SelectOption
                  key={row.key}
                  item={item}
                  index={row.index}
                  style={{ position: 'absolute', top: row.start }}
                >
                  <SelectOptionText>{item.label}</SelectOptionText>
                </SelectOption>
              );
            })}
          </div>
        </SelectContent>
      </SelectPositioner>
    </Select>
  );
}

function RenderFnSelect({ onItems }: { onItems: (items: SelectDataItem[]) => void }) {
  const collection = createListCollection({ items: searchSkills });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  const renderRows = ({ items: rows }: { items: SelectDataItem[] }) => {
    onItems(rows);
    return rows.map(skill => (
      <SelectOption key={skill.value} item={skill}>
        <SelectOptionText>{skill.label}</SelectOptionText>
      </SelectOption>
    ));
  };
  return (
    <Select collection={filteredCollection} data-testid='fn'>
      <SelectButton data-testid='trigger' />
      <SelectPositioner>
        <SelectHeader>
          <SelectSearchInput
            data-testid='search'
            value={searchValue}
            onValueChange={onSearchChange}
          />
        </SelectHeader>
        <SelectContent>{renderRows}</SelectContent>
      </SelectPositioner>
    </Select>
  );
}

/** A render function that always returns a window's sizer, as a hand-written window does. */
function SizerSelect() {
  const collection = createListCollection({ items: searchSkills });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  const renderWindow = ({ items: rows }: { items: SelectDataItem[] }) => (
    <div className='relative' style={{ height: rows.length * 20 }}>
      {rows.map((skill, index) => (
        <SelectOption key={skill.value} item={skill} index={index}>
          <SelectOptionText>{skill.label}</SelectOptionText>
        </SelectOption>
      ))}
    </div>
  );
  return (
    <Select collection={filteredCollection} data-testid='fn'>
      <SelectButton data-testid='trigger' />
      <SelectPositioner>
        <SelectHeader>
          <SelectSearchInput
            data-testid='search'
            value={searchValue}
            onValueChange={onSearchChange}
          />
        </SelectHeader>
        <SelectContent>{renderWindow}</SelectContent>
      </SelectPositioner>
    </Select>
  );
}

describe('The virtual list API (UI SDK composition)', () => {
  it('a window whose render function returns its sizer shows No results on an empty search', async () => {
    render(<SizerSelect />);
    const input = await openSearch();
    expect(screen.queryByText('No results')).toBe(null);
    await userEvent.type(input, 'zzzz');
    expect(await screen.findByText('No results')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('lab Select: a hand-written window over 1000 items reaches item-999 by End', async () => {
    render(<WindowedSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    const list = await findList();
    await waitFor(() => expect(list).toHaveFocus());
    expect(screen.getAllByRole('option').length).toBeLessThan(20);
    await userEvent.keyboard('{End}');
    const last = await screen.findByRole('option', { name: 'Item 999' });
    expect(list).toHaveAttribute('aria-activedescendant', last.id);
    expect(last).toHaveAttribute('aria-posinset', '1000');
    expect(last).toHaveAttribute('aria-setsize', '1000');
    expect(screen.queryByRole('option', { name: 'Item 0' })).toBe(null);
  });

  it("SelectContent's render function gets the filtered items", async () => {
    const onItems = rs.fn();
    render(<RenderFnSelect onItems={onItems} />);
    const input = await openSearch();
    expect(onItems).toHaveBeenLastCalledWith(searchSkills);
    await userEvent.type(input, 'ja');
    const names = ['Java', 'JavaScript'];
    expect(onItems.mock.lastCall?.[0].map((item: SelectDataItem) => item.label)).toEqual(names);
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(names);
  });

  it('the render function and aria-setsize follow a new collection', async () => {
    const renderRows = ({ items: rows }: { items: SelectDataItem[] }) =>
      rows.map((item, index) => (
        <SelectOption key={item.value} item={item} index={index}>
          <SelectOptionText>{item.label}</SelectOptionText>
        </SelectOption>
      ));
    const all = createListCollection({ items });
    const view = (collection: typeof all) => (
      <Select collection={collection} defaultOpen>
        <SelectButton />
        <SelectPositioner>
          <SelectContent>{renderRows}</SelectContent>
        </SelectPositioner>
      </Select>
    );
    const { rerender } = render(view(all));
    expect(await screen.findAllByRole('option')).toHaveLength(3);
    rerender(view(all.filter(text => text !== 'Angular')));
    const rows = screen.getAllByRole('option');
    expect(rows.map(row => row.textContent)).toEqual(['React', 'Vue']);
    expect(rows[0]).toHaveAttribute('aria-setsize', '2');
  });

  it('SelectOption index sets posinset and setsize', async () => {
    const collection = createListCollection({ items });
    render(
      <Select collection={collection}>
        <SelectButton />
        <SelectPositioner>
          <SelectContent>
            {items.map((item, index) => (
              <SelectOption key={item.value} item={item} index={index}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    const vue = await screen.findByRole('option', { name: 'Vue' });
    expect(vue).toHaveAttribute('aria-posinset', '2');
    expect(vue).toHaveAttribute('aria-setsize', '3');
  });

  // The lab Select's cascade runs through SelectContent, as for any other option (`--content--`).
  it('hand-written rows get the {id}--content--option test id', async () => {
    render(<WindowedSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    const first = await screen.findByRole('option', { name: 'Item 0' });
    expect(first).toHaveAttribute('data-testid', 'many--content--option');
  });

  it('onHighlight reports keyboard moves with their index', async () => {
    const onHighlight = rs.fn();
    const collection = createListCollection({ items });
    render(
      <Select collection={collection} onHighlight={onHighlight}>
        <SelectButton />
        <SelectPositioner>
          <SelectContent>
            {items.map((item, index) => (
              <SelectOption key={item.value} item={item} index={index}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    const list = await findList();
    await waitFor(() => expect(list).toHaveFocus());
    await userEvent.keyboard('{End}');
    expect(onHighlight).toHaveBeenLastCalledWith('angular', { index: 2 });
  });
});

// The turnkey window: `virtual` renders the visible rows only, as default rows.
const MANY = Array.from({ length: 10000 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Item ${i + 1}`,
}));
const many = createListCollection({ items: MANY });

function VirtualSelect({ search = false }: { search?: boolean }) {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(many);
  return (
    <Select collection={filteredCollection} virtual data-testid='big'>
      <SelectButton data-testid='trigger' />
      <SelectPositioner>
        {search && (
          <SelectHeader>
            <SelectSearchInput
              data-testid='search'
              value={searchValue}
              onValueChange={onSearchChange}
            />
          </SelectHeader>
        )}
        <SelectContent />
      </SelectPositioner>
    </Select>
  );
}

// 1000 groups; the first opens a level of 1000 rows.
const GROUPS: SelectDataItem[] = Array.from({ length: 1000 }, (_, i) => ({
  value: `group-${i}`,
  label: `Group ${i}`,
  children:
    i === 0
      ? Array.from({ length: 1000 }, (_, j) => ({ value: `row-${j}`, label: `Row ${j}` }))
      : undefined,
}));
const groups = createListCollection({ items: GROUPS });

function VirtualNested() {
  return (
    <Select data-testid='group' collection={groups} virtual>
      <SelectButton aria-label='Group' />
      <SelectPositioner>
        <SelectLevels />
      </SelectPositioner>
    </Select>
  );
}

const activeOption = () => {
  const id = getList().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
};

describe('The virtual prop (turnkey window)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('Select virtual renders fewer than 30 of 10000 options, with aria-setsize 10000', async () => {
    render(<VirtualSelect />);
    await userEvent.click(screen.getByTestId('trigger'));
    const options = await screen.findAllByRole('option');
    expect(options.length).toBeLessThan(30);
    expect(options[0]).toHaveAttribute('aria-setsize', '10000');
    expect(options[0]).toHaveAttribute('aria-posinset', '1');
  });

  it('Select virtual: 50 ArrowDowns highlight Item 50 with posinset 50, and the idref names it', async () => {
    render(<VirtualSelect />);
    await userEvent.click(screen.getByTestId('trigger'));
    const list = await findList();
    await waitFor(() => expect(list).toHaveFocus());
    await userEvent.keyboard('{ArrowDown>50/}');
    const item = await screen.findByRole('option', { name: 'Item 50' });
    expect(item).toHaveAttribute('data-highlighted');
    expect(item).toHaveAttribute('aria-posinset', '50');
    await waitFor(() => expect(list).toHaveAttribute('aria-activedescendant', item.id));
    expect(screen.queryByRole('option', { name: 'Item 1' })).toBe(null);
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
  });

  it('Select virtual with search: filtering to 9999 gives setsize 1', async () => {
    render(<VirtualSelect search />);
    await userEvent.click(screen.getByTestId('trigger'));
    const input = within(await screen.findByTestId('search')).getByRole('textbox');
    await userEvent.type(input, '9999');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    const only = screen.getByRole('option', { name: 'Item 9999' });
    expect(only).toHaveAttribute('aria-setsize', '1');
    expect(only).toHaveAttribute('aria-posinset', '1');
  });

  it('Select virtual nested: each panel windows its level, and End in a 1000-row level reaches the last row', async () => {
    render(<VirtualNested />);
    act(() => screen.getByRole('combobox', { name: 'Group' }).focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    expect(screen.getAllByRole('treeitem').length).toBeLessThan(30);
    await userEvent.keyboard('{ArrowRight}');
    await frame();
    const rows = () =>
      screen.getAllByRole('treeitem').filter(row => row.textContent?.startsWith('Row'));
    expect(rows().length).toBeGreaterThan(0);
    expect(rows().length).toBeLessThan(30);
    await userEvent.keyboard('{End}');
    const last = await screen.findByRole('treeitem', { name: 'Row 999' });
    expect(last).toHaveAttribute('aria-posinset', '1000');
    await waitFor(() => expect(activeOption()).toBe(last));
  });

  it('a nested level keeps its opener rendered while its panel scrolls', async () => {
    render(<VirtualNested />);
    act(() => screen.getByRole('combobox', { name: 'Group' }).focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    await userEvent.keyboard('{ArrowRight}');
    await frame();
    const groupRow = screen.getByRole('treeitem', { name: 'Group 0' });
    const panel = defined(
      screen.getAllByTestId('group--level').find(level => level.contains(groupRow)),
    );
    act(() => scrollTo(panel, 20000));
    expect(screen.queryByRole('treeitem', { name: 'Group 1' })).toBe(null);
    const opener = screen.getByRole('treeitem', { name: 'Group 0' });
    expect(opener).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(activeOption()).toBe(screen.getByRole('treeitem', { name: 'Group 0' })),
    );
  });

  it('Select virtual with SelectContent children warns and renders them', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const collection = createListCollection({ items });
      render(
        <Select collection={collection} virtual>
          <SelectButton />
          <SelectPositioner>
            <SelectContent>
              {items.map(item => (
                <SelectOption key={item.value} item={item}>
                  <SelectOptionText>{item.label}</SelectOptionText>
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(await screen.findAllByRole('option')).toHaveLength(items.length);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('virtual'));
    } finally {
      warn.mockRestore();
    }
  });

  it('turnkey rows carry the consumer data-testid cascade', async () => {
    render(<VirtualSelect />);
    await userEvent.click(screen.getByTestId('trigger'));
    const first = await screen.findByRole('option', { name: 'Item 1' });
    expect(first).toHaveAttribute('data-testid', 'big--content--option');
    expect(within(first).getByTestId('big--content--option-indicator')).toBeInTheDocument();
  });

  it('the non-virtual components render the same DOM as before', async () => {
    const Basic = storyComponent(LabStories, 'Basic');
    render(<Basic />);
    await userEvent.click(within(screen.getByTestId('lab')).getByRole('combobox'));
    // The popup around the list (the kernel's List since select-api #9).
    const popup = (await findList()).closest('[data-state]');
    // useId's counter runs across the file, so ids are normalized.
    expect(popup?.outerHTML.replace(/_r_[\da-z]+_/g, 'ID')).toMatchSnapshot();
  });
});

describe('The virtualized stories', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('start closed and window 10000 options when open', async () => {
    for (const name of ['Virtualized', 'VirtualizedSearch', 'VirtualizedComposition']) {
      const Story = storyComponent(LabStories, name);
      const { unmount } = render(<Story />);
      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(trigger);
      const options = await screen.findAllByRole('option');
      expect(options.length).toBeLessThan(30);
      expect(options[0]).toHaveAttribute('aria-setsize', '10000');
      unmount();
    }
  });

  it('VirtualizedNested windows each level', async () => {
    const Story = storyComponent(LabStories, 'VirtualizedNested');
    render(<Story />);
    act(() => screen.getByRole('combobox').focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    await userEvent.keyboard('{ArrowRight}');
    await frame();
    const rows = screen.getAllByRole('treeitem');
    expect(rows.length).toBeLessThan(60);
    expect(screen.getByRole('treeitem', { name: 'Item 1' })).toBeInTheDocument();
  });
});

// Paged loading (step 8, R103/R108): status rows after the last row, in FilterCascadeLevel's look.
const PAGE = Array.from({ length: 4 }, (_, i) => ({ value: `p-${i}`, label: `Page item ${i}` }));
const pageOptions = ({ items: shown }: { items: SelectDataItem[] }) =>
  shown.map((item, index) => (
    <SelectOption key={item.value} item={item} index={index}>
      <SelectOptionText>{item.label}</SelectOptionText>
    </SelectOption>
  ));

function PagedSelect({
  list = PAGE,
  virtual,
  ...props
}: Partial<SelectProps> & { list?: SelectDataItem[] }) {
  return (
    <Select
      collection={createListCollection({ items: list })}
      virtual={virtual}
      data-testid='paged'
      {...props}
    >
      <SelectButton data-testid='trigger' />
      <SelectPositioner>
        {virtual ? <SelectContent /> : <SelectContent>{pageOptions}</SelectContent>}
      </SelectPositioner>
    </Select>
  );
}

function PagedLevels(props: Partial<SelectProps<Scope, false, 'path'>>) {
  return (
    <Select
      collection={scopes}
      valueMode='path'
      loadChildren={loadApps}
      parentLabel='Deployment level'
      data-testid='scope'
      {...props}
    >
      <SelectButton aria-label='Scope' />
      <SelectPositioner>
        <SelectLevels />
      </SelectPositioner>
    </Select>
  );
}

// The classes of an element and its descendants, each sorted: what draws it.
const looks = (el: Element): string[] =>
  [el, ...el.querySelectorAll('*')].map(node => [...node.classList].sort().join(' '));

describe('Paging (onLoadMore, status)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('loading: three outline rows after the last option, none of them an option', async () => {
    render(<PagedSelect status='loading' onLoadMore={rs.fn()} />);
    await userEvent.click(screen.getByTestId('trigger'));
    const loading = await screen.findByTestId('paged--loading-more');
    expect(loading).toHaveAttribute('data-slot', 'select-loading-more');
    expect(loading.children).toHaveLength(3);
    expect(within(loading).queryAllByRole('option')).toEqual([]);
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(4);
    expect(options[0]).toHaveAttribute('aria-setsize', '4');
    // After the listbox, outside it: a listbox holds only options (select-api #9).
    expect(loading.previousElementSibling).toBe(getList());
    expect(getList().lastElementChild).toBe(options.at(-1));
    expect(getList()).toHaveAttribute('aria-busy', 'true');
  });

  it('error: Couldn’t load and a Retry that asks for the page again', async () => {
    const onLoadMore = rs.fn();
    render(<PagedSelect status='error' onLoadMore={onLoadMore} />);
    await userEvent.click(screen.getByTestId('trigger'));
    const row = await screen.findByTestId('paged--load-error');
    expect(row).toHaveAttribute('data-slot', 'select-load-error');
    expect(row).toHaveTextContent('Couldn’t load');
    const retry = within(row).getByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('data-testid', 'paged--load-more-retry');
    expect(retry).toHaveAttribute('type', 'button');
    await userEvent.click(retry);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('hides the empty state while loading', async () => {
    const { rerender } = render(<PagedSelect list={[]} status='loading' />);
    await userEvent.click(screen.getByTestId('trigger'));
    expect(await screen.findByTestId('paged--loading-more')).toBeInTheDocument();
    expect(screen.queryByText('No results')).toBe(null);
    rerender(<PagedSelect list={[]} status='idle' />);
    expect(await screen.findByText('No results')).toBeInTheDocument();
    expect(screen.queryByTestId('paged--loading-more')).toBe(null);
  });

  it('with virtual, the rows come after the sizer', async () => {
    render(<PagedSelect list={MANY} virtual status='loading' onLoadMore={rs.fn()} />);
    await userEvent.click(screen.getByTestId('trigger'));
    const loading = await screen.findByTestId('paged--loading-more');
    expect(loading.previousElementSibling).toBe(getList());
    expect(getList().lastElementChild).toHaveAttribute('data-slot', 'virtual-sizer');
  });

  it('marks the flat viewport, and its scroll to the end asks once (R103)', async () => {
    const onLoadMore = rs.fn();
    render(<PagedSelect onLoadMore={onLoadMore} />);
    await userEvent.click(screen.getByTestId('trigger'));
    const viewport = await screen.findByTestId('paged--content--viewport');
    expect(viewport).toHaveAttribute('data-load-more');
    rs.spyOn(viewport, 'scrollHeight', 'get').mockReturnValue(400);
    act(() => scrollTo(viewport, 270));
    act(() => scrollTo(viewport, 280));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('nested: the top panel pages and shows the rows; a deeper panel does not', async () => {
    const onLoadMore = rs.fn();
    render(<PagedLevels status='loading' onLoadMore={onLoadMore} />);
    await openScope();
    await userEvent.hover(await screen.findByText('Bravo'));
    expect(await screen.findByText('Bravo checkout')).toBeInTheDocument();
    const panels = queryAll(document, '[data-slot=select-level-panel]', HTMLElement);
    expect(panels).toHaveLength(2);
    const [top, deep] = [defined(panels[0]), defined(panels[1])];
    expect(top).toHaveAttribute('data-load-more');
    expect(deep).not.toHaveAttribute('data-load-more');
    const loading = screen.getByTestId('scope--loading-more');
    expect(top).toContainElement(loading);
    const last = within(top).getAllByRole('treeitem').at(-1);
    expect(last).toHaveTextContent('Hotel');
    expect(loading.previousElementSibling).toBe(last);
    onLoadMore.mockClear();
    rs.spyOn(deep, 'scrollHeight', 'get').mockReturnValue(400);
    act(() => scrollTo(deep, 300));
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('nested: a failed page shows the error row with Retry in the top panel', async () => {
    const onLoadMore = rs.fn();
    render(<PagedLevels status='error' onLoadMore={onLoadMore} />);
    await openScope();
    const row = await screen.findByTestId('scope--load-error');
    expect(
      screen.getAllByTestId('scope--level').find(level => level.contains(row)),
    ).toHaveAttribute('data-load-more');
    // Its own id: a lazy level's error row keeps `--retry`.
    expect(within(row).getByRole('button', { name: 'Retry' })).toHaveAttribute(
      'data-testid',
      'scope--load-more-retry',
    );
    onLoadMore.mockClear();
    await userEvent.click(within(row).getByRole('button', { name: 'Retry' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('the rows look as FilterCascadeLevel’s loading and error rows', async () => {
    const fcScopes = createFilterCascadeCollection(deployments, {
      getValue: item => item.value,
      getLabel: item => item.label,
      hasChildren: () => true,
    });
    const fc = (loadChildren: () => Promise<Scope[]>) => (
      <FilterCascade label='Scope' collection={fcScopes} loadChildren={loadChildren}>
        <FilterCascadeTrigger />
        <FilterCascadeContent>
          <FilterCascadeLevels />
        </FilterCascadeContent>
      </FilterCascade>
    );
    const fcRows = async (loadChildren: () => Promise<Scope[]>) => {
      const view = render(fc(loadChildren));
      await userEvent.click(screen.getByRole('combobox', { name: 'Scope' }));
      await userEvent.hover(await screen.findByText('Bravo'));
      return view;
    };
    let view = await fcRows(never);
    const fcLoading = looks(query(document, '[data-slot=filter-cascade-level-loading]', Element));
    view.unmount();
    view = await fcRows(() => Promise.reject(new Error('down')));
    const fcError = looks(
      ofType((await screen.findByRole('button', { name: 'Retry' })).parentElement, Element),
    );
    view.unmount();

    view = render(<PagedSelect status='loading' />);
    await userEvent.click(screen.getByTestId('trigger'));
    expect(looks(await screen.findByTestId('paged--loading-more'))).toEqual(fcLoading);
    view.unmount();
    render(<PagedSelect status='error' />);
    await userEvent.click(screen.getByTestId('trigger'));
    expect(looks(await screen.findByTestId('paged--load-error'))).toEqual(fcError);
  });

  it('without the props: no marker, no rows, no aria-busy', async () => {
    render(<PagedSelect />);
    await userEvent.click(screen.getByTestId('trigger'));
    await screen.findAllByRole('option');
    expect(document.querySelector('[data-load-more]')).toBe(null);
    expect(screen.queryByTestId('paged--loading-more')).toBe(null);
    expect(getList()).not.toHaveAttribute('aria-busy');
  });
});

describe('The InfiniteScroll story', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('starts closed, loads 50 a page, and End asks for the next', async () => {
    // A story with state: `renderStory` calls it as a hook, so React Compiler keeps its hooks.
    renderStory(LabStories.InfiniteScroll);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    expect(screen.getByTestId('select--loading-more')).toBeInTheDocument();
    const first = await screen.findByRole('option', { name: 'Item 1' }, { timeout: 2000 });
    expect(first).toHaveAttribute('aria-setsize', '50');
    expect(screen.queryByTestId('select--loading-more')).toBe(null);
    await userEvent.keyboard('{End}');
    expect(await screen.findByTestId('select--loading-more')).toBeInTheDocument();
    await waitFor(
      () => expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '100'),
      { timeout: 2000 },
    );
    // The page lands with the highlight still on the old last row.
    expect(screen.getByRole('option', { name: 'Item 50' })).toHaveAttribute('data-highlighted');
  });
});

describe('Server search (useSelectSearch filter: false)', () => {
  it('a nested query is not filtered again by the kernel pathSearch (R106)', async () => {
    // Three regions, below the nested threshold of 8: the field still renders.
    render(<Nested search filter={false} />);
    await userEvent.click(region());
    await frame();
    await userEvent.type(screen.getByRole('textbox'), 'frank');
    // The server's answer (here: every region) stays the top level, branches and all; no flat
    // path list of matches.
    expect(screen.getAllByRole('treeitem').map(row => row.textContent)).toEqual([
      'Europe',
      'United States',
      'Singapore',
    ]);
    expect(screen.queryByRole('option')).toBe(null);
  });
});

describe('The AsyncSearch story', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('starts closed; typing asks the server, shows busy, lands its results and pages them', async () => {
    // A story with state: `renderStory` calls it as a hook, so React Compiler keeps its hooks.
    renderStory(LabStories.AsyncSearch);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    await screen.findByRole('option', { name: 'Item 1' }, { timeout: 2000 });

    await userEvent.type(screen.getByRole('textbox'), '5000');
    expect(getList()).toHaveAttribute('aria-busy', 'true');
    // Only the latest answer lands: one match, as the server sent it.
    await waitFor(
      () =>
        expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual([
          'Item 5000',
        ]),
      { timeout: 2000 },
    );
    expect(getList()).not.toHaveAttribute('aria-busy');

    // A broad query pages: PageDown (End stays with the field) to the 50th match asks for the next.
    await userEvent.clear(screen.getByRole('textbox'));
    await userEvent.type(screen.getByRole('textbox'), '1');
    await waitFor(
      () => expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '50'),
      { timeout: 2000 },
    );
    await userEvent.keyboard('{PageDown}');
    await waitFor(
      () => expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '100'),
      { timeout: 2000 },
    );
  });
});

// Find in page (step 8, R114): the flat window's labels go through the slots; Ctrl+F only sees an
// open list.
describe('Find in page (virtual.findable)', () => {
  let restore: () => void;
  let unstub: () => void;
  beforeEach(() => {
    restore = stubScrollers();
    unstub = stubFindInPage();
  });
  afterEach(() => {
    unstub();
    restore();
  });

  it('each label is one Text node, and the rows read their label', async () => {
    render(
      <Select collection={many} virtual={{ findable: true }} data-testid='big'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent />
        </SelectPositioner>
      </Select>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    const list = await findList();
    await waitFor(() => expect(list.querySelectorAll('[data-findable-layer]')).toHaveLength(2));
    expect(screen.getByRole('option', { name: 'Item 3' })).toHaveTextContent(/^Item 3$/);
    for (const text of ['Item 1', 'Item 3', 'Item 5000', 'Item 10000']) {
      expect(textNodes(list, text), text).toHaveLength(1);
    }
  });
});

describe('Logical parent close (step 10, R149)', () => {
  it('closes with parent-close when its kernel dialog-preset parent layer is removed', async () => {
    const { layer, wrap } = parentLayer();
    const onOpenChange = rs.fn();
    render(
      wrap(
        <Select
          collection={createListCollection({ items })}
          defaultOpen
          onOpenChange={onOpenChange}
        >
          <SelectButton aria-label='Framework' />
          <SelectPositioner>
            <SelectContent>
              {items.map(item => (
                <SelectOption key={item.value} item={item}>
                  <SelectOptionText>{item.label}</SelectOptionText>
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>,
      ),
    );
    await waitFor(() => expect(getList()).toBeInTheDocument());
    act(() => layer.remove());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});

describe('Highlight reasons (R221)', () => {
  const HighlightFixture = (props: Pick<SelectProps, 'onHighlightChange'>) => {
    const collection = createListCollection({ items });
    return (
      <Select
        collection={collection}
        defaultValue='vue'
        onHighlightChange={props.onHighlightChange}
        data-testid='select'
      >
        <SelectButton aria-label='Framework' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>
    );
  };

  it('a pointer open highlights the selected option with trigger-press; closing clears it with close', async () => {
    const onHighlightChange = rs.fn();
    render(<HighlightFixture onHighlightChange={onHighlightChange} />);
    await userEvent.click(screen.getByTestId('select--button'));
    await frame();
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    await userEvent.keyboard('{Escape}');
    expect(queryList()).toBe(null);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'close' }),
    );
  });

  it('a branch row click in a cascade highlights it with pointer', async () => {
    const onHighlightChange = rs.fn();
    render(<Nested onHighlightChange={onHighlightChange} />);
    await userEvent.click(region());
    await frame();
    // A touch press: no hover highlighted the row first.
    fireEvent.click(treeitem('United States'));
    expect(activeText()).toBe('United States');
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'us',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });
});

describe('select-api', () => {
  it('the unkeyed details name and SelectButton as are gone; onHighlight and loadChildren details are named', () => {
    // SelectChangeDetails → SelectValueChangeDetails / SelectOpenChangeDetails: the index names
    // every export, and not this one.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bSelectChangeDetails\b/,
    );
    type Pins = [
      // The freed name is the onHighlight details (R214).
      Equals<SelectHighlightDetails, ListHighlightDetails>,
      Equals<
        SelectProps['onHighlight'],
        ((value: string | null, details: SelectHighlightDetails) => void) | undefined
      >,
      Equals<Parameters<NonNullable<SelectProps['loadChildren']>>[2], SelectLoadChildrenDetails>,
      Equals<SelectLoadChildrenDetails, { signal: AbortSignal }>,
      Equals<Extract<keyof Lab.SelectButtonProps, 'as'>, never>,
      // X7: every part has a Props type.
      Equals<Lab.SelectButtonTagValueProps, ComponentProps<typeof Lab.SelectButtonTagValue>>,
      Equals<Lab.SelectContentProps, ComponentProps<typeof SelectContent>>,
      Equals<Lab.SelectGroupProps, ComponentProps<typeof SelectGroup>>,
      Equals<Lab.SelectGroupLabelProps, ComponentProps<typeof SelectGroupLabel>>,
      Equals<Lab.SelectHeaderProps, ComponentProps<typeof SelectHeader>>,
      Equals<Lab.SelectOptionDescriptionProps, ComponentProps<typeof Lab.SelectOptionDescription>>,
      Equals<Lab.SelectOptionIndicatorProps, ComponentProps<typeof SelectOptionIndicator>>,
      Equals<Lab.SelectOptionTextProps, ComponentProps<typeof SelectOptionText>>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    // `as` removed (DS Button's polymorphism; §8, R223).
    const asGone: HasKey<ComponentProps<typeof SelectButton>, 'as'> = false;
    expect(asGone).toBe(false);
  });

  type FixtureProps = Pick<
    SelectProps<SelectDataItem, false, 'leaf'>,
    | 'defaultValue'
    | 'onValueChange'
    | 'onOpenChange'
    | 'highlightedValue'
    | 'defaultHighlightedValue'
    | 'onHighlightChange'
  > & { apply?: boolean };
  const Fixture = ({ apply, ...props }: FixtureProps) => {
    const collection = createListCollection({ items });
    return (
      <Select collection={collection} name='framework' data-testid='select' {...props}>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent>
            {items.map(item => (
              <SelectOption key={item.value} item={item} data-testid={`option-${item.value}`}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
            <SelectClearTrigger data-testid='clear'>Clear</SelectClearTrigger>
          </SelectContent>
          {apply && (
            <SelectFooter>
              <SelectCancel data-testid='cancel' />
              <SelectApply data-testid='apply' />
            </SelectFooter>
          )}
        </SelectPositioner>
      </Select>
    );
  };

  it('highlightedValue={null} is controlled: the parent keeps nothing highlighted (R206)', async () => {
    const onHighlightChange = rs.fn();
    render(<Fixture highlightedValue={null} onHighlightChange={onHighlightChange} />);
    await userEvent.click(screen.getByTestId('trigger'));
    await frame();
    await userEvent.hover(screen.getByTestId('option-vue'));
    expect(onHighlightChange).toHaveBeenCalledWith(
      'vue',
      expect.objectContaining({ reason: 'item-hover' }),
    );
    for (const value of ['react', 'vue', 'angular']) {
      expect(screen.getByTestId(`option-${value}`)).not.toHaveAttribute('data-highlighted');
    }
  });

  it('defaultHighlightedValue opens with that option highlighted (R206)', async () => {
    render(<Fixture defaultHighlightedValue='angular' />);
    await userEvent.click(screen.getByTestId('trigger'));
    await frame();
    expect(screen.getByTestId('option-angular')).toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('option-react')).not.toHaveAttribute('data-highlighted');
  });

  it('an uncontrolled highlight still follows the pointer (R206)', async () => {
    render(<Fixture />);
    await userEvent.click(screen.getByTestId('trigger'));
    await frame();
    await userEvent.hover(screen.getByTestId('option-vue'));
    expect(screen.getByTestId('option-vue')).toHaveAttribute('data-highlighted');
  });

  it('value reasons: item press, clear trigger and form reset', async () => {
    const onValueChange = rs.fn();
    render(
      <form data-testid='form'>
        <Fixture defaultValue='react' onValueChange={onValueChange} />
      </form>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(screen.getByTestId('option-vue'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }),
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(screen.getByTestId('clear'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'clear-press', event: expect.any(Event) }),
    );
    act(() => byTestId('form', HTMLFormElement).reset());
    expect(onValueChange).toHaveBeenLastCalledWith(
      'react',
      expect.objectContaining({ reason: 'reset', event: expect.any(Event) }),
    );
  });

  it('value reason: ArrowRight on a closed single trigger is list-navigation', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='react' onValueChange={onValueChange} />);
    screen.getByTestId('trigger').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
  });

  it('Apply with a changed draft reports action on both callbacks', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <Fixture
        apply
        defaultValue='react'
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await userEvent.click(screen.getByTestId('option-vue'));
    await userEvent.click(screen.getByTestId('apply'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'vue',
      expect.objectContaining({ reason: 'action' }),
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'action' }),
    );
  });

  it.each(['apply', 'cancel'])(
    '%s with nothing changed reports only onOpenChange(false, action)',
    async button => {
      const onValueChange = rs.fn();
      const onOpenChange = rs.fn();
      render(
        <Fixture
          apply
          defaultValue='react'
          onValueChange={onValueChange}
          onOpenChange={onOpenChange}
        />,
      );
      await userEvent.click(screen.getByTestId('trigger'));
      await userEvent.click(screen.getByTestId(button));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: 'action' }),
      );
      expect(screen.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
    },
  );
});

// R205: SelectSearchInput reports `onValueChange(value, details)` like every lab value; the reason
// says what the dropped `onClear` said. SelectCheckboxItem's toggle carries kernel-shaped details.
describe('SelectSearchInput and SelectCheckboxItem details (select-api #4)', () => {
  const renderSearch = (onValueChange: SelectSearchInputProps['onValueChange'], value = '') => {
    const collection = createListCollection({ items });
    return render(
      <Select collection={collection} defaultOpen data-testid='select'>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput value={value} onValueChange={onValueChange} data-testid='search' />
          </SelectHeader>
          <SelectContent />
        </SelectPositioner>
      </Select>,
    );
  };

  it('typing reports the text with input-change', async () => {
    const onValueChange = rs.fn();
    renderSearch(onValueChange, 'a');
    const input = within(await screen.findByTestId('search')).getByRole('textbox');
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      'ab',
      expect.objectContaining({ reason: 'input-change' }),
    );
    expect(onValueChange.mock.calls[0]?.[1].event).toBeInstanceOf(Event);
  });

  it('the clear button reports an empty value once with clear-press', async () => {
    const onValueChange = rs.fn();
    renderSearch(onValueChange, 'ab');
    const group = await screen.findByTestId('search');
    await userEvent.click(within(group).getByRole('button', { name: 'Clear' }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ reason: 'clear-press' }),
    );
  });

  it('a checkbox item click reports the next checked state with press', async () => {
    const onCheckedChange = rs.fn();
    render(
      <SelectCheckboxItem checked={false} onCheckedChange={onCheckedChange} data-testid='row'>
        Row
      </SelectCheckboxItem>,
    );
    await userEvent.click(screen.getByTestId('row'));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'press' }),
    );
  });

  it('pins the types: onChange and onClear are gone, useSelectSearch plugs in (R205)', () => {
    type Pins = [
      Equals<SelectSearchInputValueChangeReason, 'input-change' | 'clear-press'>,
      Equals<
        SelectSearchInputValueChangeDetails,
        ChangeDetails<SelectSearchInputValueChangeReason>
      >,
      Equals<
        SelectSearchInputProps['onValueChange'],
        ((value: string, details: SelectSearchInputValueChangeDetails) => void) | undefined
      >,
      Equals<Extract<keyof SelectSearchInputProps, 'onChange' | 'onClear'>, never>,
      Equals<SelectCheckboxItemCheckedChangeReason, 'press'>,
      Equals<
        SelectCheckboxItemCheckedChangeDetails,
        ChangeDetails<SelectCheckboxItemCheckedChangeReason>
      >,
      Equals<
        SelectCheckboxItemProps['onCheckedChange'],
        ((checked: boolean, details: SelectCheckboxItemCheckedChangeDetails) => void) | undefined
      >,
    ];
    const pins: Pins = [true, true, true, true, true, true, true];
    expect(pins).toHaveLength(7);

    const { result } = renderHook(() => useSelectSearch(createListCollection({ items })));
    const props: SelectSearchInputProps = {
      value: result.current.searchValue,
      onValueChange: result.current.onSearchChange,
    };
    expect(props.onValueChange).toBe(result.current.onSearchChange);

    // `onChange` is now `onValueChange`; `onClear` is gone: `details.reason === 'clear-press'`
    // (select-api #4).
    const gone: [
      HasKey<SelectSearchInputProps, 'onChange'>,
      HasKey<SelectSearchInputProps, 'onClear'>,
    ] = [false, false];
    expect(gone).toEqual([false, false]);
  });
});

// SelectFilterButton: the 36px filter pill on any Select, the form picked from the Select's value.
describe('SelectFilterButton', () => {
  const tree = createListCollection<SelectDataItem>({
    items: [
      {
        value: 'eu',
        label: 'Europe',
        leading: <span data-testid='eu-dot' />,
        children: [{ value: 'fra', label: 'Frankfurt' }],
      },
    ],
  });
  const types = createListCollection({
    items: [
      { value: 'lua', label: 'Lua' },
      { value: 'js', label: 'JavaScript' },
    ],
  });

  it('a path reads «Name · a › b» with the items’ icons, a tooltip, and clears by ✕', async () => {
    const onValueChange = rs.fn();
    render(
      <Select
        collection={tree}
        valueMode='path'
        defaultValue={['eu', 'fra']}
        onValueChange={onValueChange}
        data-testid='region'
      >
        <SelectFilterButton label='Region' />
      </Select>,
    );
    const trigger = screen.getByTestId('region--trigger');
    expect(trigger).toHaveAccessibleName('Region, Europe › Frankfurt');
    expect(screen.getByTestId('region--control')).toHaveAttribute(
      'data-slot',
      'select-filter-button',
    );
    expect(screen.getByTestId('eu-dot')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('region--clear'));
    expect(onValueChange).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ reason: 'clear-press' }),
    );
    expect(screen.queryByTestId('region--clear')).not.toBeInTheDocument();
    expect(screen.getByTestId('region--trigger')).toHaveAccessibleName('Region');
    expect(screen.getByTestId('region--trigger')).toHaveFocus();
  });

  it('multiple reads «Name», «Name • value», «Name • N»; Backspace clears to the trigger', async () => {
    render(
      <Select collection={types} multiple defaultValue={['lua']} data-testid='type'>
        <SelectFilterButton label='Type'>
          <SelectFilterClear data-analytics-id='TYPE_CLEAR' />
        </SelectFilterButton>
      </Select>,
    );
    const trigger = screen.getByTestId('type--trigger');
    expect(trigger).toHaveAccessibleName('Type, Lua');
    expect(trigger).toHaveTextContent('Type•Lua');
    expect(screen.getByTestId('type--clear')).toHaveAttribute('data-analytics-id', 'TYPE_CLEAR');
    expect(screen.getByTestId('type--clear')).toHaveAccessibleName('Clear Type');
    act(() => trigger.focus());
    await userEvent.keyboard('{Backspace}');
    expect(screen.getByTestId('type--trigger')).toHaveAccessibleName('Type');
    expect(screen.queryByTestId('type--clear')).not.toBeInTheDocument();
    expect(screen.getByTestId('type--trigger')).toHaveFocus();
  });

  it('multiple with several values reads the count', () => {
    render(
      <Select collection={types} multiple defaultValue={['lua', 'js']} data-testid='type'>
        <SelectFilterButton label='Type' />
      </Select>,
    );
    const trigger = screen.getByTestId('type--trigger');
    expect(trigger).toHaveAccessibleName('Type, 2 selected: Lua, JavaScript');
    expect(trigger).toHaveTextContent('Type•2');
  });

  it('single reads «All» while unset, then the value with its icon, and has no ✕', () => {
    const { rerender } = render(
      <Select collection={tree} value={null} data-testid='region'>
        <SelectFilterButton label='Region' allLabel='All regions' />
      </Select>,
    );
    expect(screen.getByTestId('region--trigger')).toHaveTextContent('All regions');
    rerender(
      <Select collection={tree} value='eu' data-testid='region'>
        <SelectFilterButton label='Region' allLabel='All regions' />
      </Select>,
    );
    expect(screen.getByTestId('region--trigger')).toHaveAccessibleName('Region, Europe');
    expect(screen.getByTestId('eu-dot')).toBeInTheDocument();
    expect(screen.queryByTestId('region--clear')).not.toBeInTheDocument();
  });
});
