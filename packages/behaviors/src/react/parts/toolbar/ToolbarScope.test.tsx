// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Cases from packages/core/test/{toolbar,segmented-control-toolbar}.test.ts and
// packages/web/test/toolbar-rendered-toggle.test.ts, on our React parts: a toggle group (UI SDK's
// segmented control) and toggles join through `scope`. The caret cases are ours.
import { type ReactNode, useState } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ofType } from '../../../tests/dom';
import { Root as ToggleRoot } from '../toggle/Toggle';
import { Item as GroupItem, Root as GroupRoot } from '../toggleGroup/ToggleGroup';
import { Group, Input, Item, Link, Root, useToolbarScope } from './Toolbar';

afterEach(() => {
  document.body.replaceChildren();
});

const button = (name: string) => screen.getByRole('button', { name });
const stops = () => [...document.querySelectorAll('[tabindex="0"]')];

function Segmented({ off, onValue }: { off?: string; onValue?: (value: string | null) => void }) {
  const scope = useToolbarScope();
  const [value, setValue] = useState<string | null>('draw');
  const change = (next: string | null) => {
    setValue(next);
    onValue?.(next);
  };
  return (
    <GroupRoot aria-label='Tool' scope={scope} value={value} onValueChange={change}>
      {['select', 'draw', 'erase'].map(key => (
        <GroupItem key={key} value={key} disabled={key === off}>
          {key}
        </GroupItem>
      ))}
    </GroupRoot>
  );
}

function Bar({ disabled, children }: { disabled?: boolean; children: ReactNode }) {
  return (
    <>
      <Root aria-label='Editor' disabled={disabled}>
        <Item>Undo</Item>
        {children}
        <Item>Redo</Item>
      </Root>
      <button type='button'>After</button>
    </>
  );
}

