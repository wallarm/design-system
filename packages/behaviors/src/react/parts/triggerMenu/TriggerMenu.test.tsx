// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/react/test/trigger-menu-kept-empty.test.tsx, token-input-trigger-menu-aria.test.tsx,
// agent-trigger-menu-editor-name.test.tsx and agent-trigger-menu-read-only.test.tsx (titles
// upstream's), on RTL's render. Ours: parts take no render functions, so the kept-empty case picks
// its Empty with `useTriggerMenuState`; the named-by-field case labels its textarea with a
// `<label>` (our Field has no control part); the editor is located by test id, not data-slot.
// Ours besides: Review Focus 4, the pattern check, analytics attributes and test ids.
import { type ReactNode, useState } from 'react';

import { afterEach, describe, expect, it, rstest } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { createAgent } from '../../../agent';
import { offPage } from '../../../agent/registry';
import type { ListItemData } from '../../../collections/listData';
import type { TriggerDefinition } from '../../../primitives/triggerMenu/triggerMenuPrimitive';
import { checkPattern, keys, trustedEvent, typeText } from '../../../testing';
import { byTestId, defined, query } from '../../../tests/dom';
import { textFieldAdapter } from '../../../text/caret';
import type { TextEditorAdapter } from '../../../text/textEditor';
import {
  Content as DialogContent,
  Root as DialogRoot,
  Title as DialogTitle,
} from '../dialog/Dialog';
import { Editor as TokenInputEditor, Root as TokenInputRoot } from '../tokenInput/TokenInput';
import {
  Content,
  Empty,
  Hint,
  Input,
  List,
  Root,
  Status,
  useTriggerMenuState,
} from './TriggerMenu';

Element.prototype.getAnimations ??= () => [];

afterEach(() => {
  cleanup();
  offPage.clear();
});

const field = () => byTestId('menu--input', HTMLTextAreaElement);

// Ours: an Empty shown only for one trigger, as upstream's render function picks it.
function EmptyFor({ trigger, children }: { trigger: string; children: ReactNode }) {
  const current = useTriggerMenuState(state => state.trigger);
  return current === trigger ? <Empty>{children}</Empty> : null;
}

