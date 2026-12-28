// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The text-match case from packages/react/test/combobox-text-match.test.tsx (title upstream's),
// on RTL's render; ours: the pattern check, the test-id cascade, the analytics attributes and the
// chips, and the item text, icon and select-all parts.
import { type ComponentProps, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { offPage } from '../../../agent/registry';
import { checkPattern } from '../../../testing';
import { emulateAndroidBack, pressBack } from '../../../tests/androidBack';
import { byTestId } from '../../../tests/dom';
import {
  Chip,
  ChipRemove,
  Chips,
  Content,
  Input,
  Item,
  ItemIcon,
  ItemText,
  List,
  Root,
  SelectAll,
  ValueIcon,
} from './Combobox';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const countries: [string, string][] = [
  ['1', 'France'],
  ['2', 'Chile'],
  ['3', 'Japan'],
];

function App(
  props: ComponentProps<typeof Root> & {
    input?: ComponentProps<typeof Input> & Record<`data-${string}`, string>;
  },
) {
  const { input, ...root } = props;
  return (
    <Root data-testid='combobox' {...root}>
      <Input aria-label='Country' {...input} />
      <Content>
        <List>
          {countries.map(([value, name]) => (
            <Item key={value} value={value}>
              {name}
            </Item>
          ))}
        </List>
      </Content>
    </Root>
  );
}

const field = () => byTestId('combobox--input', HTMLInputElement);

async function type(text: string) {
  const input = field();
  await act(async () => {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const shown = () =>
  screen
    .getAllByRole('option', { hidden: true })
    .filter(option => !option.hidden)
    .map(option => option.textContent);

describe('Combobox parts', () => {
  it.each([
    ['', <App key='plain' />],
    [
      ' in strict mode',
      <StrictMode key='strict'>
        <App />
      </StrictMode>,
    ],
  ])('typing opens a combobox on the options whose text matches%s', async (_, tree) => {
    render(tree);
    await act(async () => undefined);
    await type('fr');
    expect(shown()).toEqual(['France']);
    await type('j');
    expect(shown()).toEqual(['Japan']);
    await type('');
    expect(shown()).toEqual(['France', 'Chile', 'Japan']);
  });

  it("checkPattern(input, 'combobox') gives 0 problems, closed and open", async () => {
    render(<App />);
    await act(async () => undefined);
    await checkPattern(field(), 'combobox', { act });
    cleanup();
    render(<App defaultOpen />);
    await act(async () => undefined);
    await checkPattern(field(), 'combobox', { act });
  });

  it('cascades data-testid to the input and items', async () => {
    render(<App defaultOpen />);
    await act(async () => undefined);
    expect(field().tagName).toBe('INPUT');
    expect(screen.getAllByTestId('combobox--item')).toHaveLength(3);
  });

  it('forwards data-analytics-id and data-analytics-props to the input', async () => {
    render(
      <App
        input={{
          'data-analytics-id': 'country',
          'data-analytics-props': '{"form":"signup"}',
        }}
      />,
    );
    await act(async () => undefined);
    expect(field().getAttribute('data-analytics-id')).toBe('country');
    expect(field().getAttribute('data-analytics-props')).toBe('{"form":"signup"}');
  });

  it('choosing an item puts its label in the input and closes the list', async () => {
    render(<App />);
    await act(async () => undefined);
    await type('ch');
    await act(async () => screen.getByText('Chile').click());
    expect(field().value).toBe('Chile');
    expect(field().getAttribute('aria-expanded')).toBe('false');
  });

  describe('with multiple', () => {
    const names = Object.fromEntries(countries);
    function Tags(props: ComponentProps<typeof Root> & { remove?: object }) {
      const { remove, ...root } = props;
      const chosen = ['1', '3'];
      return (
        <Root data-testid='combobox' multiple defaultValue={chosen} {...root}>
          <Chips>
            {chosen.map(value => (
              <Chip key={value} value={value}>
                {names[value]}
                <ChipRemove aria-label={`Remove ${names[value]}`} {...remove} />
              </Chip>
            ))}
            <Input aria-label='Countries' />
          </Chips>
          <Content>
            <List>
              {countries.map(([value, name]) => (
                <Item key={value} value={value}>
                  {name}
                </Item>
              ))}
            </List>
          </Content>
        </Root>
      );
    }

    it("checkPattern(input, 'combobox') gives 0 problems, closed and open", async () => {
      render(<Tags />);
      await act(async () => undefined);
      await checkPattern(field(), 'combobox', { act });
      cleanup();
      render(<Tags defaultOpen />);
      await act(async () => undefined);
      await checkPattern(field(), 'combobox', { act });
    });

    it('cascades data-testid to the chips, each chip and its remove button', async () => {
      // Open, so the items have told the chips their labels.
      render(<Tags defaultOpen />);
      await act(async () => undefined);
      expect(screen.getByTestId('combobox--chips').getAttribute('role')).toBe('toolbar');
      expect(
        screen.getAllByTestId('combobox--chip').map(chip => chip.getAttribute('aria-label')),
      ).toEqual(['France', 'Japan']);
      expect(screen.getAllByTestId('combobox--chip-remove')).toHaveLength(2);
    });

    it('a remove button removes its chip, and forwards data-analytics-id to the button', async () => {
      const changes: unknown[] = [];
      const onValueChange = (next: unknown) => changes.push(next);
      render(
        <Tags remove={{ 'data-analytics-id': 'remove-country' }} onValueChange={onValueChange} />,
      );
      await act(async () => undefined);
      const [france] = screen.getAllByTestId('combobox--chip-remove');
      expect(france?.getAttribute('data-analytics-id')).toBe('remove-country');
      await act(async () => france?.click());
      expect(changes).toEqual([['3']]);
    });
  });

  describe('item text, icons and select-all', () => {
    function Marked(props: ComponentProps<typeof Root>) {
      return (
        <Root data-testid='combobox' {...props}>
          <ValueIcon />
          <Input aria-label='Country' />
          <Content>
            <List>
              {props.multiple ? <SelectAll data-analytics-id='all'>Select all</SelectAll> : null}
              {countries.map(([value, name]) => (
                <Item key={value} value={value}>
                  <ItemIcon>★</ItemIcon>
                  <ItemText>{name}</ItemText>
                </Item>
              ))}
            </List>
          </Content>
        </Root>
      );
    }

    it('marks what the typed text matched, and the label leaves out the icon', async () => {
      render(<Marked />);
      await act(async () => undefined);
      await type('fr');
      const marks = screen
        .getAllByTestId('combobox--item-text')
        .flatMap(text => [...text.querySelectorAll('mark[data-matched]')]);
      expect(marks.map(mark => mark.textContent)).toEqual(['Fr']);
      expect(shown()).toEqual(['★France']);
      expect(screen.getAllByTestId('combobox--item-icon')[0]?.getAttribute('aria-hidden')).toBe(
        'true',
      );
      const france = screen.getAllByTestId('combobox--item')[0];
      await act(async () => france?.click());
      expect(field().value).toBe('France');
      expect(screen.getByTestId('combobox--value-icon').textContent).toBe('★');
    });

    it('select-all chooses every shown item, and forwards data-analytics-id to the option', async () => {
      const changes: unknown[] = [];
      const onValueChange = (next: unknown) => changes.push(next);
      render(<Marked multiple defaultOpen onValueChange={onValueChange} />);
      await act(async () => undefined);
      const all = screen.getByTestId('combobox--select-all');
      expect(all.getAttribute('data-analytics-id')).toBe('all');
      await act(async () => all.click());
      expect(changes).toEqual([['1', '2', '3']]);
      expect(all.getAttribute('aria-checked')).toBe('true');
    });
  });

  describe('virtualized', () => {
    const items = Array.from({ length: 10_000 }, (_, i) => ({
      value: `v${i}`,
      label: `Item ${i}`,
    }));
    const indexes: (number | undefined)[] = [];
    const values: (string | null)[] = [];
    function onHighlight(value: string | null, details: { index?: number }) {
      values.push(value);
      indexes.push(details.index);
    }
    function Virtual() {
      const [start, setStart] = useState(0);
      // Moves the window to the 20 rows ending at the last highlighted index, as a virtualizer would.
      const reveal = () => setStart(Math.max(0, (indexes.at(-1) ?? 0) - 19));
      return (
        <>
          <button type='button' aria-label='Reveal' data-testid='reveal' onClick={reveal} />
          <Root data-testid='combobox' items={items} onHighlight={onHighlight}>
            <Input aria-label='Item' />
            <Content>
              <List>
                {items.slice(start, start + 20).map((item, offset) => (
                  <Item
                    key={item.value}
                    value={item.value}
                    index={start + offset}
                    data-testid={`row-${item.value}`}
                  >
                    {item.label}
                  </Item>
                ))}
              </List>
            </Content>
          </Root>
        </>
      );
    }
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      await act(async () => {
        field().dispatchEvent(event);
      });
      return event;
    };

    it('Home and End reach the first and last item while open', async () => {
      values.length = 0;
      render(<Virtual />);
      await act(async () => undefined);
      await act(async () => field().focus());
      await press('ArrowDown');
      expect((await press('End')).defaultPrevented).toBe(true);
      expect(values.at(-1)).toBe('v9999');
      expect((await press('Home')).defaultPrevented).toBe(true);
      expect(values.at(-1)).toBe('v0');
    });

    it.each(['Home', 'End'])(
      'Shift+%s while open keeps the highlight and leaves the caret to select text',
      async key => {
        values.length = 0;
        render(<Virtual />);
        await act(async () => undefined);
        await act(async () => field().focus());
        await press('ArrowDown');
        await press('PageDown');
        const count = values.length;
        expect((await press(key, { shiftKey: true })).defaultPrevented).toBe(false);
        expect(values.length).toBe(count);
        expect(values.at(-1)).toBe('v10');
      },
    );

    it.each(['Home', 'End'])(
      '%s on a closed list leaves the caret alone and keeps it closed',
      async key => {
        values.length = 0;
        render(<Virtual />);
        await act(async () => undefined);
        await act(async () => field().focus());
        expect((await press(key)).defaultPrevented).toBe(false);
        expect(values).toEqual([]);
        expect(field().getAttribute('aria-expanded')).toBe('false');
      },
    );

    it('End reaches an unmounted last item and names it only once it mounts', async () => {
      values.length = 0;
      indexes.length = 0;
      render(<Virtual />);
      await act(async () => undefined);
      await act(async () => field().focus());
      await press('ArrowDown');
      await press('End');
      expect(values.at(-1)).toBe('v9999');
      expect(indexes.at(-1)).toBe(9999);
      await act(async () => undefined);
      expect(screen.queryByTestId('row-v9999')).toBeNull();
      expect(field().getAttribute('aria-activedescendant')).toBeNull();
      await act(async () => screen.getByTestId('reveal').click());
      await act(async () => undefined);
      expect(field().getAttribute('aria-activedescendant')).toBe(
        screen.getByTestId('row-v9999').id,
      );
    });

    it('PageDown from the first item highlights the tenth after it', async () => {
      values.length = 0;
      render(<Virtual />);
      await act(async () => undefined);
      await act(async () => field().focus());
      await press('ArrowDown');
      expect(values.at(-1)).toBe('v0');
      await press('PageDown');
      expect(values.at(-1)).toBe('v10');
    });
  });
});

// UI SDK ae79760a (`tests/specs/combobox.spec.ts`, "Android's back gesture").
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });

  it('Back closes the list and keeps focus in the input', async () => {
    undo = emulateAndroidBack();
    render(<App />);
    await act(async () => undefined);
    await type('fr');
    expect(field().getAttribute('aria-expanded')).toBe('true');
    act(() => pressBack());
    await act(async () => undefined);
    expect(field().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(field());
  });
});
