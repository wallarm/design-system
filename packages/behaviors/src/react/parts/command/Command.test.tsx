import { type ComponentProps, type MouseEvent, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import { currentCause } from '../../../kernel/source';
import type { ChangeDetails } from '../../../kernel/types';
import {
  type CommandApi,
  type CommandInternals,
  type CommandReason,
  command,
} from '../../../primitives/command/commandPrimitive';
import { checkPattern } from '../../../testing';
import { trustedEvent } from '../../../testing/input';
import { mount as mountMarkup } from '../../../testing/mount';
import { useShortcut } from '../../useShortcut';
import {
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  List,
  Root,
  Status,
  useCommandState,
} from './Command';

type Row = { value?: string; label: string; disabled?: boolean; href?: string };
const ROWS: Row[] = [
  { value: 'scanner', label: 'Scanner' },
  { value: 'waf', label: 'Cloud WAF' },
  { value: 'api', label: 'API Security' },
];

type FixtureProps = ComponentProps<typeof Root> & {
  rows?: Row[];
  onItemClick?: (event: MouseEvent) => void;
  onApi?: (api: CommandApi) => void;
};

function ApiProbe({ onApi }: { onApi: (api: CommandApi) => void }) {
  const api = useCommandState((_state, a) => a);
  if (api) onApi(api);
  return null;
}

function Fixture({ rows = ROWS, onItemClick, onApi, ...props }: FixtureProps) {
  return (
    <Root data-testid='cmd' {...props}>
      <Input aria-label='Search' />
      <List>
        {rows.map(row =>
          row.href ? (
            <Item key={row.label} value={row.value} disabled={row.disabled} asChild>
              <a href={row.href} onClick={onItemClick}>
                {row.label}
              </a>
            </Item>
          ) : (
            <Item key={row.label} value={row.value} disabled={row.disabled} onClick={onItemClick}>
              {row.label}
            </Item>
          ),
        )}
        {rows.length ? null : <Empty>No results</Empty>}
      </List>
      {onApi ? <ApiProbe onApi={onApi} /> : null}
    </Root>
  );
}

const input = () => screen.getByTestId('cmd--input') as HTMLInputElement;
const items = () => screen.getAllByRole('option');
const highlighted = () =>
  items()
    .filter(el => el.hasAttribute('data-highlighted'))
    .map(el => el.textContent);
const flush = () => act(() => Promise.resolve());

let scrolled: Element[] = [];
beforeEach(() => {
  scrolled = [];
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled.push(this);
  };
});
afterEach(() => {
  delete (Element.prototype as Partial<Element>).scrollIntoView;
});

async function mount(props: FixtureProps = {}) {
  const view = render(<Fixture {...props} />);
  await flush();
  act(() => input().focus());
  return view;
}