describe('TriggerMenu parts', () => {
  it('a kept content whose empty part shows for one trigger closes on no matches for another', async () => {
    const changes: boolean[] = [];
    const onOpenChange = (open: boolean) => changes.push(open);
    render(
      <Root
        data-testid='menu'
        triggers={[
          { char: '@', items: ['Ada', 'Kai'] },
          { char: '/', items: ['help', 'invite'] },
        ]}
        onOpenChange={onOpenChange}
      >
        <Input aria-label='Message' />
        <Content keepMounted>
          <EmptyFor trigger='@'>No one found.</EmptyFor>
          <List />
        </Content>
      </Root>,
    );
    field().focus();
    await act(() => typeText(document, '@zz'));
    await act(() => keys(document, ['Escape', 'Space']));
    changes.length = 0;
    await act(() => typeText(document, '/zz'));
    expect(changes.at(-1)).toBe(false);
  });

  it.each([
    ['after', 'editor-first'],
    ['before', 'menu-first'],
  ])('a trigger menu %s the editor marks it from mount', async (_, order) => {
    const menu = (
      <Root key='menu' triggers={[{ char: '@', type: 'mention', items: ['Ada'] }]}>
        <Content>
          <List />
        </Content>
      </Root>
    );
    const editor = <TokenInputEditor key='editor' aria-label='Message' />;
    render(
      <TokenInputRoot data-testid='tokens'>
        {order === 'editor-first' ? [editor, menu] : [menu, editor]}
      </TokenInputRoot>,
    );
    await act(async () => undefined);
    const editorEl = screen.getByTestId('tokens--editor');
    expect(editorEl.getAttribute('aria-autocomplete')).toBe('list');
    expect(editorEl.getAttribute('aria-haspopup')).toBe('listbox');
  });

  it('a trigger menu connected through its editor is named by that field', async () => {
    function Example() {
      const [editor, setEditor] = useState<TextEditorAdapter>();
      const connect = (el: HTMLTextAreaElement | null) => {
        if (el && editor?.element !== el) setEditor(textFieldAdapter(el));
      };
      return (
        <Root editor={editor} triggers={[{ char: '@', items: [] }]}>
          <label>
            Notes
            <textarea ref={connect} />
          </label>
          <Status />
          <Content>
            <List />
          </Content>
        </Root>
      );
    }
    render(<Example />);
    await act(async () => undefined);
    expect(createAgent().snapshot()).toContainEqual(
      expect.objectContaining({ component: 'trigger-menu', label: 'Notes' }),
    );
  });

  function Connected() {
    const [editor, setEditor] = useState<TextEditorAdapter>();
    const connect = (el: HTMLTextAreaElement | null) => {
      if (el && editor?.element !== el) setEditor(textFieldAdapter(el));
    };
    return (
      <Root editor={editor} triggers={[{ char: '@', items: [] }]}>
        <textarea aria-label='Message' readOnly defaultValue='Hi ' ref={connect} />
        <Status />
      </Root>
    );
  }

  const views: Record<string, ReactNode> = {
    'a read-only TriggerMenuInput': (
      <Root triggers={[{ char: '@', items: [] }]}>
        <Input aria-label='Message' readOnly defaultValue='Hi ' />
      </Root>
    ),
    'a read-only field connected through its editor': <Connected />,
  };

  it.each(
    Object.entries(views).flatMap(([name, view]) => [
      { action: 'setOpen', args: [true], name, view },
      { action: 'insert', args: ['Hello'], name, view },
    ]),
  )("an agent's $action leaves $name as it is", async ({ action, args, view }) => {
    render(view);
    const textarea = query(document, 'textarea', HTMLTextAreaElement);
    textarea.focus();
    const agent = createAgent();
    const menu = agent.snapshot().find(entry => entry.component === 'trigger-menu');
    let ok: boolean | undefined;
    await act(async () => {
      ok = (await agent.act({ steps: [{ ref: menu?.ref ?? '', action, args }] })).ok;
    });
    expect({ ok, value: textarea.value, disabled: menu?.disabled }).toEqual({
      ok: false,
      value: 'Hi ',
      disabled: true,
    });
  });

  it.each([
    [false, true],
    [true, undefined],
  ])(
    'a trigger menu on an editor with contenteditable=%s reads disabled: %s',
    async (editable, disabled) => {
      function RichText() {
        const [editor, setEditor] = useState<TextEditorAdapter>();
        const connect = (element: HTMLDivElement | null) => {
          if (element && editor?.element !== element) {
            setEditor({
              element,
              textBefore: () => ({ text: '', offset: 0 }),
              selection: () => ({ start: 0, end: 0 }),
              rectAt: () => null,
              replace: () => {
                element.textContent += '!';
              },
              subscribe: () => () => undefined,
              composing: () => false,
            });
          }
        };
        return (
          <Root editor={editor} triggers={[{ char: '@', items: [] }]}>
            <div
              aria-label='Notes'
              contentEditable={editable}
              suppressContentEditableWarning
              ref={connect}
            />
            <Status />
          </Root>
        );
      }
      render(<RichText />);
      await act(async () => undefined);
      const menu = createAgent()
        .snapshot()
        .find(entry => entry.component === 'trigger-menu');
      expect(menu?.disabled).toBe(disabled);
    },
  );
});

