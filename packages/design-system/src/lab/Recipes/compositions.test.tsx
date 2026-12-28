// The recipe compositions (L3-04): MCP serves their source as examples, so each must work and be
// one an app could paste.

import type { ReactElement } from 'react';

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  type FilterField,
  filterCodec,
  filterToken,
  setAnnouncer,
  type TriggerDefinition,
} from '@wallarm-org/behaviors';
import { checkComponent, formatReport, keys, settle } from '@wallarm-org/behaviors/testing';

import { defined, ofType } from '../testing/dom';
import { labStory } from '../testing/labStory';
import { scrollTo, stubScrollers } from '../testing/stubScrollers';
import {
  AttackLogAttack,
  AttackLogHeader,
  AttackLogIp,
  AttackLogLatest,
  AttackLogPath,
  AttackLog as AttackLogRoot,
  AttackLogRow,
  AttackLogStatus,
  AttackLogTime,
  AttackLogTitle,
  AttackLogViewport,
} from './AttackLog';
import { AttackLog as AttackLogStory } from './AttackLog/AttackLog.stories';
import { DataTable as DataTableStory } from './DataTable/DataTable.stories';
import {
  FilterBuilderEditor,
  FilterBuilderLabel,
  FilterBuilderMenu,
  FilterBuilderMenuEmpty,
  FilterBuilderMenuList,
  FilterBuilderQuery,
  FilterBuilder as FilterBuilderRoot,
  FilterBuilderToken,
  FilterBuilderTokenRemove,
} from './FilterBuilder';
import { FilterBuilder as FilterBuilderStory } from './FilterBuilder/FilterBuilder.stories';
import {
  IncidentTimelineBar,
  IncidentTimelineBars,
  IncidentTimelineBrush,
  IncidentTimelineCount,
  IncidentTimelineHeader,
  IncidentTimelineItem,
  IncidentTimelineItemTitle,
  IncidentTimelineList,
  IncidentTimeline as IncidentTimelineRoot,
  IncidentTimelineScale,
  IncidentTimelineSeverity,
  IncidentTimelineThumb,
  IncidentTimelineThumbs,
  IncidentTimelineTime,
  IncidentTimelineTitle,
} from './IncidentTimeline';
import { IncidentTimeline as IncidentTimelineStory } from './IncidentTimeline/IncidentTimeline.stories';
import {
  RuleTableCell,
  RuleTableColumnHeader,
  RuleTable as RuleTableGrid,
  RuleTableHead,
  RuleTableRow,
} from './RuleTable';
import { RuleTable as RuleTableStory } from './RuleTable/RuleTable.stories';

// `labStory` renders a story with its hooks (the recipe stories have no DS half or decorators).
const AttackLog = labStory(AttackLogStory);
const FilterBuilder = labStory(FilterBuilderStory);
const IncidentTimeline = labStory(IncidentTimelineStory);
const RuleTable = labStory(RuleTableStory);
const DataTable = labStory(DataTableStory);
const stories: Record<string, ReactElement> = {
  AttackLog,
  DataTable,
  FilterBuilder,
  IncidentTimeline,
  RuleTable,
};

Element.prototype.getAnimations ??= () => [];

