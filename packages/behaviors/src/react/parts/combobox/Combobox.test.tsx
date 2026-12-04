// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The text-match case from packages/react/test/combobox-text-match.test.tsx (title upstream's),
// on RTL's render; ours: the pattern check, the test-id cascade, the analytics attributes and the
// chips.
import { type ComponentProps, StrictMode } from 'react';
import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { offPage } from '../../../agent/registry';
import { checkPattern } from '../../../testing';
import { Chip, ChipRemove, Chips, Content, Input, Item, List, Root } from './Combobox';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const countries: [string, string][] = [
  ['1', 'France'],
  ['2', 'Chile'],
  ['3', 'Japan'],
];

function App(props: ComponentProps<typeof Root> & { input?: ComponentProps<typeof Input> }) {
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

const field = () => screen.getByTestId('combobox--input') as HTMLInputElement;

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
        input={
          {
            'data-analytics-id': 'country',
            'data-analytics-props': '{"form":"signup"}',
          } as never
        }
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
});
