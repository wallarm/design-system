import { type ComponentProps, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { createAgent } from '../../../agent';
import { offPage } from '../../../agent/registry';
import { checkPattern } from '../../../testing';
import { byTestId } from '../../../tests/dom';
import {
  Content,
  Group,
  GroupLabel,
  Input,
  Item,
  ItemIcon,
  ItemText,
  Label,
  List,
  Root,
} from './Autocomplete';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const CITIES = ['Berlin', 'Bern', 'Lisbon'];

function Fixture(
  props: ComponentProps<typeof Root> & {
    input?: ComponentProps<typeof Input> & Record<`data-${string}`, string>;
  },
) {
  const { input, ...root } = props;
  return (
    <Root data-testid='autocomplete' {...root}>
      <Label>City</Label>
      <Input {...input} />
      <Content>
        <List>
          <Group>
            <GroupLabel>Europe</GroupLabel>
            {CITIES.map(city => (
              <Item key={city} value={city}>
                {city}
              </Item>
            ))}
          </Group>
        </List>
      </Content>
    </Root>
  );
}

const field = () => byTestId('autocomplete--input', HTMLInputElement);

describe('Autocomplete parts', () => {
  it("checkPattern(input, 'combobox') gives 0 problems, closed and open", async () => {
    render(<Fixture />);
    await act(async () => undefined);
    await checkPattern(field(), 'combobox', { act });
    cleanup();
    render(<Fixture defaultOpen />);
    await act(async () => undefined);
    await checkPattern(field(), 'combobox', { act });
  });

  it('cascades data-testid to the input and items', async () => {
    render(<Fixture defaultOpen />);
    await act(async () => undefined);
    expect(screen.getByTestId('autocomplete--input').tagName).toBe('INPUT');
    expect(screen.getAllByTestId('autocomplete--item')).toHaveLength(3);
  });

  it('forwards data-analytics-id and data-analytics-props to the input', async () => {
    render(
      <Fixture
        input={{ 'data-analytics-id': 'city', 'data-analytics-props': '{"form":"signup"}' }}
      />,
    );
    await act(async () => undefined);
    expect(field().getAttribute('data-analytics-id')).toBe('city');
    expect(field().getAttribute('data-analytics-props')).toBe('{"form":"signup"}');
  });

  it('typing filters, and a press fills the field with the suggestion', async () => {
    const onValueChange = rs.fn();
    render(<Fixture onValueChange={onValueChange} />);
    await act(async () => undefined);
    const input = field();
    await act(async () => {
      input.focus();
      input.value = 'ber';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    });
    const shown = () =>
      screen
        .getAllByTestId('autocomplete--item')
        .filter(item => !item.hidden)
        .map(item => item.textContent);
    expect(shown()).toEqual(['Berlin', 'Bern']);
    await act(async () => screen.getByText('Bern').click());
    expect(input.value).toBe('Bern');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'Bern',
      expect.objectContaining({ reason: 'item-press', item: { value: 'Bern', label: 'Bern' } }),
    );
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape takes an inline completion back out, though the list layer hears it first', async () => {
    render(<Fixture inlineComplete defaultOpen />);
    await act(async () => undefined);
    const input = field();
    await act(async () => {
      input.focus();
      input.value = 'li';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    });
    expect(input.value).toBe('lisbon');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(input.value).toBe('li');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('an agent setValue reports source agent and reason imperative', async () => {
    const onValueChange = rs.fn();
    const agent = createAgent();
    render(<Fixture onValueChange={onValueChange} />);
    await act(async () => undefined);
    const entry = agent.snapshot().find(component => component.component === 'autocomplete');
    expect(entry).toBeDefined();
    let outcome: unknown;
    await act(async () => {
      outcome = await agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'setValue', args: ['Lisbon'] }],
      });
    });
    expect(outcome).toMatchObject({ ok: true });
    expect(onValueChange).toHaveBeenLastCalledWith(
      'Lisbon',
      expect.objectContaining({ source: 'agent', reason: 'imperative' }),
    );
    expect(field().value).toBe('Lisbon');
  });

  it("marks what the field's text matched in each suggestion, with the icon hidden", async () => {
    render(
      <Root data-testid='autocomplete' defaultOpen>
        <Label>City</Label>
        <Input />
        <Content>
          <List>
            {CITIES.map(city => (
              <Item key={city} value={city}>
                <ItemIcon>📍</ItemIcon>
                <ItemText>{city}</ItemText>
              </Item>
            ))}
          </List>
        </Content>
      </Root>,
    );
    await act(async () => undefined);
    const input = field();
    await act(async () => {
      input.focus();
      input.value = 'ber';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const marks = screen
      .getAllByTestId('autocomplete--item-text')
      .flatMap(text => [...text.querySelectorAll('mark')].map(mark => mark.textContent));
    expect(marks).toEqual(['Ber', 'Ber']);
    expect(screen.getAllByTestId('autocomplete--item-icon')[0]?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });
});

// From packages/react/test/autocomplete-strict-mode.test.tsx (6dc4e60b). Ours: a popover, since we
// have no sheet presentation.
describe('UI SDK autocomplete in StrictMode', () => {
  it("the first open in StrictMode shows the suggestions that match the field's text", async () => {
    const products = ['Coca-Cola 2 L', 'Coca-Cola Zero 2 L', 'Fanta Orange 2 L'];
    render(
      <StrictMode>
        <Root data-testid='autocomplete' defaultValue='Coca-Cola'>
          <Input aria-label='Product' />
          <Content>
            <List>
              {products.map(product => (
                <Item key={product} value={product}>
                  <ItemText>{product}</ItemText>
                </Item>
              ))}
            </List>
          </Content>
        </Root>
      </StrictMode>,
    );
    await act(async () => undefined);
    act(() => field().focus());
    await act(async () => {
      field().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    const shown = screen
      .getAllByRole('option', { hidden: true })
      .filter(item => !item.hasAttribute('hidden'));
    expect(shown.map(item => item.textContent)).toEqual(['Coca-Cola 2 L', 'Coca-Cola Zero 2 L']);
  });
});

// From packages/react/test/autocomplete-touch-blur.test.tsx (2b8c1074). Ours: items as children.
describe('UI SDK autocomplete touch press', () => {
  it('a tap on a suggestion chooses it when the field loses focus before its click', async () => {
    // jsdom says the page has no focus while a field blurs to nothing.
    const hasFocus = rs.spyOn(document, 'hasFocus').mockReturnValue(true);
    const onValueChange = rs.fn();
    render(
      <Root data-testid='autocomplete' defaultOpen onValueChange={onValueChange}>
        <Input aria-label='Fruit' />
        <Content>
          <List>
            {['Apple', 'Banana'].map(fruit => (
              <Item key={fruit} value={fruit}>
                {fruit}
              </Item>
            ))}
          </List>
        </Content>
      </Root>,
    );
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    act(() => field().focus());
    const apple = screen.getByRole('option', { name: 'Apple' });
    await act(async () => {
      apple.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }),
      );
      field().blur();
    });
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    await act(async () => {
      apple.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    });
    expect(onValueChange).toHaveBeenCalledWith(
      'Apple',
      expect.objectContaining({ reason: 'item-press' }),
    );
    hasFocus.mockRestore();
  });
});