describe('AttackLog', () => {
  // jsdom has no layout: the log's height is what the virtualizer gives its rows' box.
  const contentHeight = (el: Element) =>
    Number.parseFloat(
      (el.firstElementChild instanceof HTMLElement
        ? el.firstElementChild.style.getPropertyValue('--log-height')
        : '') || '0',
    );
  let restore: () => void;
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const unstub = stubScrollers();
    const height = rs.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: Element,
    ) {
      return contentHeight(this);
    });
    restore = () => {
      height.mockRestore();
      unstub();
    };
  });
  afterEach(() => {
    restore();
    rs.useRealTimers();
  });

  const log = () => screen.getByTestId('attack-log--scroller');
  const lastRow = () => Number(within(log()).getAllByRole('listitem').at(-1)?.ariaPosInSet);
  const bottom = () => log().scrollHeight - log().clientHeight;
  const nextEvent = async () => {
    await act(async () => rs.advanceTimersByTime(1000));
    // A browser reports the scroll the log made itself.
    act(() => {
      log().dispatchEvent(new Event('scroll'));
    });
  };

  it('new events follow the bottom until the person scrolls up, then a button returns there', async () => {
    render(AttackLog);
    act(() => {
      log().dispatchEvent(new Event('scroll'));
    });
    expect(log().scrollTop).toBe(bottom());
    expect(lastRow()).toBe(10_000);
    expect(within(log()).getAllByRole('listitem').length).toBeLessThan(30);

    await nextEvent();
    expect(log().scrollTop).toBe(bottom());
    expect(lastRow()).toBe(10_001);
    expect(screen.queryByTestId('attack-log--latest')).toBeNull();

    act(() => scrollTo(log(), 3200));
    await nextEvent();
    expect(log().scrollTop).toBe(3200);

    await act(async () => fireEvent.click(screen.getByTestId('attack-log--latest')));
    act(() => {
      log().dispatchEvent(new Event('scroll'));
    });
    expect(log().scrollTop).toBe(bottom());
    expect(lastRow()).toBe(10_002);
    // The button left the page: focus stays with the log.
    expect(document.activeElement).toBe(log());
  });

  it('ships as parts: each forwards its props, ref and className and derives its test id', async () => {
    const renderRow = (at: string, part: object) => {
      const own = (name: string) => (name === at ? part : {});
      return (index: number) => (
        <AttackLogRow value={index} {...own('Row')}>
          <AttackLogTime {...own('Time')}>00:00:00</AttackLogTime>
          <AttackLogAttack color='red' {...own('Attack')}>
            SQL injection
          </AttackLogAttack>
          <AttackLogIp {...own('Ip')}>203.0.113.1</AttackLogIp>
          <AttackLogPath {...own('Path')}>/api/v1/login</AttackLogPath>
        </AttackLogRow>
      );
    };
    const attackLog = (extra: object, at: string, part: object = {}) => {
      const own = (name: string) => (name === at ? part : {});
      const view = render(
        <AttackLogRoot {...extra}>
          <AttackLogHeader {...own('Header')}>
            <AttackLogTitle {...own('Title')}>Attacks</AttackLogTitle>
            <AttackLogStatus {...own('Status')} />
          </AttackLogHeader>
          <AttackLogViewport count={100} aria-label='Attacks' {...own('Viewport')}>
            {renderRow(at, part)}
          </AttackLogViewport>
          <AttackLogLatest {...own('Latest')}>Jump to latest</AttackLogLatest>
        </AttackLogRoot>,
      );
      const root = ofType(view.container.firstElementChild, HTMLElement, 'root');
      // The jump button shows only once the reader leaves the end.
      if (at === 'Latest') {
        const viewport = within(root).getByRole('region');
        act(() => {
          viewport.dispatchEvent(new Event('scroll'));
        });
        act(() => scrollTo(viewport, 0));
      }
      return root;
    };
    const names = [
      'Header',
      'Title',
      'Status',
      'Viewport',
      'Row',
      'Time',
      'Attack',
      'Ip',
      'Path',
      'Latest',
    ];
    const report = await checkComponent(extra => attackLog(extra, ''), {
      name: 'AttackLog',
      act,
      // The root is the card, not a control: analytics go on the viewport and the button.
      exempt: ['data-analytics-id is on <div> (wrapper)'],
      parts: Object.fromEntries(
        names.map(name => [
          `AttackLog${name}`,
          (extra: object, part: object) => attackLog(extra, name, part),
        ]),
      ),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });
});