// Ours.
describe('TriggerMenu triggers', () => {
  function Menu({
    onOpenChange,
  }: {
    onOpenChange: (open: boolean, details: { reason: string }) => void;
  }) {
    return (
      <Root
        data-testid='menu'
        triggers={[
          { char: '/', items: ['help', 'invite'] },
          { char: '@', items: ['Ada', 'Kai'] },
        ]}
        onOpenChange={onOpenChange}
      >
        <Input aria-label='Message' />
        <Content data-testid='menu--content'>
          <List />
        </Content>
      </Root>
    );
  }

  it('a slash inside a word or URL and an at inside an email open nothing', async () => {
    const calls: { open: boolean; reason: string }[] = [];
    const onOpenChange = (open: boolean, details: { reason: string }) =>
      calls.push({ open, reason: details.reason });
    render(<Menu onOpenChange={onOpenChange} />);
    const textarea = field();
    textarea.focus();
    await act(() => typeText(document, 'see http://a.b/c'));
    await act(() => typeText(document, ' mail ada@wallarm.com'));
    expect(calls).toEqual([]);
    // A `/` an input method is still composing.
    await act(async () => {
      textarea.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      textarea.value += ' /';
      textarea.dispatchEvent(
        trustedEvent(
          new InputEvent('input', {
            bubbles: true,
            isComposing: true,
            inputType: 'insertCompositionText',
            data: ' /',
          }),
        ),
      );
      await new Promise(resolve => setTimeout(resolve));
    });
    expect(calls).toEqual([]);
    // Ends the composition without the slash, as its candidate was dropped.
    await act(async () => {
      textarea.value = textarea.value.slice(0, -2);
      textarea.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    });
    await act(() => typeText(document, ' hi /'));
    expect(calls).toEqual([{ open: true, reason: 'input-change' }]);
  });

  it('an at at offset 0 opens', async () => {
    const calls: boolean[] = [];
    render(<Menu onOpenChange={open => calls.push(open)} />);
    field().focus();
    await act(() => typeText(document, '@'));
    expect(calls).toEqual([true]);
    expect(screen.getByTestId('menu--content').getAttribute('data-state')).toBe('open');
  });

  it('an <input> field is a combobox that passes the pattern check while open', async () => {
    render(
      <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada', 'Alan', 'Kai'] }]}>
        <Input asChild>
          <input aria-label='Message' />
        </Input>
        <Content>
          <List />
        </Content>
      </Root>,
    );
    const input = byTestId('menu--input', HTMLInputElement);
    input.focus();
    await act(() => typeText(document, '@'));
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await checkPattern(document.body, 'combobox', { act });
  });

  it('a TokenInputEditor driving the menu names the highlighted option after an arrow key', async () => {
    render(
      <TokenInputRoot data-testid='tokens'>
        <TokenInputEditor aria-label='Message' />
        <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada', 'Alan'] }]}>
          <Content>
            <List />
          </Content>
        </Root>
      </TokenInputRoot>,
    );
    const editor = screen.getByTestId('tokens--editor');
    // Typing at a caret goes through to the DOM, and the input event reads it back.
    await act(async () => {
      editor.focus();
      editor.textContent = '@';
      document.getSelection()?.collapse(editor.firstChild, 1);
      editor.dispatchEvent(
        trustedEvent(
          new InputEvent('input', { inputType: 'insertText', data: '@', bubbles: true }),
        ),
      );
      await new Promise(resolve => setTimeout(resolve));
    });
    // A textbox stays one: ARIA forbids aria-expanded on it, so it says where its listbox is.
    expect(editor.getAttribute('role')).toBe('textbox');
    expect(editor.hasAttribute('aria-expanded')).toBe(false);
    const listbox = document.getElementById(editor.getAttribute('aria-controls') ?? '');
    expect(listbox?.getAttribute('role')).toBe('listbox');
    await act(() => keys(document, ['ArrowDown']));
    const active = document.getElementById(editor.getAttribute('aria-activedescendant') ?? '');
    expect(active?.getAttribute('role')).toBe('option');
    expect(listbox?.contains(active ?? null)).toBe(true);
    expect(document.activeElement).toBe(editor);
  });

  it('analytics attributes and test ids land on the real field', () => {
    render(
      <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada'] }]}>
        <Input
          aria-label='Message'
          data-analytics-id='composer'
          data-analytics-props='{"place":"chat"}'
        />
      </Root>,
    );
    const textarea = field();
    expect(textarea.localName).toBe('textarea');
    expect(textarea.getAttribute('data-analytics-id')).toBe('composer');
    expect(textarea.getAttribute('data-analytics-props')).toBe('{"place":"chat"}');
    cleanup();
    render(
      <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada'] }]}>
        <Input asChild data-analytics-id='search'>
          <input aria-label='Search' />
        </Input>
      </Root>,
    );
    const input = screen.getByTestId('menu--input');
    expect(input.localName).toBe('input');
    expect(input.getAttribute('data-analytics-id')).toBe('search');
  });

  it('a Hint that gains or loses children shows them, or the hint, alone', async () => {
    const commands = [{ value: 'model', label: 'model', arguments: [{ name: 'name' }] }];
    const view = (children?: ReactNode) => (
      <Root data-testid='menu' triggers={[{ char: '/', items: commands }]}>
        <Input aria-label='Message' />
        <Hint>{children}</Hint>
        <Content>
          <List />
        </Content>
      </Root>
    );
    const { rerender } = render(view());
    field().focus();
    await act(() => typeText(document, '/mo'));
    await act(() => keys(document, ['Enter']));
    const hint = () => screen.getByTestId('menu--hint').textContent;
    expect(hint()).toBe('<name>');
    rerender(view(<b>Type a name</b>));
    expect(hint()).toBe('Type a name');
    rerender(view());
    expect(hint()).toBe('<name>');
  });

  it('a Status that gains children shows them alone, and the count again when it loses them', async () => {
    const view = (children?: ReactNode) => (
      <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada', 'Kai'] }]}>
        <Input aria-label='Message' />
        <Status>{children}</Status>
        <Content>
          <List />
        </Content>
      </Root>
    );
    const { rerender } = render(view());
    field().focus();
    await act(() => typeText(document, '@'));
    const said = () => act(() => new Promise(resolve => setTimeout(resolve, 400)));
    await said();
    const status = () => screen.getByTestId('menu--status').textContent ?? '';
    expect(status()).not.toBe('');
    rerender(view(<b>Two people</b>));
    expect(status()).toBe('Two people');
    rerender(view());
    await act(() => typeText(document, 'a'));
    await said();
    expect(status()).not.toBe('');
    expect(status()).not.toContain('Two people');
  });

  it('List gives itemProps to the data items it renders', async () => {
    const itemProps = () => ({ className: 'look' });
    render(
      <Root
        data-testid='menu'
        triggers={[{ char: '@', items: ['Ada', { value: 'k', label: 'Kai' }] }]}
      >
        <Input aria-label='Message' />
        <Content>
          <List itemProps={itemProps} />
        </Content>
      </Root>,
    );
    field().focus();
    await act(() => typeText(document, '@'));
    expect(screen.getAllByRole('option').map(el => el.className)).toEqual(['look', 'look']);
  });

  it('choosing with Enter inserts the item into the field', async () => {
    render(
      <Root data-testid='menu' triggers={[{ char: '@', items: ['Ada', 'Kai'] }]}>
        <Input aria-label='Message' />
        <Content>
          <List />
        </Content>
      </Root>,
    );
    field().focus();
    await act(() => typeText(document, 'hi @ka'));
    await act(() => keys(document, ['Enter']));
    expect(field().value).toBe('hi @Kai ');
  });
});

