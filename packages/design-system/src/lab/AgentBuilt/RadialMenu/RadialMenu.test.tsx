import { describe, expect, it, rstest } from '@rstest/core';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  click,
  drag,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import { RadialMenu, RadialMenuContent, RadialMenuItem, RadialMenuTrigger } from './index';
import { type RadialMenuOptions, radialMenu } from './radialMenuPrimitive';

const ACTIONS = [
  { value: 'copy', label: 'Copy' },
  { value: 'share', label: 'Share' },
  { value: 'pin', label: 'Pin' },
  { value: 'delete', label: 'Delete' },
];

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');

const Menu = (props: Omit<RadialMenuOptions, 'radius'> & { 'data-testid'?: string }) => (
  <RadialMenu {...props}>
    <RadialMenuTrigger>Actions</RadialMenuTrigger>
    <RadialMenuContent aria-label='Actions'>
      {ACTIONS.map(action => (
        <RadialMenuItem key={action.value} value={action.value}>
          {action.label}
        </RadialMenuItem>
      ))}
    </RadialMenuContent>
  </RadialMenu>
);

const trigger = () => screen.getByRole('button', { name: 'Actions' });
const item = (name: string) => screen.getByRole('menuitem', { name });

describe('RadialMenu', () => {
  it('passes checkComponent, closed and open', async () => {
    for (const open of [false, true]) {
      const report = await checkComponent(
        ({ 'data-testid': testId, ...extra }) => {
          const view = render(
            <RadialMenu data-testid={testId}>
              <RadialMenuTrigger {...extra}>Actions</RadialMenuTrigger>
              <RadialMenuContent aria-label='Actions'>
                {ACTIONS.map(action => (
                  <RadialMenuItem key={action.value} value={action.value}>
                    {action.label}
                  </RadialMenuItem>
                ))}
              </RadialMenuContent>
            </RadialMenu>,
          );
          // Opened as a person opens it, so focus moves in as the menu pattern expects.
          if (open) {
            act(() => within(view.container).getByRole('button', { name: 'Actions' }).click());
          }
          return root(view);
        },
        {
          name: 'RadialMenu',
          // Closed, no part names a menu yet: the pattern is checked open.
          ...(open ? { pattern: 'menu' as const } : {}),
          act,
          cleanup,
          parts: {
            RadialMenuTrigger: (extra, part) =>
              root(
                render(
                  <RadialMenu {...extra}>
                    <RadialMenuTrigger {...part}>Actions</RadialMenuTrigger>
                  </RadialMenu>,
                ),
              ),
            RadialMenuContent: (extra, part) =>
              root(
                render(
                  <RadialMenu defaultOpen {...extra}>
                    <RadialMenuTrigger>Actions</RadialMenuTrigger>
                    <RadialMenuContent aria-label='Actions' {...part}>
                      <RadialMenuItem value='copy'>Copy</RadialMenuItem>
                    </RadialMenuContent>
                  </RadialMenu>,
                ),
              ),
            RadialMenuItem: (extra, part) =>
              root(
                render(
                  <RadialMenu defaultOpen {...extra}>
                    <RadialMenuTrigger>Actions</RadialMenuTrigger>
                    <RadialMenuContent aria-label='Actions'>
                      <RadialMenuItem value='copy' {...part}>
                        Copy
                      </RadialMenuItem>
                    </RadialMenuContent>
                  </RadialMenu>,
                ),
              ),
          },
          primitive: fixture(
            radialMenu,
            { defaultOpen: true },
            '<root><content aria-label="Actions">' +
              '<item value="a">A</item><item value="b">B</item><item value="c">C</item></content></root>',
            ['ArrowRight', 'ArrowLeft'],
          ),
        },
      );
      expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    }
  });

  it('opens from the keyboard on the first action, arrows go around the ring, Enter runs one', async () => {
    const onSelect = rstest.fn();
    render(<Menu onSelect={onSelect} />);
    trigger().focus();
    await act(() => keys(document, ['Enter']));
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('Copy'));
    expect(item('Copy').hasAttribute('data-highlighted')).toBe(true);
    expect(screen.getAllByRole('menuitem').filter(el => el.tabIndex === 0)).toHaveLength(1);

    await act(() => keys(document, ['ArrowRight']));
    expect(document.activeElement).toBe(item('Share'));
    await act(() => keys(document, ['ArrowDown']));
    expect(document.activeElement).toBe(item('Pin'));
    await act(() => keys(document, ['ArrowUp', 'ArrowLeft']));
    expect(document.activeElement).toBe(item('Copy'));
    await act(() => keys(document, ['ArrowLeft']));
    expect(document.activeElement).toBe(item('Delete'));

    await act(() => keys(document, ['Enter']));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toBe('delete');
    expect(onSelect.mock.calls[0]?.[1]).toMatchObject({ reason: 'item-press', source: 'keyboard' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('Escape closes without running an action and gives focus back', async () => {
    const onSelect = rstest.fn();
    const onOpenChange = rstest.fn();
    render(<Menu onSelect={onSelect} onOpenChange={onOpenChange} />);
    trigger().focus();
    await act(() => keys(document, ['Space']));
    expect(screen.getByRole('menu')).toBeTruthy();
    await act(() => keys(document, ['Escape']));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'escape-key' });
    expect(document.activeElement).toBe(trigger());
  });

  it('a click opens around the pointer with no action chosen; clicking an action runs it', async () => {
    const onSelect = rstest.fn();
    render(<Menu onSelect={onSelect} />);
    await act(() => click(trigger()));
    expect(document.activeElement).toBe(screen.getByRole('menu'));
    expect(screen.getAllByRole('menuitem').some(el => el.hasAttribute('data-highlighted'))).toBe(
      false,
    );
    await act(() => keys(document, ['ArrowUp']));
    expect(document.activeElement).toBe(item('Delete'));
    await act(() => click(item('Pin')));
    expect(onSelect.mock.calls[0]?.[0]).toBe('pin');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('pressing the trigger and dragging toward an action runs it on release', async () => {
    const onSelect = rstest.fn();
    render(<Menu onSelect={onSelect} />);
    // jsdom has no layout: the press and the ring's center are both at (0, 0).
    await act(() => drag(trigger(), { by: { x: 60, y: 0 } }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toBe('share');
    expect(onSelect.mock.calls[0]?.[1]).toMatchObject({ reason: 'pointer', source: 'mouse' });
    expect(screen.queryByRole('menu')).toBeNull();

    await act(() => drag(trigger(), { by: { x: 0, y: 60 } }));
    expect(onSelect.mock.calls[1]?.[0]).toBe('pin');
  });

  it('a release in the middle runs nothing and leaves it open', async () => {
    const onSelect = rstest.fn();
    render(<Menu onSelect={onSelect} />);
    await act(() => drag(trigger(), { by: { x: 5, y: 5 } }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('a press outside closes it and leaves focus alone', async () => {
    const onOpenChange = rstest.fn();
    render(
      <>
        <Menu onOpenChange={onOpenChange} />
        <p data-testid='elsewhere'>Elsewhere</p>
      </>,
    );
    await act(() => click(trigger()));
    await act(() => click(screen.getByTestId('elsewhere')));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onOpenChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'outside-press' });
    expect(document.activeElement).not.toBe(trigger());
  });

  it('a second click on the trigger closes it', async () => {
    render(<Menu />);
    await act(() => click(trigger()));
    await act(() => click(trigger()));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('a canceled onSelect keeps it open', async () => {
    const onSelect = rstest.fn((_value: string, details: { cancel: () => void }) =>
      details.cancel(),
    );
    render(<Menu onSelect={onSelect} defaultOpen />);
    await act(() => settle());
    await act(() => click(item('Copy')));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('cascades test ids', async () => {
    render(<Menu data-testid='quick' defaultOpen />);
    await act(() => settle());
    expect(screen.getByTestId('quick--trigger')).toBe(trigger());
    expect(screen.getByTestId('quick--content')).toBe(screen.getByRole('menu'));
    expect(screen.getByTestId('quick--item-pin')).toBe(item('Pin'));
  });

  it('an agent can open it and run an action', async () => {
    const agent = createAgent();
    const onSelect = rstest.fn();
    render(<Menu onSelect={onSelect} />);
    const entry = agent.snapshot().find(e => e.component === 'radial-menu');
    expect(entry?.label).toBe('Actions');
    const result = await agent.act({
      steps: [
        { ref: 'Actions', action: 'setOpen', args: [true] },
        { ref: 'Actions', action: 'press', args: ['Pin'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onSelect.mock.calls[0]?.[0]).toBe('pin');
  });
});
