// The CodeEditor scenarios of components/CodeEditor/CodeEditor.e2e.ts on the lab stories, under the
// same titles. jsdom has no text input into a contenteditable, so typing is the edit typing makes
// (`userEvent: 'input.type'` at the selection) and the caret is placed by selection; every key
// (undo, redo, Mod-d, Mod-f, Tab, Escape, Enter) goes through the real keydown handlers. Wrapping
// is read off CodeMirror's `cm-lineWrapping` class. The two scenarios that need layout (show more
// heights, a mouse-drag selection) run in the browser (`lab:a11y`).
import { completionStatus, startCompletion } from '@codemirror/autocomplete';
import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it, onTestFinished, rs } from '@rstest/core';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CODE_EDITOR_KEYBOARD_HINT } from '../../../components/CodeEditor/lib/keyboardHint';
import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './CodeEditor.stories';

afterEach(() => {
  rs.unstubAllGlobals();
});

const ENGINE = { timeout: 5000 };

const editorOf = (testId: string) => screen.findByTestId(`${testId}--editor`, {}, ENGINE);

const viewOf = (editor: HTMLElement): EditorView => {
  const view = EditorView.findFromDOM(editor);
  if (!view) throw new Error('no editor view');
  return view;
};

/** Focuses the editor with the caret at the end of a (1-based) line, as the e2e keyboard walk does. */
const caretToLineEnd = (view: EditorView, line: number) => {
  act(() => {
    view.focus();
    view.dispatch({ selection: EditorSelection.cursor(view.state.doc.line(line).to) });
  });
};

/** What typing at the selection produces. */
const type = (view: EditorView, text: string) => {
  act(() => {
    view.dispatch({ ...view.state.replaceSelection(text), userEvent: 'input.type' });
  });
};

const renderEditing = async () => {
  renderStory(Stories.EditingWorkflow);
  const editor = await editorOf('editing');
  return { editor, view: viewOf(editor) };
};