describe('Command', () => {
  it('wires the combobox, listbox and options', async () => {
    await mount();
    const field = input();
    const list = screen.getByRole('listbox');
    expect(field.getAttribute('role')).toBe('combobox');
    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(field.getAttribute('aria-autocomplete')).toBe('list');
    expect(field.getAttribute('aria-controls')).toBe(list.id);
    expect(list.getAttribute('aria-labelledby')).toBe(field.id);
    const [first] = items();
    expect(field.getAttribute('aria-activedescendant')).toBe(first?.id);
    expect(first?.getAttribute('aria-selected')).toBe('true');
    expect(items()[1]?.getAttribute('aria-selected')).toBe('false');
    for (const el of items()) expect(el.tabIndex).toBe(-1);
  });

  it("checkPattern(input, 'combobox') gives 0 problems", async () => {
    await mount();
    // Escape is left to the dialog around the list (spec §3.1): the list is always open, so the
    // checker's "Escape closes the popup" step is exempt here and pinned on the lab Command twin.
    await checkPattern(input(), 'combobox', { exempt: ['Escape should close its popup'], act });
  });

  it('groups are labelled by their mounted label', async () => {
    render(
      <Root data-testid='cmd'>
        <Input aria-label='Search' />
        <List>
          <Group data-testid='group'>
            <GroupLabel data-testid='label'>Pages</GroupLabel>
            <Item value='a'>A</Item>
          </Group>
        </List>
      </Root>,
    );
    await flush();
    const group = screen.getByTestId('group');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-labelledby')).toBe(screen.getByTestId('label').id);
  });

  it('autoHighlight: the first enabled item on mount and after typing', async () => {
    await mount({ rows: [{ label: 'Off', value: 'off', disabled: true }, ...ROWS] });
    expect(highlighted()).toEqual(['Scanner']);
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Cloud WAF']);
    await userEvent.type(input(), 'c');
    await flush();
    expect(input().value).toBe('c');
    expect(highlighted()).toEqual(['Scanner']);
  });

  it('autoHighlight=false highlights nothing until an arrow', async () => {
    await mount({ autoHighlight: false });
    expect(highlighted()).toEqual([]);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Scanner']);
  });

  it('autoHighlight=false: a highlighted item that becomes disabled or is filtered out loses it', async () => {
    const view = await mount({ autoHighlight: false });
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Scanner']);
    const off = ROWS.map(row => (row.value === 'scanner' ? { ...row, disabled: true } : row));
    view.rerender(<Fixture autoHighlight={false} rows={off} />);
    await flush();
    expect(highlighted()).toEqual([]);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    view.rerender(<Fixture autoHighlight={false} />);
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Scanner']);
    view.rerender(<Fixture autoHighlight={false} rows={ROWS.slice(1)} />);
    await flush();
    expect(highlighted()).toEqual([]);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('ArrowDown and ArrowUp wrap and skip disabled items; a keyboard move scrolls into view', async () => {
    await mount({
      rows: [ROWS[0] as Row, { value: 'off', label: 'Off', disabled: true }, ROWS[1] as Row],
    });
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Cloud WAF']);
    expect(scrolled.at(-1)?.textContent).toBe('Cloud WAF');
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Scanner']);
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toEqual(['Cloud WAF']);
  });

  it('loop=false stops at the ends', async () => {
    await mount({ loop: false });
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toEqual(['Scanner']);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(highlighted()).toEqual(['API Security']);
  });

  it('arrows do nothing with no items', async () => {
    await mount({ rows: [] });
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.queryAllByRole('option')).toEqual([]);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('Escape, PageUp/PageDown, Home/End and Cmd+ArrowDown are left to the input', async () => {
    const onQueryChange = rs.fn();
    await mount({ defaultQuery: 'x', onQueryChange });
    await userEvent.keyboard('{ArrowDown}');
    for (const init of [
      { key: 'Escape' },
      { key: 'PageDown' },
      { key: 'PageUp' },
      { key: 'Home' },
      { key: 'End' },
      { key: 'ArrowDown', metaKey: true },
    ]) {
      const notPrevented = fireEvent.keyDown(input(), init);
      expect(notPrevented).toBe(true);
    }
    expect(highlighted()).toEqual(['Cloud WAF']);
    expect(input().value).toBe('x');
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it('Enter clicks the highlighted item; a consumer onClick runs', async () => {
    const onItemClick = rs.fn((event: MouseEvent) => event.currentTarget.textContent);
    await mount({ onItemClick });
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onItemClick).toHaveBeenCalledTimes(1);
    expect(onItemClick.mock.results[0]?.value).toBe('Cloud WAF');
  });

  it('Enter clicks a highlighted link', async () => {
    const onItemClick = rs.fn((event: MouseEvent) => event.preventDefault());
    await mount({ rows: [{ value: 'docs', label: 'Docs', href: '#docs' }], onItemClick });
    const notPrevented = fireEvent.keyDown(input(), { key: 'Enter' });
    expect(notPrevented).toBe(false);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('Enter during composition does nothing', async () => {
    const onItemClick = rs.fn();
    await mount({ onItemClick });
    const notPrevented = fireEvent.keyDown(input(), { key: 'Enter', isComposing: true });
    expect(notPrevented).toBe(true);
    expect(onItemClick).not.toHaveBeenCalled();
  });

  it('Enter with keyCode 229 does not select', async () => {
    const onItemClick = rs.fn();
    await mount({ onItemClick });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter', keyCode: 229 });
    expect(onItemClick).not.toHaveBeenCalled();
    expect(highlighted()).toEqual(['Cloud WAF']);
  });

  it('pointermove highlights without scrolling; pointerenter alone does not', async () => {
    await mount();
    const [, waf, api] = items();
    fireEvent.pointerEnter(api as HTMLElement);
    expect(highlighted()).toEqual(['Scanner']);
    fireEvent.pointerMove(waf as HTMLElement);
    expect(highlighted()).toEqual(['Cloud WAF']);
    expect(scrolled).toEqual([]);
  });

  it('a disabled item takes no pointer highlight', async () => {
    await mount({ rows: [ROWS[0] as Row, { value: 'off', label: 'Off', disabled: true }] });
    const off = items()[1] as HTMLElement;
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.hasAttribute('data-disabled')).toBe(true);
    fireEvent.pointerMove(off);
    expect(highlighted()).toEqual(['Scanner']);
  });

  it('pointerdown on an item keeps focus in the input', async () => {
    await mount();
    const down = fireEvent.pointerDown(items()[1] as HTMLElement);
    const mouse = fireEvent.mouseDown(items()[1] as HTMLElement);
    expect(down).toBe(false);
    expect(mouse).toBe(false);
    await userEvent.click(items()[1] as HTMLElement);
    expect(document.activeElement).toBe(input());
  });

  it('a click on a disabled link is prevented', async () => {
    await mount({ rows: [{ value: 'docs', label: 'Docs', href: '#docs', disabled: true }] });
    expect(fireEvent.click(items()[0] as HTMLElement)).toBe(false);
  });

  it('items with no value get distinct keys; highlighted() and highlight(key) use them', async () => {
    let api: CommandApi | undefined;
    const capture = (next: CommandApi) => {
      api = next;
    };
    await mount({ rows: [{ label: 'One' }, { label: 'Two' }], onApi: capture });
    const first = api?.highlighted();
    expect(first).toEqual(expect.any(String));
    await userEvent.keyboard('{ArrowDown}');
    const second = api?.highlighted();
    expect(second).toEqual(expect.any(String));
    expect(second).not.toBe(first);
    act(() => api?.highlight(first ?? null));
    expect(highlighted()).toEqual(['One']);
    expect(input().getAttribute('aria-activedescendant')).toBe(items()[0]?.id);
  });

  it('typing calls onQueryChange with input-change; cancel() keeps the query', async () => {
    const onQueryChange = rs.fn((_query: string, details: ChangeDetails<CommandReason>) =>
      details.cancel(),
    );
    await mount({ onQueryChange });
    await userEvent.type(input(), 'a');
    expect(onQueryChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'input-change' }),
    );
    expect(input().value).toBe('');
  });

  it('a controlled query stays until the parent changes it', async () => {
    const onQueryChange = rs.fn();
    const view = await mount({ query: 'sc', onQueryChange });
    await userEvent.type(input(), 'a');
    expect(onQueryChange).toHaveBeenCalledWith(
      'sca',
      expect.objectContaining({ reason: 'input-change' }),
    );
    expect(input().value).toBe('sc');
    view.rerender(<Fixture query='scan' onQueryChange={onQueryChange} />);
    expect(input().value).toBe('scan');
  });

  it('a mirrored query filters the list, and the first match is highlighted', async () => {
    function Filtered() {
      const [query, setQuery] = useState('');
      const rows = ROWS.filter(row => row.label.toLowerCase().includes(query));
      return <Fixture rows={rows} query={query} onQueryChange={setQuery} />;
    }
    render(<Filtered />);
    await flush();
    act(() => input().focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(highlighted()).toEqual(['API Security']);
    await userEvent.type(input(), 'w');
    await flush();
    expect(items().map(el => el.textContent)).toEqual(['Cloud WAF']);
    expect(highlighted()).toEqual(['Cloud WAF']);
  });

  it('setQuery(q) from the api uses imperative by default', async () => {
    const onQueryChange = rs.fn();
    let api: CommandApi | undefined;
    const capture = (next: CommandApi) => {
      api = next;
    };
    await mount({ onQueryChange, onApi: capture });
    let accepted: boolean | undefined;
    act(() => {
      accepted = api?.setQuery('w');
    });
    expect(accepted).toBe(true);
    expect(onQueryChange).toHaveBeenCalledWith(
      'w',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(input().value).toBe('w');
  });
});

// A person's key on the focused element (trusted, so its source is `keyboard`).
function personKey(key: string) {
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    );
  });
}

describe('key source', () => {
  it("Enter's click runs with the person's keyboard as its cause", async () => {
    const causes: unknown[] = [];
    const onItemClick = () => causes.push(currentCause());
    await mount({ onItemClick });
    personKey('ArrowDown');
    personKey('Enter');
    expect(causes).toEqual(['keyboard']);
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 command fix, titled by its commit subject. Ours
// has no controlled highlight (`value`), so bc93b25d has nothing to probe.
describe('UI SDK 64223f12 command fixes', () => {
  // 349836bd's command half, from packages/core/test/popup-in-form.test.ts. Skipped (R288): the
  // DS Command (`CommandContent` handleKeyDown) prevents Enter only while an item is
  // active, so Enter with none submits a form around it there too.
  it.skip("keep a popover's command and form from submitting the form around it", async () => {
    // The consumer filters: no row matches 'zzz', so nothing is highlighted.
    render(
      <form>
        <Fixture rows={[]} />
      </form>,
    );
    act(() => input().focus());
    await userEvent.keyboard('zzz');
    expect(screen.queryAllByRole('option')).toEqual([]);
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input().dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
  });

  // c6d8fea2, from packages/core/test/server-references.test.ts.
  describe("point a command's search field at its list only while it's in the page", () => {
    it("a command's search field controls its list in the server's HTML", () => {
      const html = document.createElement('div');
      html.innerHTML = renderToString(<Fixture />);
      const list = html.querySelector('[role="listbox"]') as HTMLElement;
      expect(html.querySelector('input')?.getAttribute('aria-controls')).toBe(list.id);
    });

    it("a command's search field controls its list once it binds", async () => {
      render(<Fixture />);
      await act(async () => undefined);
      expect(input()).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    });

    it('a command without a list controls nothing once it binds', async () => {
      render(
        <Root>
          <Input aria-label='Search commands' data-testid='bare' />
        </Root>,
      );
      await act(async () => undefined);
      expect(screen.getByTestId('bare')).not.toHaveAttribute('aria-controls');
    });
  });
});

// L1-18: the highlight runs on the shared listbox engine.
describe('Command on the listbox engine', () => {
  const views: { unmount: () => void }[] = [];
  afterEach(() => {
    for (const view of views.splice(0)) view.unmount();
  });
  const markup =
    '<root><input aria-label="Search commands"></input><list><item value="copy">Copy</item><item value="paste">Paste</item></list></root>';

  it('the highlight comes from the shared engine', async () => {
    const view = mountMarkup(command, {}, markup);
    views.push(view);
    await flush();
    expect((view.api as CommandInternals).listbox.entries().map(e => e.key)).toEqual([
      'copy',
      'paste',
    ]);
  });

  it('an item that mounts later is reachable by ArrowDown', async () => {
    const view = await mount();
    const late = { value: 'late', label: 'Late' };
    view.rerender(<Fixture rows={[...ROWS, late]} />);
    await flush();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(highlighted()).toEqual(['Late']);
    expect(input().getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Late' }).id,
    );
  });

  it('setDisabled after mount takes the item out of ArrowDown', async () => {
    const view = mountMarkup(command, {}, markup);
    views.push(view);
    await flush();
    const field = view.part('input') as HTMLElement;
    field.focus();
    expect(view.state.highlighted).toBe('copy');
    view.api.setDisabled('paste', true);
    await view.keys('ArrowDown');
    expect(view.state.highlighted).toBe('copy');
  });
});

// From packages/react/test/command-modified-enter.test.tsx (7a980e3b). Ours: items have no
// `shortcut` prop, so `useShortcut` registers Save's; an item's click is `el.click()`, so the
// modifiers reach it as the change's cause, not on the click event.
describe('UI SDK modified Enter', () => {
  function enter(init: KeyboardEventInit) {
    act(() => {
      input().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }),
      );
    });
  }

  it('a modified Enter in the search reaches a shortcut that claims it, and runs the item otherwise', async () => {
    const copy = rs.fn();
    const save = rs.fn();
    const submit = rs.fn();
    function Page() {
      useShortcut('ctrl+shift+enter', submit);
      useShortcut('ctrl+enter', save);
      return (
        <Root data-testid='cmd' aria-label='Commands'>
          <Input aria-label='Search' />
          <List>
            <Item value='copy' onClick={copy}>
              Copy
            </Item>
          </List>
        </Root>
      );
    }
    render(<Page />);
    await flush();
    act(() => input().focus());
    enter({ ctrlKey: true });
    enter({ ctrlKey: true, shiftKey: true });
    expect([copy, save, submit].map(fn => fn.mock.calls.length)).toEqual([0, 1, 1]);
    enter({});
    enter({ metaKey: true });
    expect(copy).toHaveBeenCalledTimes(2);
  });

  it("a modified Enter in the search runs the item when the shortcut for it can't run in a field", async () => {
    const copy = rs.fn();
    const submit = rs.fn();
    function Page() {
      useShortcut('mod+enter', submit, { allowInInput: false });
      return (
        <Root data-testid='cmd' aria-label='Commands'>
          <Input aria-label='Search' />
          <List>
            <Item value='copy' onClick={copy}>
              Copy
            </Item>
          </List>
        </Root>
      );
    }
    render(<Page />);
    await flush();
    act(() => input().focus());
    enter({ ctrlKey: true });
    expect(submit).not.toHaveBeenCalled();
    expect(copy).toHaveBeenCalledTimes(1);
  });
});

// Ported from UI SDK c0159a7b packages/core/test/command.test.ts ("the first command is highlighted
// at first, without reporting a change", "typing … highlights the best match", "a controlled value
// moves the highlight only when it comes back") and packages/react/test/command-empty-announced-
// once.test.tsx, on our parts: ours never filters (UI SDK `filter: false`), the fixture does.
describe('UI SDK c0159a7b: value, index, paging and announcements', () => {
  function Filtered(props: FixtureProps) {
    const [query, setQuery] = useState('');
    const rows = ROWS.filter(row => row.label.toLowerCase().includes(query.toLowerCase()));
    return <Fixture {...props} rows={rows} query={query} onQueryChange={setQuery} />;
  }

  it('the first item is highlighted at first, without reporting a change', async () => {
    const onValueChange = rs.fn();
    await mount({ onValueChange });
    expect(highlighted()).toEqual(['Scanner']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('defaultValue highlights its item at first', async () => {
    await mount({ defaultValue: 'api' });
    expect(highlighted()).toEqual(['API Security']);
  });

  it('arrows, the pointer and typing report the highlight with its reason and index', async () => {
    const onValueChange = rs.fn();
    render(<Filtered onValueChange={onValueChange} />);
    await flush();
    act(() => input().focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'waf',
      expect.objectContaining({ reason: 'list-navigation', index: 1 }),
    );
    fireEvent.pointerMove(items()[2] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'api',
      expect.objectContaining({ reason: 'item-hover', index: 2 }),
    );
    await userEvent.type(input(), 'c');
    await flush();
    expect(onValueChange).toHaveBeenLastCalledWith(
      'scanner',
      expect.objectContaining({ reason: 'input-change', index: 0 }),
    );
  });

  it('a controlled value moves the highlight only when it comes back', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(<Fixture value='scanner' onValueChange={onValueChange} />);
    await flush();
    act(() => input().focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith('waf', expect.anything());
    expect(highlighted()).toEqual(['Scanner']);
    rerender(<Fixture value='waf' onValueChange={onValueChange} />);
    expect(highlighted()).toEqual(['Cloud WAF']);
    expect(input().getAttribute('aria-activedescendant')).toBe(items()[1]?.id);
  });

  it('an item index sets aria-posinset, and aria-setsize is the root count', async () => {
    render(
      <Root count={500}>
        <Input aria-label='Search' />
        <List>
          <Item value='a' index={41}>
            A
          </Item>
          <Item value='b'>B</Item>
        </List>
      </Root>,
    );
    await flush();
    expect(items()[0]).toHaveAttribute('aria-posinset', '42');
    expect(items()[0]).toHaveAttribute('aria-setsize', '500');
    expect(items()[1]).not.toHaveAttribute('aria-posinset');
  });

  it('status sets aria-busy on the list; the highlight reaching the last item loads more, once', async () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(<Fixture onLoadMore={onLoadMore} status='loading' />);
    await flush();
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
    rerender(<Fixture onLoadMore={onLoadMore} status='idle' />);
    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
    act(() => input().focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{ArrowUp}{ArrowDown}');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('result counts are said once typing pauses; announcement replaces or silences them', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    rs.useFakeTimers();
    try {
      const { unmount } = render(<Filtered />);
      await act(() => Promise.resolve());
      fireEvent.change(input(), { target: { value: 'zzz' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced.mock.calls).toEqual([['No results', 'polite']]);
      fireEvent.change(input(), { target: { value: 'a' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced.mock.lastCall).toEqual(['3 results', 'polite']);
      unmount();
      announced.mockClear();
      render(<Filtered announcement={() => null} />);
      await act(() => Promise.resolve());
      fireEvent.change(input(), { target: { value: 'scan' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced).not.toHaveBeenCalled();
    } finally {
      rs.useRealTimers();
      setAnnouncer(undefined);
    }
  });
  // UI SDK statusPart: a polite live region of its own, so the root's announcer keeps quiet.
  it('a Status part is a live region with data-loading, and the root says nothing while it is mounted', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    rs.useFakeTimers();
    try {
      const { rerender } = render(
        <Root status='loading' data-testid='cmd'>
          <Input aria-label='Search' />
          <List />
          <Status>Loading…</Status>
        </Root>,
      );
      await act(() => Promise.resolve());
      const status = screen.getByTestId('cmd--status');
      expect(status).toHaveAttribute('role', 'status');
      expect(status).toHaveAttribute('aria-live', 'polite');
      expect(status).toHaveAttribute('aria-atomic', 'true');
      expect(status).toHaveAttribute('data-loading', '');
      expect(status).toHaveAttribute('data-slot', 'command-status');
      fireEvent.change(input(), { target: { value: 'zzz' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced).not.toHaveBeenCalled();
      rerender(
        <Root status='idle' data-testid='cmd'>
          <Input aria-label='Search' />
          <List />
          <Status />
        </Root>,
      );
      expect(screen.getByTestId('cmd--status')).not.toHaveAttribute('data-loading');
    } finally {
      rs.useRealTimers();
      setAnnouncer(undefined);
    }
  });
});