describe('RuleTable', () => {
  const copied = (el: Element) => {
    const setData = rs.fn();
    fireEvent(el, createEvent.copy(el, { clipboardData: { setData } }));
    return setData;
  };

  it('Shift with arrows selects cells and copy gives tab-separated text', async () => {
    render(RuleTable);
    const cell = screen.getByRole('gridcell', { name: '10.0.0.1' });
    act(() => cell.focus());
    await act(() => keys(document, ['Shift+ArrowRight', 'Shift+ArrowDown']));
    expect(screen.getAllByRole('gridcell', { selected: true }).map(el => el.textContent)).toEqual([
      '10.0.0.1',
      'block',
      '10.0.0.2',
      'allow',
    ]);
    expect(copied(cell)).toHaveBeenCalledWith('text/plain', '10.0.0.1\tblock\n10.0.0.2\tallow');
  });
  it('ships as parts: each forwards its props, ref and className and derives its test id', async () => {
    const root = (view: { container: Element }) =>
      defined(view.container.firstElementChild, 'root');
    const grid = (extra: object, row: object = {}, cell: object = {}, head: object = {}, th = {}) =>
      root(
        render(
          <RuleTableGrid rows={[['a']]} aria-label='Rules' {...extra}>
            <RuleTableHead {...head}>
              <tr>
                <RuleTableColumnHeader col={0} {...th}>
                  Source
                </RuleTableColumnHeader>
              </tr>
            </RuleTableHead>
            <tbody>
              <RuleTableRow index={0} {...row}>
                <RuleTableCell value='0:0' row={0} col={0} {...cell}>
                  a
                </RuleTableCell>
              </RuleTableRow>
            </tbody>
          </RuleTableGrid>,
        ),
      );
    const report = await checkComponent(extra => grid(extra), {
      name: 'RuleTable',
      act,
      parts: {
        RuleTableRow: (extra, part) => grid(extra, part),
        RuleTableCell: (extra, part) => grid(extra, {}, part),
        RuleTableHead: (extra, part) => grid(extra, {}, {}, part),
        RuleTableColumnHeader: (extra, part) => grid(extra, {}, {}, {}, part),
      },
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });
});

describe('IncidentTimeline', () => {
  afterEach(() => setAnnouncer(undefined));

  it('moving the range thumbs filters the events, and the count is announced', async () => {
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    render(IncidentTimeline);
    const incidents = () => screen.getAllByRole('listitem').length;
    const all = incidents();

    act(() => screen.getByRole('slider', { name: 'From' }).focus());
    await act(() => keys(document, ['PageUp']));
    const fewer = incidents();
    expect(fewer).toBeLessThan(all);
    expect(said.at(-1)).toBe(`${fewer} of ${all} incidents`);

    act(() => screen.getByRole('slider', { name: 'To' }).focus());
    await act(() => keys(document, ['PageDown']));
    expect(incidents()).toBeLessThan(fewer);
    expect(said.at(-1)).toBe(`${incidents()} of ${all} incidents`);
    expect(screen.getByTestId('incident-timeline--count').textContent).toBe(said.at(-1));
  });
  it('ships as parts: each forwards its props, ref and className and derives its test id', async () => {
    const timeline = (extra: object, at: string, part: object = {}) => {
      const own = (name: string) => (name === at ? part : {});
      return defined(
        render(
          <IncidentTimelineRoot {...extra}>
            <IncidentTimelineHeader {...own('Header')}>
              <IncidentTimelineTitle {...own('Title')}>Incidents</IncidentTimelineTitle>
              <IncidentTimelineCount {...own('Count')}>1 of 1 incidents</IncidentTimelineCount>
            </IncidentTimelineHeader>
            <IncidentTimelineBrush defaultValue={[0, 24]} max={24} {...own('Brush')}>
              <IncidentTimelineBars {...own('Bars')}>
                <IncidentTimelineBar value={0} share={50} active {...own('Bar')} />
              </IncidentTimelineBars>
              <IncidentTimelineThumbs {...own('Thumbs')}>
                <IncidentTimelineThumb index={0} aria-label='From' {...own('Thumb')} />
                <IncidentTimelineThumb index={1} aria-label='To' />
              </IncidentTimelineThumbs>
            </IncidentTimelineBrush>
            <IncidentTimelineScale {...own('Scale')}>
              <span>00:00</span>
              <span>24:00</span>
            </IncidentTimelineScale>
            <IncidentTimelineList {...own('List')}>
              <IncidentTimelineItem value={1} {...own('Item')}>
                <IncidentTimelineTime {...own('Time')}>01:00</IncidentTimelineTime>
                <IncidentTimelineItemTitle {...own('ItemTitle')}>Scanner</IncidentTimelineItemTitle>
                <IncidentTimelineSeverity severity='high' {...own('Severity')}>
                  high
                </IncidentTimelineSeverity>
              </IncidentTimelineItem>
            </IncidentTimelineList>
          </IncidentTimelineRoot>,
        ).container.firstElementChild,
        'root',
      );
    };
    const names = [
      'Header',
      'Title',
      'Count',
      'Brush',
      'Bars',
      'Bar',
      'Thumbs',
      'Thumb',
      'Scale',
      'List',
      'Item',
      'Time',
      'ItemTitle',
      'Severity',
    ];
    const report = await checkComponent(extra => timeline(extra, ''), {
      name: 'IncidentTimeline',
      act,
      // The root is the card, not a control: analytics go on each thumb.
      exempt: ['data-analytics-id is on <div> (wrapper)'],
      parts: Object.fromEntries(
        names.map(name => [
          `IncidentTimeline${name}`,
          (extra: object, part: object) => timeline(extra, name, part),
        ]),
      ),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });
});

describe('FilterBuilder', () => {
  const editor = () => screen.getByRole('textbox', { name: 'Filters' });
  // A token's remove button derives `--remove` from the token's test id.
  const tokens = () =>
    screen.queryAllByTestId(/^filter-builder--token-[^-]+$/).map(el => el.textContent);

  // jsdom doesn't type into a contenteditable, so each letter goes in at the caret as a browser's.
  const type = (text: string, target = editor()) =>
    act(async () => {
      for (const data of text) {
        const init = { data, inputType: 'insertText', bubbles: true, cancelable: true };
        target.dispatchEvent(new InputEvent('beforeinput', init));
        const caret = document.getSelection()?.getRangeAt(0);
        caret?.insertNode(document.createTextNode(data));
        caret?.collapse(false);
        target.dispatchEvent(new InputEvent('input', init));
      }
      await settle();
    });

  it('pasting status:active method!=GET makes two tokens, and / opens the field menu', async () => {
    render(FilterBuilder);
    act(() => editor().focus());
    const text = 'status:active method!=GET';
    await act(async () => {
      fireEvent.paste(editor(), {
        clipboardData: {
          types: ['text/plain'],
          files: [],
          items: [],
          getData: (type: string) => (type === 'text/plain' ? text : ''),
        },
      });
    });
    expect(tokens()).toEqual(['Status = active', 'Method != GET']);

    await type('/');
    const options = () => screen.getAllByRole('option').map(el => el.textContent);
    expect(options()).toContain('Status');

    await type('cod');
    await act(() => keys(document, ['Enter']));
    expect(options()).toContain('>=');
    await type('>=');
    await act(() => keys(document, ['Enter']));
    await type('500');
    await act(() => keys(document, ['Enter']));
    expect(tokens().at(-1)).toBe('Code >= 500');

    // Enter with no menu open applies what is typed.
    await act(() => keys(document, ['Enter']));
    expect(screen.getByTestId('filter-builder--query').textContent).toBe(
      'Showing status:active method!=GET code>=500',
    );
  });

  it('ships as parts: each forwards its props, ref and className and derives its test id', async () => {
    const fields: FilterField[] = [{ name: 'status', label: 'Status', type: 'enum' }];
    const triggers: TriggerDefinition[] = [
      { char: '/', items: [{ value: 'status', label: 'Status' }] },
    ];
    const filter = filterToken({ field: 'status', operator: '=', value: 'active' }, fields);
    const builder = async (extra: object, at: string, part: object = {}) => {
      const own = (name: string) => (name === at ? part : {});
      const renderFilter = () => (
        <FilterBuilderToken value='status' {...own('Token')}>
          Status = active
          <FilterBuilderTokenRemove {...own('TokenRemove')}>x</FilterBuilderTokenRemove>
        </FilterBuilderToken>
      );
      const root = ofType(
        render(
          <FilterBuilderRoot
            codec={filterCodec(fields)}
            defaultValue={[filter]}
            renderToken={renderFilter}
            {...extra}
          >
            <FilterBuilderLabel {...own('Label')}>Filters</FilterBuilderLabel>
            <FilterBuilderEditor aria-label='Filters' {...own('Editor')} />
            <FilterBuilderMenu triggers={triggers} {...own('Menu')}>
              <FilterBuilderMenuEmpty {...own('MenuEmpty')}>No matches</FilterBuilderMenuEmpty>
              <FilterBuilderMenuList {...own('MenuList')} />
            </FilterBuilderMenu>
            <FilterBuilderQuery {...own('Query')}>Press Enter</FilterBuilderQuery>
          </FilterBuilderRoot>,
        ).container.firstElementChild,
        HTMLElement,
        'root',
      );
      await act(() => settle());
      // The menu's parts render while it is open.
      if (at.startsWith('Menu')) {
        const input = within(root).getByRole('textbox');
        act(() => input.focus());
        await type('/', input);
      }
      return root;
    };
    const names = [
      'Label',
      'Editor',
      'Token',
      'TokenRemove',
      'Menu',
      'MenuEmpty',
      'MenuList',
      'Query',
    ];
    const report = await checkComponent(extra => builder(extra, ''), {
      name: 'FilterBuilder',
      act,
      // The root is the field's frame, not a control: analytics go on the editor.
      exempt: ['data-analytics-id is on <div> (wrapper)'],
      parts: Object.fromEntries(
        names.map(name => [
          `FilterBuilder${name}`,
          (extra: object, part: object) => builder(extra, name, part),
        ]),
      ),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });
});

describe('DataTable', () => {
  const box = (id: string) => screen.getByRole('checkbox', { name: `Select row ${id}` });

  it('a Shift-click on a selected row clears the range from the last pressed one', () => {
    render(DataTable);
    fireEvent.click(box('1000'));
    fireEvent.click(box('1003'), { shiftKey: true });
    expect(
      ['1000', '1001', '1002', '1003'].map(id => ofType(box(id), HTMLInputElement).checked),
    ).toEqual([true, true, true, true]);
    fireEvent.click(box('1001'), { shiftKey: true });
    expect(
      ['1000', '1001', '1002', '1003'].map(id => ofType(box(id), HTMLInputElement).checked),
    ).toEqual([true, false, false, false]);
    expect(screen.getByRole('toolbar', { name: 'Bulk actions' })).toHaveTextContent('1 selected');
  });

  it('Escape clears the selection through the action bar’s layer', async () => {
    render(DataTable);
    fireEvent.click(box('1000'));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('a column edge is a separator the arrow keys resize', async () => {
    render(DataTable);
    const edge = screen.getByRole('separator', { name: 'Resize Source IP' });
    expect(edge).toHaveAttribute('aria-valuenow', '180');
    edge.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(edge).toHaveAttribute('aria-valuenow', '190');
    expect(edge.closest('th')).toHaveStyle({ width: '190px' });
  });
});

describe('every composition', () => {
  const names = readdirSync(__dirname, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  const ALLOWED =
    /^(?:@wallarm-org\/behaviors(?:\/.+)?|@tanstack\/react-table|\.\.\/\.\.\/\.\.\/(?:recipes|icons)|react|\.\/[^/]+)$/;
  const foreign = (source: string) =>
    [...source.matchAll(/^(import type )?[^'"\n]*?(?:from |^import )'([^']+)'/gm)]
      .filter(
        ([, typeOnly, spec = '']) =>
          !(ALLOWED.test(spec) || (typeOnly && spec === 'storybook-react-rsbuild')),
      )
      .map(([, , spec]) => spec);

  it('is in this file', () => {
    expect(Object.keys(stories).sort()).toEqual(names.sort());
  });

  it.each(names)(
    '%s imports only behaviors, recipes, icons, React, its own files and Storybook types',
    name => {
      const dir = join(__dirname, name);
      for (const file of readdirSync(dir)) {
        expect(foreign(readFileSync(join(dir, file), 'utf8'))).toEqual([]);
      }
      expect(foreign("import { Button } from '../../../components/Button';")).toHaveLength(1);
      expect(foreign("import {\n  a,\n} from 'lodash';")).toHaveLength(1);
    },
  );

  it.each(names)(
    '%s has names, test ids, analytics on its controls and only DS classes',
    async name => {
      const story = defined(stories[name], `story ${name}`);
      const report = await checkComponent(
        () => defined(render(story).container.firstElementChild, 'root'),
        // A story takes no props, so the check's own analytics id reaches nothing.
        { name, exempt: ['data-analytics-id'] },
      );
      expect(formatReport(report)).not.toMatch(/^FAIL/m);
      for (const el of document.querySelectorAll('[data-analytics-id]')) {
        expect(el.matches('button, [role="grid"], [role="slider"], [role="textbox"]')).toBe(true);
      }
    },
  );
});
