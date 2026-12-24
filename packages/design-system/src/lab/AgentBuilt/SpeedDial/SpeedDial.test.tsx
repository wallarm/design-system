import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  click,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import { SpeedDial, SpeedDialAction, SpeedDialActions, SpeedDialTrigger, speedDial } from './index';

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');

const ACTIONS = [
  { value: 'copy', label: 'Copy' },
  { value: 'share', label: 'Share' },
  { value: 'print', label: 'Print' },
];

function Dial({
  onOpenChange,
  ...extra
}: { onOpenChange?: (open: boolean) => void } & Record<string, unknown>) {
  return (
    <SpeedDial aria-label='Quick actions' onOpenChange={onOpenChange} {...extra}>
      <SpeedDialTrigger aria-label='Open quick actions' />
      <SpeedDialActions aria-label='Quick actions list'>
        {ACTIONS.map(action => (
          <SpeedDialAction key={action.value} value={action.value}>
            {action.label}
          </SpeedDialAction>
        ))}
      </SpeedDialActions>
    </SpeedDial>
  );
}

const tick = () => act(() => settle());

describe('SpeedDial', () => {
  it('opens, moves focus to the first action and walks the row with arrows', async () => {
    render(<Dial data-testid='dial' />);
    const trigger = screen.getByTestId('dial--trigger');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('toolbar')).toBeNull();

    await act(() => click(trigger));
    await tick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const toolbar = screen.getByRole('toolbar');
    expect(trigger.getAttribute('aria-controls')).toBe(toolbar.id);
    expect(document.activeElement).toBe(screen.getByTestId('dial--action-copy'));
    expect(
      screen.getAllByRole('button').filter(b => b.closest('[role=toolbar]') && b.tabIndex === 0),
    ).toHaveLength(1);

    await act(() => keys(document, ['ArrowRight']));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Share' }));
    await act(() => keys(document, ['ArrowLeft', 'ArrowLeft']));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Print' }));
    await act(() => keys(document, ['Home']));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Copy' }));
  });

  it('closes on Escape and gives focus back to the trigger', async () => {
    const changes: unknown[] = [];
    render(<Dial data-testid='dial' onOpenChange={open => changes.push(open)} />);
    await act(() => click(screen.getByTestId('dial--trigger')));
    await tick();
    await act(() => keys(document, ['Escape']));
    await tick();
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('dial--trigger'));
    expect(changes).toEqual([true, false]);
  });

  it('closes on an outside press', async () => {
    render(<Dial data-testid='dial' />);
    await act(() => click(screen.getByTestId('dial--trigger')));
    await tick();
    await act(() => click(document.body));
    await tick();
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(screen.getByTestId('dial--trigger').getAttribute('aria-expanded')).toBe('false');
  });

  it('runs the action, closes and gives focus back to the trigger', async () => {
    let copied = 0;
    render(
      <SpeedDial aria-label='Quick actions' data-testid='dial'>
        <SpeedDialTrigger aria-label='Open quick actions' />
        <SpeedDialActions aria-label='Quick actions list'>
          <SpeedDialAction value='copy' onClick={() => copied++} data-analytics-id='copy'>
            Copy
          </SpeedDialAction>
        </SpeedDialActions>
      </SpeedDial>,
    );
    await act(() => click(screen.getByTestId('dial--trigger')));
    await tick();
    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(copy.getAttribute('data-analytics-id')).toBe('copy');
    await act(() => keys(document, ['Enter']));
    await tick();
    expect(copied).toBe(1);
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('dial--trigger'));
  });

  it('the trigger toggles it closed', async () => {
    render(<Dial data-testid='dial' />);
    const trigger = screen.getByTestId('dial--trigger');
    await act(() => click(trigger));
    await tick();
    fireEvent.click(trigger);
    await tick();
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('passes checkComponent', async () => {
    const markup =
      '<root aria-label="Quick actions"><trigger aria-label="Open">+</trigger><actions aria-label="Actions"><action value="a">A</action><action value="b">B</action></actions></root>';
    const report = await checkComponent(extra => root(render(<Dial {...extra} defaultOpen />)), {
      name: 'SpeedDial',
      pattern: 'toolbar',
      act,
      parts: {
        SpeedDialTrigger: (extra, part) =>
          root(
            render(
              <SpeedDial aria-label='Quick actions' {...extra}>
                <SpeedDialTrigger aria-label='Open quick actions' {...part} />
              </SpeedDial>,
            ),
          ),
        SpeedDialActions: (extra, part) =>
          root(
            render(
              <SpeedDial aria-label='Quick actions' defaultOpen {...extra}>
                <SpeedDialTrigger aria-label='Open quick actions' />
                <SpeedDialActions aria-label='Quick actions list' {...part}>
                  <SpeedDialAction value='copy'>Copy</SpeedDialAction>
                </SpeedDialActions>
              </SpeedDial>,
            ),
          ),
        SpeedDialAction: (extra, part) =>
          root(
            render(
              <SpeedDial aria-label='Quick actions' defaultOpen {...extra}>
                <SpeedDialTrigger aria-label='Open quick actions' />
                <SpeedDialActions aria-label='Quick actions list'>
                  <SpeedDialAction value='copy' {...part}>
                    Copy
                  </SpeedDialAction>
                </SpeedDialActions>
              </SpeedDial>,
            ),
          ),
      },
      primitive: fixture(speedDial, { defaultOpen: true }, markup, [
        'ArrowRight',
        'ArrowLeft',
        'Home',
        'End',
      ]),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    expect(report.ok).toBe(true);
  });

  it('an agent can open it and press an action', async () => {
    const agent = createAgent();
    let shared = 0;
    render(
      <SpeedDial aria-label='Quick actions'>
        <SpeedDialTrigger aria-label='Open quick actions' />
        <SpeedDialActions aria-label='Quick actions list'>
          <SpeedDialAction value='share' onClick={() => shared++}>
            Share
          </SpeedDialAction>
        </SpeedDialActions>
      </SpeedDial>,
    );
    const entries = agent
      .snapshot()
      .filter(e => !e.offPage && e.component !== 'more' && e.component !== 'closed');
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map(e => e.label)).toContain('Quick actions');
    const result = await agent.act({
      steps: [
        { ref: 'Quick actions', action: 'setOpen', args: [true] },
        { ref: 'Quick actions', action: 'press', args: ['Share'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(shared).toBe(1);
  });
});