// From packages/react/test/{token-input-submit-menu-open,trigger-menu-editor-escape,
// trigger-menu-escape-handled}.test.tsx (c58c9d09, e0a85bea) and packages/core/test/
// agent-trigger-menu.test.ts (a804a0a6), titles upstream's. Ours: React parts on RTL's render,
// the content's state read from its `data-state`, located by test id; our agent has no `open`
// that types the trigger, so it inserts it and calls `setOpen`.
describe('TriggerMenu fixes from c0159a7b', () => {
  const isOpen = (testId: string) =>
    screen.queryByTestId(testId)?.getAttribute('data-state') === 'open';

  // Upstream's own typing into a contenteditable: `beforeinput`, then the text at the caret.
  function typeInto(editor: HTMLElement, text: string) {
    for (const char of text) {
      act(() => {
        const init = { inputType: 'insertText', data: char, bubbles: true };
        if (!editor.dispatchEvent(new InputEvent('beforeinput', { ...init, cancelable: true }))) {
          return;
        }
        const selection = defined(document.getSelection(), 'the selection');
        const range = selection.getRangeAt(0);
        const node =
          range.startContainer instanceof Text
            ? range.startContainer
            : editor.appendChild(document.createTextNode(''));
        const offset = node === range.startContainer ? range.startOffset : node.length;
        node.insertData(offset, char);
        selection.collapse(node, offset + 1);
        editor.dispatchEvent(new InputEvent('input', init));
      });
    }
  }

  it('with mod+enter, Control+Enter waits while a trigger menu is open', async () => {
    const submitted: unknown[] = [];
    const onSubmit = (value: unknown) => submitted.push(value);
    render(
      <TokenInputRoot data-testid='tokens' submitShortcut='mod+enter' onSubmit={onSubmit}>
        <TokenInputEditor aria-label='Message' />
        <Root triggers={[{ char: '@', type: 'mention', items: ['Ada', 'Alan'] }]}>
          <Content data-testid='menu--content'>
            <List />
          </Content>
        </Root>
      </TokenInputRoot>,
    );
    const editor = screen.getByTestId('tokens--editor');
    editor.focus();
    document.getSelection()?.collapse(editor, editor.childNodes.length);
    typeInto(editor, 'Hi @a');
    expect(isOpen('menu--content')).toBe(true);
    await act(() => keys(document, ['Control+Enter']));
    expect(submitted).toEqual([]);
    await act(() => keys(document, ['Escape', 'Control+Enter']));
    expect(submitted).toHaveLength(1);
  });

  function Composer({ preventsEscape }: { preventsEscape: boolean }) {
    const [editor, setEditor] = useState<TextEditorAdapter>();
    const connect = (el: HTMLTextAreaElement | null) => {
      if (!el || editor?.element === el) return;
      if (preventsEscape) {
        el.addEventListener('keydown', event => {
          if (event.key === 'Escape') event.preventDefault();
        });
      }
      setEditor(textFieldAdapter(el));
    };
    return (
      <DialogRoot defaultOpen>
        <DialogContent data-testid='dialog--content'>
          <DialogTitle>Compose</DialogTitle>
          <Root editor={editor} triggers={[{ char: '/', items: ['Heading', 'Quote'] }]}>
            <textarea aria-label='Message' data-testid='message' ref={connect} />
            <Content data-testid='menu--content'>
              <List />
            </Content>
          </Root>
        </DialogContent>
      </DialogRoot>
    );
  }

  async function openInDialog(preventsEscape: boolean) {
    render(<Composer preventsEscape={preventsEscape} />);
    await act(async () => undefined);
    screen.getByTestId('message').focus();
    await act(() => typeText(document, '/'));
    expect(isOpen('menu--content')).toBe(true);
    expect(isOpen('dialog--content')).toBe(true);
  }

  it('Escape closes a trigger menu whose editor prevents the key, and not the dialog around it', async () => {
    await openInDialog(true);
    await act(() => keys(document, ['Escape']));
    expect(isOpen('menu--content')).toBe(false);
    expect(isOpen('dialog--content')).toBe(true);
  });

  it('Escape closes a trigger menu in a dialog, and a second press closes the dialog', async () => {
    await openInDialog(false);
    await act(() => keys(document, ['Escape']));
    expect(isOpen('menu--content')).toBe(false);
    expect(isOpen('dialog--content')).toBe(true);
    await act(() => keys(document, ['Escape']));
    expect(isOpen('dialog--content')).toBe(false);
  });

  const people = ['Hollis Grant', 'Inès Moreau'];
  const listeners: ((event: KeyboardEvent) => void)[] = [];
  afterEach(() => {
    for (const listener of listeners.splice(0)) document.removeEventListener('keydown', listener);
  });

  function listenForEscape() {
    const handled: boolean[] = [];
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handled.push(event.defaultPrevented);
    };
    document.addEventListener('keydown', listener);
    listeners.push(listener);
    return handled;
  }

  function WithEditor() {
    const [editor, setEditor] = useState<TextEditorAdapter>();
    const connect = (el: HTMLTextAreaElement | null) => {
      if (el && editor?.element !== el) setEditor(textFieldAdapter(el));
    };
    return (
      <Root editor={editor} triggers={[{ char: '@', items: people }]}>
        <textarea aria-label='Message' data-testid='message' ref={connect} />
        <Content data-testid='menu--content'>
          <List />
        </Content>
      </Root>
    );
  }

  async function escapeFromOpenMenu(ui: ReactNode) {
    const handled = listenForEscape();
    render(ui);
    await act(async () => undefined);
    screen.getByTestId('message').focus();
    await act(() => typeText(document, '@'));
    expect(isOpen('menu--content')).toBe(true);
    await act(() => keys(document, ['Escape']));
    expect(isOpen('menu--content')).toBe(false);
    return handled;
  }

  it('an Escape that closes the menu reaches an earlier page listener as handled', async () => {
    const handled = await escapeFromOpenMenu(
      <Root triggers={[{ char: '@', items: people }]}>
        <Input aria-label='Message' data-testid='message' />
        <Content data-testid='menu--content'>
          <List />
        </Content>
      </Root>,
    );
    expect(handled).toEqual([true]);
  });

  it('an Escape that closes the menu of an editor reaches an earlier page listener as handled', async () => {
    const handled = await escapeFromOpenMenu(<WithEditor />);
    expect(handled).toEqual([true]);
  });

  it('an Escape with no menu open reaches the page unhandled', async () => {
    await escapeFromOpenMenu(<WithEditor />);
    const handled = listenForEscape();
    await act(() => keys(document, ['Escape']));
    expect(handled).toEqual([false]);
  });

  // Ours: the item's marks come through List's `itemProps`.
  const marks = (item: ListItemData | string) => {
    const value = typeof item === 'string' ? item : item.value;
    return {
      'data-testid': `item-${value}`,
      ...(value === 'wipe' ? { 'data-agent-confirm': 'Erases the workspace.' } : {}),
    };
  };

  function Commands({
    onSelect,
    items,
  }: {
    onSelect: (...args: unknown[]) => void;
    items: TriggerDefinition['items'];
  }) {
    return (
      <Root triggers={[{ char: '/', boundary: 'start', items }]} onSelect={onSelect}>
        <Input aria-label='Message' data-testid='message' />
        <Content>
          <List itemProps={marks} />
        </Content>
      </Root>
    );
  }

  const translate = [{ value: 'translate', label: 'translate' }];

  async function act$(steps: { ref: string; action: string; args?: unknown[] }[]) {
    let outcome: Awaited<ReturnType<ReturnType<typeof createAgent>['act']>> | undefined;
    await act(async () => {
      outcome = await createAgent().act({ steps });
    });
    return defined(outcome, 'the outcome');
  }

  it('an agent opens the menu and chooses an item as a person would', async () => {
    const onSelect = rstest.fn();
    render(<Commands onSelect={onSelect} items={translate} />);
    await act(async () => undefined);
    const outcome = await act$([
      { ref: 'Message', action: 'insert', args: ['/'] },
      { ref: 'Message', action: 'setOpen', args: [true] },
      { ref: 'Message', action: 'choose', args: ['translate'] },
    ]);
    expect(outcome.ok).toBe(true);
    expect(byTestId('message', HTMLTextAreaElement).value).toBe('/translate ');
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('choose with no menu open fails the step', async () => {
    render(<Commands onSelect={rstest.fn()} items={translate} />);
    await act(async () => undefined);
    const outcome = await act$([{ ref: 'Message', action: 'choose', args: ['translate'] }]);
    expect(outcome.ok).toBe(false);
    expect(byTestId('message', HTMLTextAreaElement).value).toBe('');
  });

  it('insert into a field that never had focus writes there', async () => {
    render(<Commands onSelect={rstest.fn()} items={translate} />);
    await act(async () => undefined);
    const outcome = await act$([{ ref: 'Message', action: 'insert', args: ['Hello'] }]);
    expect(outcome.ok).toBe(true);
    expect(byTestId('message', HTMLTextAreaElement).value).toBe('Hello');
  });

  const model = [
    {
      value: 'model',
      label: 'model',
      arguments: [
        {
          name: 'name',
          required: true,
          items: [
            { value: 'wipe', label: 'wipe' },
            { value: 'fast', label: 'fast' },
          ],
        },
      ],
    },
  ];

  async function chooseModel() {
    const onSelect = rstest.fn();
    render(<Commands onSelect={onSelect} items={model} />);
    await act(async () => undefined);
    const outcome = await act$([
      { ref: 'Message', action: 'insert', args: ['/'] },
      { ref: 'Message', action: 'setOpen', args: [true] },
      { ref: 'Message', action: 'choose', args: ['model'] },
    ]);
    expect(outcome.ok).toBe(true);
    return onSelect;
  }

  it('choose commits the argument it names, not the highlighted one', async () => {
    const onSelect = await chooseModel();
    expect(screen.getByTestId('item-wipe').getAttribute('aria-selected')).toBe('true');
    const outcome = await act$([{ ref: 'Message', action: 'choose', args: ['fast'] }]);
    expect(outcome.ok).toBe(true);
    expect(byTestId('message', HTMLTextAreaElement).value).toBe('/model fast ');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(
      'model',
      expect.objectContaining({ arguments: { name: 'fast' } }),
    );
  });

  it('choosing a marked argument needs a person', async () => {
    const onSelect = await chooseModel();
    const outcome = await act$([{ ref: 'Message', action: 'choose', args: ['wipe'] }]);
    expect(outcome.error?.message).toMatch(/^Needs a person: "Erases the workspace\."/);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