describe('CodeEditor', () => {
  it('Should update the document when text is typed', async () => {
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 2);
    type(view, '.test');
    expect(editor).toHaveTextContent('Host: api.wallarm.example.test');
  });

  it('Should undo and redo typing when the history shortcuts are pressed', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 2);
    type(view, '.test');
    expect(editor).toHaveTextContent('api.wallarm.example.test');

    await user.keyboard('{Control>}z{/Control}');
    expect(editor).not.toHaveTextContent('api.wallarm.example.test');
    expect(editor).toHaveTextContent('Host: api.wallarm.example');

    // jsdom is neither macOS nor Linux, where CodeMirror binds redo to Mod-y (the e2e's Linux
    // Chromium takes Ctrl-Shift-z, the same `redo` command).
    await user.keyboard('{Control>}y{/Control}');
    expect(editor).toHaveTextContent('api.wallarm.example.test');
  });

  it('Should edit every occurrence when the next occurrence is added to the selection', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    // Line 4 is `X-Env: staging`; the caret ends up touching the word.
    caretToLineEnd(view, 4);
    await user.keyboard('{Control>}d{/Control}');
    await user.keyboard('{Control>}d{/Control}');
    type(view, 'production');
    expect(editor).toHaveTextContent('X-Env: production');
    expect(editor).toHaveTextContent('"env": "production"');
    expect(editor).not.toHaveTextContent('staging');
  });

  it('Should replace every match when replace all is clicked', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 1);
    await user.keyboard('{Control>}f{/Control}');
    expect(screen.getByTestId('editing--search')).toBeVisible();
    await user.type(screen.getByTestId('editing--search-input'), 'staging');
    await user.type(screen.getByTestId('editing--replace-input'), 'production');
    await user.click(screen.getByTestId('editing--replace-all'));
    expect(editor).toHaveTextContent('X-Env: production');
    expect(editor).toHaveTextContent('"env": "production"');
    expect(editor).not.toHaveTextContent('staging');
  });

  it('Should collapse and expand the headers when the fold toggle and summary are clicked', async () => {
    const user = userEvent.setup();
    const { editor } = await renderEditing();
    const headersToggle = (await screen.findAllByTestId('editing--fold-toggle'))[0];
    expect(headersToggle).toHaveAccessibleName('Collapse Headers');

    await user.click(defined(headersToggle, 'the headers toggle'));
    const summary = await screen.findByTestId('editing--fold-summary');
    expect(editor).not.toHaveTextContent('Content-Type');
    expect(screen.getAllByTestId('editing--fold-toggle')[0]).toHaveAccessibleName('Expand Headers');

    await user.click(summary);
    await waitFor(() => expect(screen.queryByTestId('editing--fold-summary')).toBeNull());
    expect(editor).toHaveTextContent('Content-Type: application/json');
  });

  it('Should wrap long lines when the wrap button is clicked', async () => {
    const user = userEvent.setup();
    const { editor } = await renderEditing();
    expect(editor).not.toHaveClass('cm-lineWrapping');

    await user.click(screen.getByTestId('editing--wrap-button'));
    expect(editor).toHaveClass('cm-lineWrapping');

    await user.click(screen.getByTestId('editing--wrap-button'));
    expect(editor).not.toHaveClass('cm-lineWrapping');
  });

  it('Should keep the undo history when full screen is entered', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 2);
    type(view, '.test');
    expect(editor).toHaveTextContent('api.wallarm.example.test');

    const fullscreenButton = screen.getByTestId('editing--fullscreen-button');
    await user.click(fullscreenButton);
    expect(fullscreenButton).toHaveAccessibleName('Exit full screen');

    act(() => view.focus());
    await user.keyboard('{Control>}z{/Control}');
    expect(editor).not.toHaveTextContent('api.wallarm.example.test');
    expect(fullscreenButton).toHaveAccessibleName('Exit full screen');
  });

  it('Should close the completion list without leaving full screen when Escape is pressed', async () => {
    const user = userEvent.setup();
    const { view } = await renderEditing();
    const fullscreenButton = screen.getByTestId('editing--fullscreen-button');
    await user.click(fullscreenButton);
    expect(fullscreenButton).toHaveAccessibleName('Exit full screen');

    caretToLineEnd(view, 4);
    await user.keyboard('{Enter}');
    type(view, 'Acc');
    act(() => {
      startCompletion(view);
    });
    await waitFor(() => expect(completionStatus(view.state)).toBe('active'));
    const completions = await screen.findByRole('listbox');
    expect(completions).toHaveTextContent(/Accept/);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(fullscreenButton).toHaveAccessibleName('Exit full screen');
  });

  it('Should keep full screen usable inside an open drawer', async () => {
    const user = userEvent.setup();
    renderStory(Stories.FullscreenInsideDrawer);
    await user.click(screen.getByRole('button', { name: 'Open Drawer' }));
    const drawer = await screen.findByRole('dialog', { name: 'Rule' });
    expect(await screen.findByRole('textbox', { name: 'Rule JSON' }, ENGINE)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Enter full screen' }));
    const exitButton = screen.getByRole('button', { name: 'Exit full screen' });
    await user.click(exitButton);
    expect(screen.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
    expect(drawer).toBeInTheDocument();

    // Escape leaves full screen only; the drawer underneath stays open.
    await user.click(screen.getByRole('button', { name: 'Enter full screen' }));
    expect(screen.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
    expect(drawer).toHaveAttribute('data-state', 'open');
  });

  it('Should copy the edited value when the copy button is clicked', async () => {
    const user = userEvent.setup();
    // After setup, which puts its own clipboard on the navigator.
    const writeText = rs.fn((_text: string) => Promise.resolve());
    rs.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 2);
    type(view, '.test');
    expect(editor).toHaveTextContent('api.wallarm.example.test');

    await user.click(screen.getByTestId('editing--copy-button'));
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(writeText.mock.calls[0]?.[0]).toContain(
      'POST /api/v1/rules HTTP/1.1\nHost: api.wallarm.example.test\n',
    );
  });

  it('Should keep a separate undo history per tab when tabs are switched', async () => {
    const user = userEvent.setup();
    renderStory(Stories.TabsKeepHistory);
    const editor = await editorOf('tabs-editor');
    const view = viewOf(editor);

    // Line 3 ends with a closing quote; step inside it before typing.
    caretToLineEnd(view, 3);
    await user.keyboard('{ArrowLeft}');
    type(view, '-e2e');
    expect(editor).toHaveTextContent('"/login-e2e"');

    await user.click(screen.getByTestId('tabs-editor--tab-response'));
    expect(editor).toHaveTextContent('"reason": "blocked"');
    caretToLineEnd(view, 3);
    await user.keyboard('{ArrowLeft}');
    type(view, '-e2e');
    expect(editor).toHaveTextContent('"blocked-e2e"');

    await user.click(screen.getByTestId('tabs-editor--tab-request'));
    expect(editor).toHaveTextContent('"/login-e2e"');
    act(() => view.focus());
    await user.keyboard('{Control>}z{/Control}');
    expect(editor).toHaveTextContent('"path": "/login"');

    await user.click(screen.getByTestId('tabs-editor--tab-response'));
    expect(editor).toHaveTextContent('"blocked-e2e"');
    act(() => view.focus());
    await user.keyboard('{Control>}z{/Control}');
    expect(editor).toHaveTextContent('"reason": "blocked"');
  });

  it('Should be exposed as a labelled multiline textbox via ARIA attributes', async () => {
    const { editor } = await renderEditing();
    expect(editor).toHaveRole('textbox');
    expect(editor).toHaveAccessibleName('HTTP request');
    expect(editor).toHaveAccessibleDescription(CODE_EDITOR_KEYBOARD_HINT);
    expect(editor).toHaveAttribute('aria-multiline', 'true');
  });

  it('Should keep focus in the editor via Tab key', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 7);
    const before = editor.textContent ?? '';

    await user.keyboard('{Tab}');
    expect(editor).toHaveFocus();
    expect((editor.textContent ?? '').length).toBeGreaterThan(before.length);
  });

  it('Should move focus out of the editor via Escape then Tab', async () => {
    // CodeMirror reads Escape and Tab by `keyCode`, which a browser sets and user-event does not.
    const keyCode = Object.getOwnPropertyDescriptor(KeyboardEvent.prototype, 'keyCode');
    Object.defineProperty(KeyboardEvent.prototype, 'keyCode', {
      configurable: true,
      get(this: KeyboardEvent) {
        return (
          new Map([
            ['Escape', 27],
            ['Tab', 9],
          ]).get(this.key) ?? 0
        );
      },
    });
    onTestFinished(() => {
      if (keyCode) Object.defineProperty(KeyboardEvent.prototype, 'keyCode', keyCode);
    });
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 7);
    expect(editor).toHaveFocus();
    const before = editor.textContent;

    await user.keyboard('{Escape}');
    await user.tab();
    expect(editor).not.toHaveFocus();
    expect(editor.textContent).toBe(before);
  });

  it('Should be collapsible via keyboard Enter on the fold toggle', async () => {
    const user = userEvent.setup();
    await renderEditing();
    const headersToggle = defined(
      (await screen.findAllByTestId('editing--fold-toggle'))[0],
      'the headers toggle',
    );
    act(() => headersToggle.focus());
    expect(headersToggle).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Enter}');
    expect(await screen.findByTestId('editing--fold-summary')).toBeVisible();
    expect(screen.getAllByTestId('editing--fold-toggle')[0]).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('Should close the search panel and return focus to the editor via Escape key', async () => {
    const user = userEvent.setup();
    const { editor, view } = await renderEditing();
    caretToLineEnd(view, 1);
    await user.keyboard('{Control>}f{/Control}');
    expect(screen.getByTestId('editing--search-input')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('editing--search')).toBeNull();
    expect(editor).toHaveFocus();
  });
});
