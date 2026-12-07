import { describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  click,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';
import { choiceChips } from './choiceChipsPrimitive';
import {
  ChoiceChips,
  ChoiceChipsChip,
  ChoiceChipsClear,
  ChoiceChipsCount,
  type ChoiceChipsProps,
} from './index';

const SEVERITIES = [
  { id: 'high', label: 'High', count: 12 },
  { id: 'medium', label: 'Medium', count: 4 },
  { id: 'low', label: 'Low', count: 0 },
];

const root = (element: { container: Element }) => element.container.firstElementChild as Element;

const Severity = (props: Omit<ChoiceChipsProps, 'aria-label'>) => (
  <ChoiceChips aria-label='Severity' {...props}>
    {SEVERITIES.map(item => (
      <ChoiceChipsChip key={item.id} value={item.id}>
        {item.label}
        <ChoiceChipsCount>{item.count}</ChoiceChipsCount>
      </ChoiceChipsChip>
    ))}
    <ChoiceChipsClear />
  </ChoiceChips>
);

const chip = (name: RegExp) => screen.getByRole('button', { name });
const mounted = () => act(() => settle());

describe('ChoiceChips', () => {
  it('passes checkComponent', async () => {
    const report = await checkComponent(
      extra => root(render(<Severity defaultValue={['high']} {...extra} />)),
      {
        name: 'ChoiceChips',
        pattern: 'toolbar',
        act,
        parts: {
          ChoiceChipsChip: (extra, part) =>
            root(
              render(
                <ChoiceChips aria-label='Severity' {...extra}>
                  <ChoiceChipsChip value='high' {...part}>
                    High
                  </ChoiceChipsChip>
                </ChoiceChips>,
              ),
            ),
          ChoiceChipsCount: (extra, part) =>
            root(
              render(
                <ChoiceChips aria-label='Severity' {...extra}>
                  <ChoiceChipsChip value='high'>
                    High
                    <ChoiceChipsCount {...part}>12</ChoiceChipsCount>
                  </ChoiceChipsChip>
                </ChoiceChips>,
              ),
            ),
          ChoiceChipsClear: (extra, part) =>
            root(
              render(
                <ChoiceChips aria-label='Severity' defaultValue={['high']} {...extra}>
                  <ChoiceChipsChip value='high'>High</ChoiceChipsChip>
                  <ChoiceChipsClear {...part} />
                </ChoiceChips>,
              ),
            ),
        },
        primitive: fixture(
          choiceChips,
          { defaultValue: ['high'] },
          '<root aria-label="Severity"><chip value="high">High</chip><chip value="low">Low</chip></root>',
          ['ArrowRight', 'ArrowLeft'],
        ),
      },
    );
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    expect(report.ok).toBe(true);
  });

  it('toggles several chips and names each with its count', async () => {
    const onValueChange = rstest.fn();
    render(<Severity onValueChange={onValueChange} />);
    await mounted();
    expect(chip(/^High 12$/).getAttribute('aria-pressed')).toBe('false');
    await act(() => click(chip(/^High/)));
    await act(() => click(chip(/^Medium/)));
    expect(chip(/^High/).getAttribute('aria-pressed')).toBe('true');
    expect(chip(/^Medium/).getAttribute('aria-pressed')).toBe('true');
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['high', 'medium'],
      expect.objectContaining({ reason: 'item-press', source: 'mouse' }),
    );
    await act(() => click(chip(/^High/)));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['medium'],
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('is one tab stop; arrows move and Space toggles', async () => {
    render(<Severity />);
    await mounted();
    const tabbable = SEVERITIES.map(item => chip(new RegExp(`^${item.label}`))).filter(
      el => el.tabIndex === 0,
    );
    expect(tabbable).toHaveLength(1);
    act(() => chip(/^High/).focus());
    await act(() => keys(document, ['ArrowRight']));
    expect(document.activeElement).toBe(chip(/^Medium/));
    await act(() => keys(document, ['Space']));
    expect(chip(/^Medium/).getAttribute('aria-pressed')).toBe('true');
    await act(() => keys(document, ['ArrowLeft', 'ArrowLeft']));
    // Something is selected, so the arrows wrap through Clear.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Clear' }));
    await act(() => keys(document, ['End', 'Home']));
    expect(document.activeElement).toBe(chip(/^High/));
  });

  it('shows Clear only while something is selected, and clearing keeps focus in the group', async () => {
    const onValueChange = rstest.fn();
    render(
      <Severity defaultValue={['high']} onValueChange={onValueChange} data-testid='severity' />,
    );
    await mounted();
    expect(screen.getByTestId('severity--clear').textContent).toBe('Clear');
    expect(screen.getByTestId('severity--chip-high--count').textContent).toBe('12');
    act(() => screen.getByTestId('severity--clear').focus());
    await act(() => keys(document, ['Enter']));
    expect(onValueChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'clear-press' }),
    );
    expect(screen.queryByTestId('severity--clear')).toBeNull();
    expect(chip(/^High/).getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(chip(/^High/));
  });

  it('keeps a controlled value until the parent changes it', async () => {
    const onValueChange = rstest.fn();
    const view = render(<Severity value={['low']} onValueChange={onValueChange} />);
    await mounted();
    await act(() => click(chip(/^High/)));
    expect(onValueChange).toHaveBeenLastCalledWith(['low', 'high'], expect.anything());
    expect(chip(/^High/).getAttribute('aria-pressed')).toBe('false');
    view.rerender(<Severity value={['low', 'high']} onValueChange={onValueChange} />);
    expect(chip(/^High/).getAttribute('aria-pressed')).toBe('true');
  });

  it('an agent can find it, set chips and clear them', async () => {
    const agent = createAgent();
    const onValueChange = rstest.fn();
    render(<Severity onValueChange={onValueChange} />);
    await mounted();
    const entries = agent
      .snapshot()
      .filter(
        entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
      );
    for (const entry of entries)
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries.map(entry => entry.label)).toContain('Severity');

    const set = await act(() =>
      agent.act({ steps: [{ ref: 'Severity', action: 'setValue', args: [['high', 'low']] }] }),
    );
    expect(set.ok, set.error?.message).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['high', 'low'],
      expect.objectContaining({ source: 'agent' }),
    );
    expect(chip(/^Low/).getAttribute('aria-pressed')).toBe('true');

    const bad = await act(() =>
      agent.act({ steps: [{ ref: 'Severity', action: 'setValue', args: [['critical']] }] }),
    );
    expect(bad.ok).toBe(false);

    const cleared = await act(() =>
      agent.act({ steps: [{ ref: 'Severity', action: 'clear', args: [] }] }),
    );
    expect(cleared.ok, cleared.error?.message).toBe(true);
    expect(chip(/^High/).getAttribute('aria-pressed')).toBe('false');
  });
});
