// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/react/test/token-input.test.tsx (titles upstream's), on RTL's render; hosts are
// found by `data-token-id` and parts by test id, not `data-slot`. Upstream's
// `createTokenInputController` is our `createController`. Ours: the test-id cascade, the editor's
// role and name, the analytics attributes and an agent's insert.
import { Activity, type ReactNode } from 'react';

import { afterEach, beforeAll, describe, expect, rs, test } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { createAgent } from '../../../agent';
import { offPage } from '../../../agent/registry';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import { createController } from '../../../kernel/controller';
import { fromText } from '../../../primitives/tokenInput/tokenInputModel';
import type { TokenInputApi } from '../../../primitives/tokenInput/tokenInputPrimitive';
import { byTestId } from '../../../tests/dom';
import type { Token } from '../../../text/textEditor';
import { Editor, FormInput, Root, Token as TokenPart, TokenRemove } from './TokenInput';

beforeAll(() => setAnnouncer(() => undefined));
afterEach(() => {
  cleanup();
  offPage.clear();
});

const renderToken = (token: Token) => <TokenPart>{token.label}</TokenPart>;

function mount(element: ReactNode) {
  const view = render(element);
  return (next: ReactNode) => view.rerender(next);
}

// What each host shows, and what it reads as: its content, then its kind.
const hosts = () => [...document.querySelectorAll('[data-token-id]')].map(host => host.textContent);
const tokenParts = () => screen.queryAllByTestId('tokens--token');
const editor = () => screen.getByTestId('tokens--editor');

test('tokens a token input starts with show only what renderToken renders', () => {
  const controller = createController<TokenInputApi>();
  const defaultValue = fromText('Open [@routes.ts](file:routes.ts) and [@app.ts](file:app.ts)');
  mount(
    <Root
      data-testid='tokens'
      defaultValue={defaultValue}
      controller={controller}
      renderToken={renderToken}
    >
      <Editor aria-label='Prompt' />
    </Root>,
  );
  expect(hosts()).toEqual(['routes.ts file', 'app.ts file']);
  expect(tokenParts()).toHaveLength(2);
  expect(controller.getText()).toBe('Open [@routes.ts](file:routes.ts) and [@app.ts](file:app.ts)');
});

test('tokens show their label again when renderToken goes, and its content when it comes back', () => {
  const defaultValue = fromText('[@routes.ts](file:routes.ts)');
  const rerender = mount(
    <Root data-testid='tokens' defaultValue={defaultValue} renderToken={renderToken}>
      <Editor aria-label='Prompt' />
    </Root>,
  );
  rerender(
    <Root data-testid='tokens' defaultValue={defaultValue}>
      <Editor aria-label='Prompt' />
    </Root>,
  );
  expect(hosts()).toEqual(['routes.ts file']);
  expect(tokenParts()).toHaveLength(0);
  rerender(
    <Root data-testid='tokens' defaultValue={defaultValue} renderToken={renderToken}>
      <Editor aria-label='Prompt' />
    </Root>,
  );
  expect(hosts()).toEqual(['routes.ts file']);
  expect(tokenParts()).toHaveLength(1);
});

test('tokens changed, removed and added after mount show only what renderToken renders', () => {
  const controller = createController<TokenInputApi>();
  mount(
    <Root
      data-testid='tokens'
      defaultValue={fromText('[@routes.ts](file:routes.ts)')}
      controller={controller}
      renderToken={renderToken}
    >
      <Editor aria-label='Prompt' />
    </Root>,
  );
  const [token] = controller
    .getValue()
    .flatMap(segment => (typeof segment === 'string' ? [] : [segment]));
  const id = token?.id ?? '';
  act(() => {
    controller.updateToken(id, { label: 'router.ts' });
  });
  expect(hosts()).toEqual(['router.ts file']);
  act(() => {
    controller.removeToken(id);
  });
  expect(hosts()).toEqual([]);
  act(() => {
    controller.undo();
  });
  expect(hosts()).toEqual(['router.ts file']);
  act(() => {
    controller.insert({ type: 'file', value: 'app.ts', label: 'app.ts' });
  });
  expect(hosts()).toEqual(['router.ts file', 'app.ts file']);
});

const pressEnter = () => {
  const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  act(() => {
    editor().dispatchEvent(event);
  });
  return event;
};

test('with nothing to submit, Enter is left to start a new line', () => {
  mount(
    <Root data-testid='tokens' defaultValue={fromText('Ask Hollis')}>
      <Editor aria-label='Message' />
    </Root>,
  );
  expect(pressEnter().defaultPrevented).toBe(false);
});

test('Enter calls onSubmit with the value', () => {
  const submitted: unknown[] = [];
  const onSubmit = (value: unknown) => {
    submitted.push(value);
  };
  mount(
    <Root data-testid='tokens' defaultValue={fromText('Ask Hollis')} onSubmit={onSubmit}>
      <Editor aria-label='Message' />
    </Root>,
  );
  expect(pressEnter().defaultPrevented).toBe(true);
  expect(submitted).toEqual([fromText('Ask Hollis')]);
});

test('Enter submits the form a token input is in', () => {
  let submits = 0;
  const onFormSubmit = (event: { preventDefault(): void }) => {
    event.preventDefault();
    submits++;
  };
  mount(
    <form onSubmit={onFormSubmit}>
      <Root data-testid='tokens' defaultValue={fromText('Ask Hollis')} name='message'>
        <Editor aria-label='Message' />
        <FormInput />
      </Root>
    </form>,
  );
  expect(pressEnter().defaultPrevented).toBe(true);
  expect(submits).toBe(1);
});

