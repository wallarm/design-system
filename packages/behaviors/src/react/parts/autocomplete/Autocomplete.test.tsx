import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '../../../agent';
import { offPage } from '../../../agent/registry';
import { checkPattern } from '../../../testing';
import { Content, Group, GroupLabel, Input, Item, Label, List, Root } from './Autocomplete';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const CITIES = ['Berlin', 'Bern', 'Lisbon'];

function Fixture(props: ComponentProps<typeof Root> & { input?: ComponentProps<typeof Input> }) {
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

const field = () => screen.getByTestId('autocomplete--input') as HTMLInputElement;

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
        input={
          { 'data-analytics-id': 'city', 'data-analytics-props': '{"form":"signup"}' } as never
        }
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
});