describe('a toggle group in a toolbar (scope)', () => {
  it('joins its one tab stop', async () => {
    render(
      <Bar>
        <Segmented />
      </Bar>,
    );
    expect(stops()).toEqual([button('Undo')]);
    act(() => button('Undo').focus());
    await userEvent.tab();
    expect(button('After')).toHaveFocus();
    expect(button('draw')).toHaveAttribute('tabindex', '-1');
  });

  it('arrows move through its items without pressing them, and Space and Enter press', async () => {
    const values: (string | null)[] = [];
    render(
      <Bar>
        <Segmented onValue={value => values.push(value)} />
      </Bar>,
    );
    act(() => button('Undo').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(button('select')).toHaveFocus();
    expect(values).toEqual([]);
    await userEvent.keyboard(' ');
    expect(values).toEqual(['select']);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(button('erase')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(values).toEqual(['select', 'erase']);
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Redo')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(button('erase')).toHaveFocus();
    expect(stops()).toEqual([button('erase')]);
  });

  it('in a disabled toolbar its items keep one tab stop and focus, but nothing presses them', async () => {
    const values: (string | null)[] = [];
    render(
      <Bar disabled>
        <Segmented onValue={value => values.push(value)} />
      </Bar>,
    );
    expect(stops()).toEqual([button('Undo')]);
    expect(button('select')).toHaveAttribute('aria-disabled', 'true');
    act(() => button('Undo').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(button('select')).toHaveFocus();
    await userEvent.keyboard(' {Enter}');
    expect(values).toEqual([]);
  });

  it('a disabled ToolbarGroup disables the toggle group inside it', () => {
    render(
      <Bar>
        <Group aria-label='Tools' disabled>
          <Segmented />
        </Group>
      </Bar>,
    );
    expect(screen.getByRole('group', { name: 'Tools' })).toHaveAttribute('data-disabled', '');
    expect(button('select')).toHaveAttribute('aria-disabled', 'true');
    expect(button('Undo')).not.toHaveAttribute('aria-disabled');
  });

  // UI SDK 2d80edd8, as for the radio group: a ToolbarGroup enabled again hands a new scope.
  it('a ToolbarGroup enabled again enables the toggle group and the toggle inside it', async () => {
    const values: (string | null)[] = [];
    const tools = (off: boolean) => (
      <Bar>
        <Group aria-label='Tools' disabled={off}>
          <GroupRoot aria-label='Tool' onValueChange={value => values.push(value)}>
            <GroupItem value='select'>select</GroupItem>
          </GroupRoot>
          <ToggleRoot aria-label='Bold' />
        </Group>
      </Bar>
    );
    const { rerender } = render(tools(true));
    expect(button('select')).toHaveAttribute('aria-disabled', 'true');
    expect(button('Bold')).toHaveAttribute('aria-disabled', 'true');
    rerender(tools(false));
    expect(button('select')).not.toHaveAttribute('aria-disabled');
    expect(button('Bold')).not.toHaveAttribute('aria-disabled');
    expect(stops()).toHaveLength(1);
    await userEvent.click(button('select'));
    expect(values).toEqual(['select']);
    await userEvent.click(button('Bold'));
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'true');
  });
});

function ScopedToggle({ label }: { label: string }) {
  const scope = useToolbarScope();
  return <ToggleRoot aria-label={label} scope={scope} />;
}

describe('toggles in a toolbar (scope)', () => {
  it('keep one tab stop, on the first', async () => {
    render(
      <Root aria-label='Text style'>
        <ScopedToggle label='Bold' />
        <ScopedToggle label='Italic' />
        <Item aria-label='Share'>S</Item>
      </Root>,
    );
    const tabIndexes = () => ['Bold', 'Italic', 'Share'].map(name => button(name).tabIndex);
    expect(tabIndexes()).toEqual([0, -1, -1]);
    act(() => button('Bold').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Italic')).toHaveFocus();
    expect(tabIndexes()).toEqual([-1, 0, -1]);
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Share')).toHaveFocus();
    expect(tabIndexes()).toEqual([-1, -1, 0]);
    await userEvent.keyboard('{ArrowRight} ');
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'true');
  });

  it('a disabled toolbar disables a toggle in it, which keeps focus', async () => {
    render(
      <Root aria-label='Text style' disabled>
        <ScopedToggle label='Bold' />
      </Root>,
    );
    expect(button('Bold')).toHaveAttribute('aria-disabled', 'true');
    act(() => button('Bold').focus());
    await userEvent.keyboard(' ');
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'false');
  });

  it("the toolbar's focusableWhenDisabled false makes a disabled one native and skipped", async () => {
    render(
      <Root aria-label='Text style' disabled focusableWhenDisabled={false}>
        <ScopedToggle label='Bold' />
      </Root>,
    );
    expect(button('Bold')).toBeDisabled();
    expect(button('Bold')).toHaveAttribute('tabindex', '-1');
  });
});

describe('toolbar fields, links and groups', () => {
  function Fields({ disabled, native }: { disabled?: boolean; native?: boolean }) {
    return (
      <Root aria-label='Find'>
        <Item>Before</Item>
        <Input
          aria-label='Search'
          defaultValue='abc'
          disabled={disabled}
          focusableWhenDisabled={native ? false : undefined}
        />
        <Link href='#help'>Help</Link>
      </Root>
    );
  }
  const field = () => ofType(screen.getByRole('textbox', { name: 'Search' }), HTMLInputElement);

  it('arrows move the caret in a text field and leave it only from the end they point at', async () => {
    render(<Fields />);
    act(() => button('Before').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(field()).toHaveFocus();
    // Moving in forward puts the caret at the end, so the same arrow again moves on.
    expect(field().selectionStart).toBe(3);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(1);
    await userEvent.keyboard('{Home}');
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(0);
    await userEvent.keyboard('{ArrowLeft}');
    expect(button('Before')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('link', { name: 'Help' })).toHaveFocus();
    // Moving in backward puts the caret at the start.
    await userEvent.keyboard('{ArrowLeft}');
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(0);
    await userEvent.keyboard('{End}{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Help' })).toHaveFocus();
  });

  it("a controlled field shows its value: the field's value is not its roving key", async () => {
    function Controlled() {
      const [text, setText] = useState('abc');
      return (
        <Root aria-label='Find'>
          <Item>Before</Item>
          <Input aria-label='Search' value={text} onChange={event => setText(event.target.value)} />
        </Root>
      );
    }
    render(<Controlled />);
    expect(field().value).toBe('abc');
    act(() => field().focus());
    await userEvent.keyboard('d');
    expect(field().value).toBe('abcd');
    expect(stops()).toEqual([field()]);
  });

  it('Home and End on a checkbox item move along the toolbar: only an Input keeps keys', async () => {
    render(
      <Root aria-label='Opts'>
        <Item>First</Item>
        <Item asChild>
          <input type='checkbox' aria-label='Bold' />
        </Item>
        <Item>Last</Item>
      </Root>,
    );
    act(() => screen.getByRole('checkbox', { name: 'Bold' }).focus());
    await userEvent.keyboard('{End}');
    expect(button('Last')).toHaveFocus();
  });

  it('Shift with an arrow is left to the field', async () => {
    render(<Fields />);
    act(() => field().focus());
    field().setSelectionRange(3, 3);
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(field()).toHaveFocus();
  });

  it('a disabled field that keeps focus is read only, and one that does not is natively disabled', () => {
    const { unmount } = render(<Fields disabled />);
    expect(field()).toHaveAttribute('readonly');
    expect(field()).toHaveAttribute('aria-disabled', 'true');
    expect(field()).toHaveAttribute('data-disabled', '');
    expect(field()).not.toBeDisabled();
    unmount();
    render(<Fields disabled native />);
    expect(field()).toBeDisabled();
    expect(field()).not.toHaveAttribute('readonly');
    expect(field()).not.toHaveAttribute('aria-disabled');
  });

  it('a disabled group, or a disabled toolbar, disables its group and the items in it', () => {
    render(
      <>
        <Root aria-label='One'>
          <Group aria-label='Group one' disabled>
            <Item>A</Item>
            <Link href='#l'>L</Link>
          </Group>
        </Root>
        <Root aria-label='Two' disabled focusableWhenDisabled={false}>
          <Group aria-label='Group two'>
            <Link href='#m'>M</Link>
          </Group>
        </Root>
      </>,
    );
    expect(screen.getByRole('group', { name: 'Group one' })).toHaveAttribute('data-disabled', '');
    expect(screen.getByRole('group', { name: 'Group two' })).toHaveAttribute('data-disabled', '');
    expect(button('A')).toHaveAttribute('aria-disabled', 'true');
    for (const name of ['L', 'M']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('aria-disabled', 'true');
      expect(link).toHaveAttribute('data-disabled', '');
      // A link has no native disabled: it keeps focus even when the toolbar opts out.
      expect(link).not.toHaveAttribute('disabled');
    }
  });
});

// Ours: the React parts join the toolbar around on their own (UI SDK's adapters do).
describe('toggles and toggle groups join the toolbar around on their own', () => {
  it('no hook, no wrapper: one tab stop, arrows through them, a ToolbarItem-wrapped toggle once', async () => {
    render(
      <Root aria-label='Format'>
        <ToggleRoot aria-label='Bold' />
        <GroupRoot aria-label='Align' defaultValue='left'>
          <GroupItem value='left'>Left</GroupItem>
          <GroupItem value='right'>Right</GroupItem>
        </GroupRoot>
        <Item asChild>
          <ToggleRoot aria-label='Wrapped' />
        </Item>
        <ToggleRoot aria-label='Alone' scope={null} />
      </Root>,
    );
    expect(stops()).toEqual([button('Bold')]);
    act(() => button('Bold').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Left')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(button('Wrapped')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Bold')).toHaveFocus();
    expect(button('Alone')).not.toHaveAttribute('tabindex');
  });
});
