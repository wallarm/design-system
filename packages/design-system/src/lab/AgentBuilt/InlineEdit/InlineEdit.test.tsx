import { expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  click,
  fixture,
  formatReport,
  keys,
  typeText,
} from '@wallarm-org/behaviors/testing';
import { InlineEdit, InlineEditInput, InlineEditPreview } from './index';
import { inlineEdit } from './inlineEditPrimitive';

const root = (element: { container: Element }) => element.container.firstElementChild as Element;

const renderName = (props: Parameters<typeof InlineEdit>[0] = {}) =>
  render(
    <InlineEdit aria-label='Project name' defaultValue='Atlas' data-testid='name' {...props}>
      <InlineEditPreview placeholder='Add a name' />
      <InlineEditInput />
    </InlineEdit>,
  );

const preview = () => screen.getByTestId('name--preview');
const input = () => screen.getByTestId<HTMLInputElement>('name--input');

it('InlineEdit passes checkComponent', async () => {
  const report = await checkComponent(
    // The preview is the control a person presses, so the analytics id goes on it, not the group.
    ({ 'data-analytics-id': analyticsId, ...extra }) =>
      root(
        render(
          <InlineEdit aria-label='Project name' defaultValue='Atlas' {...extra}>
            <InlineEditPreview data-analytics-id={analyticsId} />
            <InlineEditInput />
          </InlineEdit>,
        ),
      ),
    {
      name: 'InlineEdit',
      act,
      parts: {
        InlineEditPreview: (extra, part) =>
          root(
            render(
              <InlineEdit aria-label='Project name' {...extra}>
                <InlineEditPreview {...part} />
              </InlineEdit>,
            ),
          ),
        InlineEditInput: async (extra, part) => {
          const view = render(
            <InlineEdit aria-label='Project name' {...extra}>
              <InlineEditPreview />
              <InlineEditInput {...part} />
            </InlineEdit>,
          );
          const el = root(view);
          await act(() => click(el.querySelector('button') as Element));
          return el;
        },
      },
      primitive: fixture(
        inlineEdit,
        { defaultValue: 'Atlas' },
        '<root aria-label="Project name"><preview>Atlas</preview><input></input></root>',
      ),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok, formatReport(report)).toBe(true);
});

it('a click opens the field, Enter saves and focus returns to the text', async () => {
  const onValueChange = rstest.fn();
  renderName({ onValueChange });
  expect(preview().textContent).toBe('Atlas');
  expect(screen.getByRole('button', { name: 'Project name Atlas' })).toBe(preview());

  await act(() => click(preview()));
  expect(document.activeElement).toBe(input());
  expect(input().value).toBe('Atlas');
  expect(screen.getByRole('textbox', { name: 'Project name' })).toBe(input());

  input().select();
  await act(() => typeText(document, 'Orion'));
  await act(() => keys(document, ['Enter']));

  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(onValueChange.mock.calls[0]?.[0]).toBe('Orion');
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
    reason: 'input-commit',
    source: 'keyboard',
  });
  expect(screen.queryByTestId('name--input')).toBeNull();
  expect(preview().textContent).toBe('Orion');
  expect(document.activeElement).toBe(preview());
});

it('Enter on the text opens the field', async () => {
  renderName();
  act(() => preview().focus());
  await act(() => keys(document, ['Enter']));
  expect(document.activeElement).toBe(input());
});

it('Escape cancels the draft and returns focus', async () => {
  const onValueChange = rstest.fn();
  renderName({ onValueChange });
  await act(() => click(preview()));
  input().select();
  await act(() => typeText(document, 'Draft'));
  await act(() => keys(document, ['Escape']));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(preview().textContent).toBe('Atlas');
  expect(document.activeElement).toBe(preview());
});

it('blur saves without pulling focus back', async () => {
  const onValueChange = rstest.fn();
  render(
    <>
      <InlineEdit
        aria-label='Project name'
        defaultValue='Atlas'
        data-testid='name'
        onValueChange={onValueChange}
      >
        <InlineEditPreview />
        <InlineEditInput />
      </InlineEdit>
      <button type='button'>Elsewhere</button>
    </>,
  );
  await act(() => click(preview()));
  input().select();
  await act(() => typeText(document, 'Vega'));
  await act(() => click(screen.getByRole('button', { name: 'Elsewhere' })));
  expect(onValueChange.mock.calls[0]?.[0]).toBe('Vega');
  expect(preview().textContent).toBe('Vega');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Elsewhere' }));
});

it('a controlled value stays when the parent keeps it', async () => {
  const onValueChange = rstest.fn();
  render(
    <InlineEdit
      aria-label='Project name'
      value='Atlas'
      data-testid='name'
      onValueChange={onValueChange}
    >
      <InlineEditPreview />
      <InlineEditInput />
    </InlineEdit>,
  );
  await act(() => click(preview()));
  input().select();
  await act(() => typeText(document, 'Kept'));
  await act(() => keys(document, ['Enter']));
  expect(onValueChange.mock.calls[0]?.[0]).toBe('Kept');
  expect(preview().textContent).toBe('Atlas');
});

it('shows the placeholder when empty, and disabled never opens', async () => {
  renderName({ defaultValue: '', disabled: true });
  expect(preview().textContent).toBe('Add a name');
  expect(preview().hasAttribute('data-placeholder')).toBe(true);
  expect(preview().getAttribute('aria-disabled')).toBe('true');
  await act(() => click(preview()));
  expect(screen.queryByTestId('name--input')).toBeNull();
});

it('an agent can find and set it', async () => {
  const agent = createAgent();
  const onValueChange = rstest.fn();
  renderName({ onValueChange });
  const components = agent
    .snapshot()
    .filter(e => !e.offPage && e.component !== 'more' && e.component !== 'closed');
  for (const entry of components)
    expect(entry.label, `${entry.component} has no name`).toBeTruthy();
  expect(components.map(e => e.label)).toContain('Project name');

  const result = await act(() =>
    agent.act({ steps: [{ ref: 'Project name', action: 'setValue', args: ['Nova'] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(preview().textContent).toBe('Nova');
  expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'imperative', source: 'agent' });
});
