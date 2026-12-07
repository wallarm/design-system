import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { type TreeItemData, tree } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, click, fixture, formatReport, keys } from '@wallarm-org/behaviors/testing';
import {
  CheckboxTree,
  CheckboxTreeCheckbox,
  CheckboxTreeItem,
  type CheckboxTreeProps,
  CheckboxTreeToggle,
} from './index';

const ITEMS: TreeItemData[] = [
  {
    value: 'api',
    label: 'API',
    children: [
      { value: 'get', label: 'GET' },
      { value: 'post', label: 'POST' },
    ],
  },
  { value: 'web', label: 'Web' },
];

const root = (element: { container: Element }) => element.container.firstElementChild as Element;

function Tree(props: Partial<CheckboxTreeProps>) {
  return (
    <CheckboxTree aria-label='Endpoints' items={ITEMS} {...props}>
      {row => (
        <CheckboxTreeItem key={row.item.value} value={row.item.value}>
          <CheckboxTreeToggle />
          <CheckboxTreeCheckbox />
          {row.item.label}
        </CheckboxTreeItem>
      )}
    </CheckboxTree>
  );
}

const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));
const item = (name: string) => screen.getByRole('treeitem', { name });

it('CheckboxTree passes checkComponent', async () => {
  const report = await checkComponent(
    extra => root(render(<Tree defaultExpanded={['api']} {...extra} />)),
    {
      name: 'CheckboxTree',
      pattern: 'tree',
      act,
      parts: {
        CheckboxTreeItem: (extra, part) =>
          root(
            render(
              <CheckboxTree aria-label='Endpoints' items={ITEMS} {...extra}>
                {row => (
                  <CheckboxTreeItem
                    key={row.item.value}
                    value={row.item.value}
                    {...(row.item.value === 'web' ? part : {})}
                  >
                    {row.item.label}
                  </CheckboxTreeItem>
                )}
              </CheckboxTree>,
            ),
          ),
        CheckboxTreeToggle: (extra, part) =>
          root(
            render(
              <CheckboxTree aria-label='Endpoints' items={ITEMS} {...extra}>
                {row => (
                  <CheckboxTreeItem key={row.item.value} value={row.item.value}>
                    {row.item.value === 'api' ? <CheckboxTreeToggle {...part} /> : null}
                    {row.item.label}
                  </CheckboxTreeItem>
                )}
              </CheckboxTree>,
            ),
          ),
        CheckboxTreeCheckbox: (extra, part) =>
          root(
            render(
              <CheckboxTree aria-label='Endpoints' items={ITEMS} {...extra}>
                {row => (
                  <CheckboxTreeItem key={row.item.value} value={row.item.value}>
                    {row.item.value === 'web' ? <CheckboxTreeCheckbox {...part} /> : null}
                    {row.item.label}
                  </CheckboxTreeItem>
                )}
              </CheckboxTree>,
            ),
          ),
      },
      primitive: fixture(
        tree,
        { items: ITEMS, defaultExpanded: ['api'] },
        '<root aria-label="Endpoints"><item value="api"><row>API</row></item><item value="get"><row>GET</row></item><item value="post"><row>POST</row></item><item value="web"><row>Web</row></item></root>',
        ['ArrowRight', 'ArrowLeft'],
      ),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
});

it('checking a branch checks its leaves and reports leaf ids', async () => {
  const onValueChange = rstest.fn();
  render(<Tree data-testid='endpoints' defaultExpanded={['api']} onValueChange={onValueChange} />);
  await tick();
  await act(() => click(screen.getByTestId('endpoints--item-api--checkbox')));
  expect(onValueChange).toHaveBeenLastCalledWith(
    ['get', 'post'],
    expect.objectContaining({ reason: 'item-press' }),
  );
  expect(item('API').getAttribute('aria-checked')).toBe('true');
  expect(item('GET').getAttribute('aria-checked')).toBe('true');
  expect(item('Web').getAttribute('aria-checked')).toBe('false');
});

it('a branch is mixed while only some leaves are checked', async () => {
  render(<Tree defaultExpanded={['api']} defaultValue={['get']} />);
  await tick();
  expect(item('API').getAttribute('aria-checked')).toBe('mixed');
  expect(item('POST').getAttribute('aria-checked')).toBe('false');
});

it('controlled value wins until the parent changes it', async () => {
  const onValueChange = rstest.fn();
  const view = render(
    <Tree defaultExpanded={['api']} value={['web']} onValueChange={onValueChange} />,
  );
  await tick();
  item('GET').focus();
  await act(() => keys(document, ['Space']));
  expect(onValueChange).toHaveBeenLastCalledWith(['get', 'web'], expect.anything());
  expect(item('GET').getAttribute('aria-checked')).toBe('false');
  view.rerender(
    <Tree defaultExpanded={['api']} value={['web', 'get']} onValueChange={onValueChange} />,
  );
  expect(item('GET').getAttribute('aria-checked')).toBe('true');
  expect(item('API').getAttribute('aria-checked')).toBe('mixed');
});

it('arrows move focus, open and close branches; Space checks; one tab stop', async () => {
  render(<Tree />);
  await tick();
  expect(screen.getAllByRole('treeitem').filter(el => el.tabIndex === 0)).toHaveLength(1);
  expect(screen.queryByRole('treeitem', { name: 'GET' })).toBeNull();

  await act(() => keys(document, ['Tab']));
  expect(document.activeElement).toBe(item('API'));
  await act(() => keys(document, ['ArrowRight']));
  expect(item('API').getAttribute('aria-expanded')).toBe('true');
  await act(() => keys(document, ['ArrowDown']));
  expect(document.activeElement).toBe(item('GET'));
  await act(() => keys(document, ['Space']));
  expect(item('GET').getAttribute('aria-checked')).toBe('true');
  expect(item('API').getAttribute('aria-checked')).toBe('mixed');
  await act(() => keys(document, ['End']));
  expect(document.activeElement).toBe(item('Web'));
  await act(() => keys(document, ['Home', 'ArrowLeft']));
  expect(item('API').getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('treeitem', { name: 'GET' })).toBeNull();
});

it('test ids cascade per item', async () => {
  render(<Tree data-testid='endpoints' defaultExpanded={['api']} />);
  await tick();
  expect(screen.getByTestId('endpoints--item-get')).toBe(item('GET'));
  expect(screen.getByTestId('endpoints--item-api--checkbox').getAttribute('data-state')).toBe(
    'unchecked',
  );
  expect(screen.getByTestId('endpoints--item-api--toggle')).toBeTruthy();
});

it('an agent can find the tree and check leaves', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  render(<Tree defaultExpanded={['api']} onValueChange={onValueChange} />);
  await tick();
  const entry = agent.snapshot().find(e => e.label === 'Endpoints');
  expect(entry?.actions).toContain('setChecked');
  const result = await agent.act({
    steps: [{ ref: 'Endpoints', action: 'setChecked', args: [['post']] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(onValueChange).toHaveBeenLastCalledWith(
    ['post'],
    expect.objectContaining({ source: 'agent' }),
  );
  expect(item('API').getAttribute('aria-checked')).toBe('mixed');
});
