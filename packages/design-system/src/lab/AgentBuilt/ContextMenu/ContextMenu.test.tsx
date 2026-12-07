import type React from 'react';
import { expect, it, rstest } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';
import {
  ContextMenu,
  ContextMenuArea,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
} from './index';

const root = (view: { container: Element }) => view.container.firstElementChild as Element;
const tick = () => act(() => settle());

function Example({
  testId,
  area = {},
  onSelect = () => undefined,
  onWrap = () => undefined,
}: {
  testId?: string | undefined;
  area?: object;
  onSelect?: (value: string) => void;
  onWrap?: (checked: boolean) => void;
}) {
  const copy = () => onSelect('copy');
  const csv = () => onSelect('csv');
  return (
    <ContextMenu data-testid={testId}>
      <ContextMenuArea aria-label='Request log' {...area}>
        Right click a request
      </ContextMenuArea>
      <ContextMenuContent>
        <ContextMenuItem value='copy' onSelect={copy}>
          Copy
        </ContextMenuItem>
        <ContextMenuCheckboxItem value='wrap' onCheckedChange={onWrap}>
          Wrap lines
        </ContextMenuCheckboxItem>
        <ContextMenuSeparator />
        <ContextMenuSub value='export'>
          <ContextMenuSubTrigger>Export</ContextMenuSubTrigger>
          <ContextMenuContent>
            <ContextMenuItem value='csv' onSelect={csv}>
              As CSV
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  );
}

const openAt = async (x: number, y: number, area?: Element) => {
  fireEvent.contextMenu(area ?? screen.getByRole('group', { name: 'Request log' }), {
    clientX: x,
    clientY: y,
  });
  await tick();
};

type RootExtra = {
  'data-testid'?: string;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
} & object;
// The area is the root: the test id goes on ContextMenu, everything else on the area.
const split = ({ 'data-testid': testId, ...area }: RootExtra) => ({ testId, area });

function Open({
  extra,
  content = {},
  children,
}: {
  extra: RootExtra;
  content?: object;
  children: React.ReactNode;
}) {
  const { testId, area } = split(extra);
  return (
    <ContextMenu data-testid={testId}>
      <ContextMenuArea aria-label='Request log' {...area} />
      <ContextMenuContent {...content}>{children}</ContextMenuContent>
    </ContextMenu>
  );
}

const openPart = async (element: React.ReactElement) => {
  const el = root(render(element));
  await openAt(1, 1, el);
  return el;
};