describe('ours', () => {
  test('test ids cascade to the editor, the tokens, their remove parts and the form input', () => {
    const renderRemovable = (token: Token) => (
      <TokenPart>
        {token.label}
        <TokenRemove />
      </TokenPart>
    );
    mount(
      <Root
        data-testid='tokens'
        name='prompt'
        defaultValue={fromText('Ask [@Ada](mention:ada)')}
        renderToken={renderRemovable}
      >
        <Editor aria-label='Prompt' />
        <FormInput />
      </Root>,
    );
    expect(screen.getByTestId('tokens').tagName).toBe('DIV');
    expect(editor().getAttribute('contenteditable')).toBe('true');
    expect(tokenParts()).toHaveLength(1);
    expect(tokenParts()[0]?.getAttribute('data-token-type')).toBe('mention');
    expect(screen.getByTestId('tokens--token-remove').getAttribute('aria-hidden')).toBe('true');
    expect(byTestId('tokens--form-input', HTMLTextAreaElement).value).toBe(
      'Ask [@Ada](mention:ada)',
    );
  });

  test('the editor is a multiline textbox named by its label', () => {
    mount(
      <Root data-testid='tokens'>
        <Editor aria-label='Prompt' placeholder='Ask anything' />
      </Root>,
    );
    const textbox = screen.getByRole('textbox', { name: 'Prompt' });
    expect(textbox).toBe(editor());
    expect(textbox.getAttribute('aria-multiline')).toBe('true');
    expect(textbox.getAttribute('aria-placeholder')).toBe('Ask anything');
    expect(textbox.hasAttribute('data-empty')).toBe(true);
  });

  test('a server render shows the first value in the editor', () => {
    const html = renderToString(
      <Root data-testid='tokens' defaultValue={fromText('Ask [@Ada](mention:ada)')}>
        <Editor aria-label='Prompt' />
      </Root>,
    );
    expect(html).toContain('data-testid="tokens--editor"');
    expect(html).toContain('data-token-type="mention"');
    expect(html).toContain('<span>Ada</span>');
  });

  test('data-analytics-id and data-analytics-props on the editor land on the contenteditable', () => {
    mount(
      <Root data-testid='tokens'>
        <Editor
          aria-label='Prompt'
          data-analytics-id='prompt'
          data-analytics-props='{"page":"chat"}'
        />
      </Root>,
    );
    const node = editor();
    expect(node.getAttribute('contenteditable')).toBe('true');
    expect(node.getAttribute('data-analytics-id')).toBe('prompt');
    expect(node.getAttribute('data-analytics-props')).toBe('{"page":"chat"}');
  });

  // Upstream subscribes once at creation; ours subscribes while connected, so a value set while
  // a hidden <Activity> disconnected the instance is taken up when it connects again.
  test('a controlled value changed while hidden in an Activity is what later edits build on', async () => {
    const controller = createController<TokenInputApi>();
    const onValueChange = rs.fn();
    const field = (mode: 'visible' | 'hidden', value: string[]) => (
      <Activity mode={mode}>
        <Root
          data-testid='tokens'
          value={value}
          onValueChange={onValueChange}
          controller={controller}
        >
          <Editor aria-label='Prompt' />
        </Root>
      </Activity>
    );
    const rerender = mount(field('visible', ['hello']));
    await act(async () => undefined);
    rerender(field('hidden', ['hello']));
    await act(async () => undefined);
    rerender(field('hidden', ['bye']));
    await act(async () => undefined);
    rerender(field('visible', ['bye']));
    await act(async () => undefined);
    expect(editor().textContent).toBe('bye');
    act(() => {
      controller.insert('X');
    });
    expect(onValueChange).toHaveBeenLastCalledWith(['byeX'], expect.anything());
    act(() => {
      controller.undo();
    });
    expect(onValueChange).toHaveBeenLastCalledWith(['bye'], expect.anything());
  });

  test('an agent insert reports source agent', async () => {
    const onValueChange = rs.fn();
    const agent = createAgent();
    render(
      <Root data-testid='tokens' onValueChange={onValueChange}>
        <Editor aria-label='Prompt' />
      </Root>,
    );
    await act(async () => undefined);
    const entry = agent.snapshot().find(component => component.component === 'token-input');
    expect(entry).toBeDefined();
    let outcome: unknown;
    await act(async () => {
      outcome = await agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'insert', args: ['Hello'] }],
      });
    });
    expect(outcome).toMatchObject({ ok: true });
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['Hello'],
      expect.objectContaining({ source: 'agent', reason: 'imperative' }),
    );
    expect(editor().textContent).toContain('Hello');
  });
});

// From packages/react/test/token-input-caret-after-token.test.tsx (ce1138f1).
test('a caret right after a final token sits after the anchor that follows it', () => {
  const controller = createController<TokenInputApi>();
  mount(
    <Root
      data-testid='tokens'
      defaultValue={fromText('Hi [@a.ts](file:a.ts)')}
      controller={controller}
      renderToken={renderToken}
    >
      <Editor aria-label='Prompt' />
    </Root>,
  );
  act(() => controller.focus({ at: 'end' }));
  const selection = document.getSelection();
  const host = document.querySelector('[data-token-id]');
  expect(selection?.anchorNode).toBe(host?.nextSibling);
  expect(selection?.anchorOffset).toBe(1);
});