it('ContextMenu passes checkComponent, closed and open', async () => {
  for (const open of [false, true]) {
    cleanup();
    const report = await checkComponent(
      async extra => {
        const { testId, area } = split(extra);
        const el = root(render(<Example testId={testId} area={area} />));
        if (open) await openAt(10, 20, el);
        return el;
      },
      {
        name: 'ContextMenu',
        act,
        // An open menu would close on the next part's right click: one menu on the page at a time.
        cleanup,
        parts: {
          ContextMenuContent: (r, part) =>
            openPart(
              <Open extra={r} content={part}>
                <ContextMenuItem value='a'>A</ContextMenuItem>
              </Open>,
            ),
          ContextMenuItem: (r, part) =>
            openPart(
              <Open extra={r}>
                <ContextMenuItem value='a' {...part}>
                  A
                </ContextMenuItem>
              </Open>,
            ),
          ContextMenuCheckboxItem: (r, part) =>
            openPart(
              <Open extra={r}>
                <ContextMenuCheckboxItem value='a' {...part}>
                  A
                </ContextMenuCheckboxItem>
              </Open>,
            ),
          ContextMenuSeparator: (r, part) =>
            openPart(
              <Open extra={r}>
                <ContextMenuItem value='a'>A</ContextMenuItem>
                <ContextMenuSeparator {...part} />
              </Open>,
            ),
          ContextMenuSubTrigger: (r, part) =>
            openPart(
              <Open extra={r}>
                <ContextMenuSub value='s'>
                  <ContextMenuSubTrigger {...part}>More</ContextMenuSubTrigger>
                  <ContextMenuContent>
                    <ContextMenuItem value='a'>A</ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenuSub>
              </Open>,
            ),
        },
      },
    );
    expect(formatReport(report), formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  }
});

it('a right click opens the menu at the pointer and passes the menu pattern', async () => {
  const view = render(<Example testId='cm' />);
  await openAt(40, 60);
  const menu = screen.getByRole('menu');
  expect(menu.getAttribute('data-state')).toBe('open');
  const positioner = menu.parentElement as HTMLElement;
  expect(positioner.style.getPropertyValue('--x')).toBe('40px');
  expect(screen.getByTestId('cm--item-copy').textContent).toBe('Copy');
  expect(screen.getByTestId('cm--checkbox-item-wrap').getAttribute('aria-checked')).toBe('false');
  expect(screen.getByTestId('cm--sub-export--trigger-item').getAttribute('aria-haspopup')).toBe(
    'menu',
  );
  await act(async () => checkPattern(menu, 'menu', { act }));
  view.unmount();
});

it('Shift+F10 and the menu key open it from the keyboard, first item highlighted; Escape closes', async () => {
  render(<Example />);
  const area = screen.getByRole('group', { name: 'Request log' });
  for (const key of ['Shift+F10', 'ContextMenu']) {
    area.focus();
    await act(() => keys(document, [key]));
    await tick();
    const menu = screen.getByRole('menu');
    expect(menu.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('menuitem', { name: 'Copy' }).id,
    );
    await act(() => keys(document, ['Escape']));
    await tick();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(area);
  }
});

it('selecting an item calls it and closes; the checkable item toggles and stays open', async () => {
  const onSelect = rstest.fn();
  const onWrap = rstest.fn();
  render(<Example onSelect={onSelect} onWrap={onWrap} />);
  await openAt(5, 5);
  const wrap = screen.getByRole('menuitemcheckbox', { name: 'Wrap lines' });
  fireEvent.click(wrap);
  await tick();
  expect(onWrap).toHaveBeenLastCalledWith(true, expect.anything());
  expect(wrap.getAttribute('aria-checked')).toBe('true');
  expect(screen.getByRole('menu')).toBeTruthy();
  fireEvent.click(screen.getByRole('menuitem', { name: 'Copy' }));
  await tick();
  expect(onSelect).toHaveBeenCalledWith('copy');
  expect(screen.queryByRole('menu')).toBeNull();
});

it('ArrowRight on the submenu trigger opens the submenu; its item selects and closes all', async () => {
  const onSelect = rstest.fn();
  render(<Example onSelect={onSelect} />);
  const area = screen.getByRole('group', { name: 'Request log' });
  area.focus();
  await act(() => keys(document, ['Shift+F10']));
  await tick();
  const menu = screen.getByRole('menu');
  await act(() => keys(document, ['ArrowDown', 'ArrowDown', 'ArrowRight']));
  await tick();
  const sub = screen.getAllByRole('menu').find(el => el !== menu) as HTMLElement;
  expect(sub).toBeTruthy();
  expect(sub.getAttribute('aria-activedescendant')).toBe(
    screen.getByRole('menuitem', { name: 'As CSV' }).id,
  );
  await act(() => keys(document, ['Enter']));
  await tick();
  expect(onSelect).toHaveBeenCalledWith('csv');
  expect(screen.queryByRole('menu')).toBeNull();
});

it('an agent can open it and toggle the checkable item', async () => {
  const agent = createAgent();
  const onWrap = rstest.fn();
  render(<Example onWrap={onWrap} />);
  await openAt(1, 1);
  const entries = agent
    .snapshot()
    .filter(e => !e.offPage && e.component !== 'more' && e.component !== 'closed');
  for (const entry of entries)
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  const result = await agent.act({
    steps: [{ ref: 'Request log', action: 'setChecked', args: ['wrap', true] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(onWrap).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'agent' }));
});
