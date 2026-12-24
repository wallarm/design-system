// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { ComponentProps } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { ChangeSource } from '../../../kernel/types';
import type {
  FileInputReason,
  FileInputRejectDetails,
} from '../../../primitives/fileInput/fileInputPrimitive';
import type { Equals } from '../../../testing/typeEquals';
import { byTestId, ofType } from '../../../tests/dom';
import {
  Dropzone,
  HiddenInput,
  Item,
  ItemName,
  ItemRemove,
  ItemSize,
  List,
  Rejections,
  Root,
  Trigger,
  useFileInputState,
} from './FileInput';

type RootProps = ComponentProps<typeof Root>;

function Files() {
  const files = useFileInputState((state, api) => ({ value: state.value, api }));
  return (
    <ul>
      {files?.value.map(file => (
        <li key={file.name}>
          <button type='button' onClick={() => files.api.remove(file)}>
            Remove {file.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Upload(props: RootProps) {
  return (
    <Root data-testid='fi' {...props}>
      <Dropzone>
        Drop files here
        <button type='button'>Inner</button>
      </Dropzone>
      <Trigger>Pick</Trigger>
      <HiddenInput />
      <Files />
    </Root>
  );
}

const byId = (id: string) => screen.getByTestId(id);
const input = () => byTestId('fi--hidden-input', HTMLInputElement);
const dropzone = () => byId('fi--dropzone');
const makeFile = (name: string, size = 3, type = 'text/plain') =>
  new File(['x'.repeat(size)], name, { type });
// What the browser does on a choice: the input holds the chosen files, then `input` fires.
const pick = (...files: File[]) => fireEvent.input(input(), { target: { files } });
// jsdom has no DataTransfer: a stand-in with what a drag carries.
const transfer = (...files: File[]) => ({ types: ['Files'], dropEffect: 'none', files });
const shown = () => screen.queryAllByRole('listitem').map(item => item.textContent);

/**
 * jsdom has no `DataTransfer` and its `input.files` takes only a real `FileList`: record what the
 * primitive writes instead. Returns the cleanup.
 */
function recordInputFiles() {
  const original = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
  const written = new WeakMap<HTMLInputElement, File[]>();
  Object.defineProperty(HTMLInputElement.prototype, 'files', {
    configurable: true,
    get(this: HTMLInputElement) {
      return written.get(this) ?? original?.get?.call(this);
    },
    set(this: HTMLInputElement, files: File[]) {
      written.set(this, files);
    },
  });
  class TestDataTransfer {
    readonly files: File[] = [];
    readonly items = { add: (file: File) => this.files.push(file) };
  }
  const previous: unknown = Reflect.get(globalThis, 'DataTransfer');
  Reflect.set(globalThis, 'DataTransfer', TestDataTransfer);
  return () => {
    if (original) Object.defineProperty(HTMLInputElement.prototype, 'files', original);
    Reflect.set(globalThis, 'DataTransfer', previous);
  };
}

describe('FileInput primitive', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = recordInputFiles();
  });
  afterEach(() => restore());

  it('renders the slots with Zag attributes', () => {
    render(<Upload accept={['.TXT', 'image/*']} name='artifact' required />);
    expect(byId('fi')).toHaveAttribute('data-slot', 'file-upload');
    expect(dropzone()).toHaveAttribute('role', 'button');
    expect(dropzone()).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: 'Pick' })).toHaveAttribute('type', 'button');
    const el = input();
    expect(el).toHaveAttribute('type', 'file');
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveAttribute('accept', '.txt,image/*');
    expect(el).toHaveAttribute('name', 'artifact');
    expect(el).toBeRequired();
    expect(el).not.toHaveAttribute('multiple');
    expect(el.style.position).toBe('absolute');
    expect(el.style.width).toBe('1px');
  });

  it('multiple when maxFiles > 1', () => {
    render(<Upload maxFiles={2} />);
    expect(input()).toHaveAttribute('multiple');
  });

  it('single mode replaces; all-rejected keeps the held file', () => {
    const onValueChange = rs.fn();
    const onReject = rs.fn();
    render(<Upload accept='.txt' onValueChange={onValueChange} onReject={onReject} />);
    pick(makeFile('a.txt'));
    expect(shown()).toEqual(['Remove a.txt']);
    pick(makeFile('b.txt'));
    expect(shown()).toEqual(['Remove b.txt']);
    expect(
      onValueChange.mock.calls.map(([files, details]) => [
        files.map((f: File) => f.name),
        details.reason,
      ]),
    ).toEqual([
      [['a.txt'], 'picker'],
      [['b.txt'], 'picker'],
    ]);
    const bad = makeFile('c.exe');
    pick(bad);
    expect(shown()).toEqual(['Remove b.txt']);
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onReject).toHaveBeenCalledWith([{ file: bad, reasons: ['file-type'] }], {
      reason: 'picker',
      source: 'programmatic',
      event: expect.any(Event),
    });
  });

  it('multiple mode appends, and duplicates are file-exists', () => {
    const onReject = rs.fn();
    render(<Upload maxFiles={3} onReject={onReject} />);
    pick(makeFile('a.txt'));
    pick(makeFile('b.txt'), makeFile('c.txt', 5));
    expect(shown()).toEqual(['Remove a.txt', 'Remove b.txt', 'Remove c.txt']);
    const again = makeFile('a.txt');
    pick(again);
    expect(onReject).toHaveBeenCalledWith([{ file: again, reasons: ['file-exists'] }], {
      reason: 'picker',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(shown()).toHaveLength(3);
  });

  it('too-many-files past maxFiles: the whole batch, and the held files stay', () => {
    const onReject = rs.fn();
    render(<Upload maxFiles={2} onReject={onReject} />);
    pick(makeFile('a.txt'));
    const b = makeFile('b.txt');
    const c = makeFile('c.txt');
    pick(b, c);
    expect(onReject).toHaveBeenCalledWith(
      [
        { file: b, reasons: ['too-many-files'] },
        { file: c, reasons: ['too-many-files'] },
      ],
      { reason: 'picker', event: expect.any(Event), source: 'programmatic' },
    );
    expect(shown()).toEqual(['Remove a.txt']);
  });

  it('keeps the last batch rejections in state until clearRejected', async () => {
    function Rejected() {
      const rejected = useFileInputState((state, api) => ({ list: state.rejected, api }));
      return (
        <button type='button' onClick={() => rejected?.api.clearRejected()}>
          {rejected?.list.map(r => `${r.file.name}:${r.reasons.join('+')}`).join(',') || 'none'}
        </button>
      );
    }
    render(
      <Root data-testid='fi' accept='.txt' maxSize={4}>
        <HiddenInput />
        <Rejected />
      </Root>,
    );
    pick(makeFile('big.exe', 9));
    expect(screen.getByRole('button')).toHaveTextContent('big.exe:file-type+file-too-large');
    pick(makeFile('ok.txt'));
    expect(screen.getByRole('button')).toHaveTextContent('none');
    pick(makeFile('bad.exe'));
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('none');
  });

  it('the dropzone opens the picker on click, Enter and Space, but not from a button inside', async () => {
    render(<Upload />);
    const open = rs.spyOn(input(), 'click');
    await userEvent.click(dropzone());
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(dropzone(), { key: 'Enter' });
    fireEvent.keyDown(dropzone(), { key: ' ' });
    expect(open).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(dropzone(), { key: 'a' });
    const inner = screen.getByRole('button', { name: 'Inner' });
    await userEvent.click(inner);
    fireEvent.keyDown(inner, { key: 'Enter' });
    fireEvent.keyDown(inner, { key: ' ' });
    expect(open).toHaveBeenCalledTimes(3);
    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    expect(open).toHaveBeenCalledTimes(4);
  });

  it('drop lists the dropped files and sets dragging while over', () => {
    const onValueChange = rs.fn();
    render(<Upload maxFiles={3} onValueChange={onValueChange} />);
    const a = makeFile('a.txt');
    expect(fireEvent.dragOver(dropzone(), { dataTransfer: transfer(a) })).toBe(false);
    expect(dropzone()).toHaveAttribute('data-dragging', '');
    expect(byId('fi')).toHaveAttribute('data-dragging', '');
    // jsdom has no DragEvent, and only a MouseEvent carries relatedTarget.
    const leave = (to: Element) =>
      fireEvent(dropzone(), new MouseEvent('dragleave', { bubbles: true, relatedTarget: to }));
    leave(screen.getByRole('button', { name: 'Inner' }));
    expect(dropzone()).toHaveAttribute('data-dragging', '');
    leave(document.body);
    expect(dropzone()).not.toHaveAttribute('data-dragging');
    fireEvent.dragOver(dropzone(), { dataTransfer: transfer(a) });
    expect(fireEvent.drop(dropzone(), { dataTransfer: transfer(a) })).toBe(false);
    expect(dropzone()).not.toHaveAttribute('data-dragging');
    expect(byId('fi')).not.toHaveAttribute('data-dragging');
    expect(shown()).toEqual(['Remove a.txt']);
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe('drop');
  });

  it('a drag with no files changes nothing; allowDrop={false} leaves drops to the browser', () => {
    const { unmount } = render(<Upload />);
    fireEvent.dragOver(dropzone(), { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(dropzone()).not.toHaveAttribute('data-dragging');
    unmount();
    render(<Upload allowDrop={false} />);
    const a = makeFile('a.txt');
    expect(fireEvent.dragOver(dropzone(), { dataTransfer: transfer(a) })).toBe(true);
    expect(dropzone()).not.toHaveAttribute('data-dragging');
    expect(fireEvent.drop(dropzone(), { dataTransfer: transfer(a) })).toBe(true);
    expect(shown()).toEqual([]);
  });

  it('the hidden input holds the files and re-picking the same file fires', async () => {
    const onValueChange = rs.fn();
    const held = makeFile('policy.txt');
    render(<Upload accept='.txt' defaultValue={[held]} onValueChange={onValueChange} />);
    // Written at mount (U2), and rewritten from the accepted list after a rejected pick (U4).
    expect(input().files).toEqual([held]);
    pick(makeFile('bad.exe'));
    expect(input().files).toEqual([held]);
    const a = makeFile('a.txt');
    pick(a);
    expect(input().files).toEqual([a]);
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.txt' }));
    expect(input().files).toEqual([]);
    // A click empties the input, so the browser reports the same file again.
    const cleared = rs.spyOn(input(), 'value', 'set');
    fireEvent.click(input());
    expect(cleared).toHaveBeenCalledWith('');
    pick(a);
    expect(input().files).toEqual([a]);
    expect(onValueChange.mock.calls.map(([, details]) => details.reason)).toEqual([
      'picker',
      'remove-press',
      'picker',
    ]);
  });

  it('a write fires a bubbling change for the form, but not at mount (Zag syncInputElement)', async () => {
    const onChange = rs.fn();
    render(
      <form onChange={onChange}>
        <Upload maxFiles={3} defaultValue={[makeFile('held.txt')]} />
      </form>,
    );
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.drop(dropzone(), { dataTransfer: transfer(makeFile('a.txt')) });
    expect(onChange).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.txt' }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange.mock.calls[1]?.[0].target).toBe(input());
  });

  it('a click on the hidden input does not reach the dropzone', () => {
    render(
      <Root data-testid='fi'>
        <Dropzone aria-label='Drop files'>
          <HiddenInput />
        </Dropzone>
      </Root>,
    );
    const open = rs.spyOn(input(), 'click');
    fireEvent.click(dropzone());
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('a form reset goes back to the first value', async () => {
    const onValueChange = rs.fn();
    const held = makeFile('policy.txt');
    render(
      <form data-testid='form'>
        <Upload defaultValue={[held]} onValueChange={onValueChange} />
      </form>,
    );
    pick(makeFile('a.txt'));
    fireEvent.reset(byId('form'));
    expect(shown()).toEqual(['Remove policy.txt']);
    expect(onValueChange.mock.calls[1]?.[1].reason).toBe('reset');
  });

  it('controlled: the parent owns the value, and cancel() keeps it', () => {
    const held = makeFile('held.txt');
    const { rerender } = render(<Upload value={[held]} onValueChange={rs.fn()} />);
    pick(makeFile('a.txt'));
    expect(shown()).toEqual(['Remove held.txt']);
    expect(input().files).toEqual([held]);
    const next = makeFile('next.txt');
    rerender(<Upload value={[next]} onValueChange={rs.fn()} />);
    expect(input().files).toEqual([next]);
  });

  it('cancel() in onValueChange keeps the value and the input', () => {
    render(<Upload onValueChange={(_files, details) => details.cancel()} />);
    pick(makeFile('a.txt'));
    expect(shown()).toEqual([]);
    expect(input().files).toEqual([]);
  });

  it('disabled and read-only are inert', async () => {
    const inert: RootProps[] = [{ disabled: true }, { readOnly: true }];
    for (const props of inert) {
      const onValueChange = rs.fn();
      const held = makeFile('held.txt');
      const { unmount } = render(
        <Upload {...props} maxFiles={3} defaultValue={[held]} onValueChange={onValueChange} />,
      );
      const flag = props.disabled ? 'data-disabled' : 'data-readonly';
      expect(byId('fi')).toHaveAttribute(flag, '');
      expect(dropzone()).toHaveAttribute('aria-disabled', 'true');
      expect(dropzone()).not.toHaveAttribute('tabindex');
      expect(dropzone()).toHaveAttribute(flag, '');
      expect(input()).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Pick' })).toBeDisabled();
      const open = rs.spyOn(input(), 'click');
      await userEvent.click(dropzone());
      fireEvent.keyDown(dropzone(), { key: 'Enter' });
      expect(open).not.toHaveBeenCalled();
      expect(fireEvent.dragOver(dropzone(), { dataTransfer: transfer(makeFile('a.txt')) })).toBe(
        true,
      );
      expect(dropzone()).not.toHaveAttribute('data-dragging');
      fireEvent.drop(dropzone(), { dataTransfer: transfer(makeFile('a.txt')) });
      pick(makeFile('b.txt'));
      await userEvent.click(screen.getByRole('button', { name: 'Remove held.txt' }));
      expect(shown()).toEqual(['Remove held.txt']);
      expect(onValueChange).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('disableClick on the dropzone: no Tab stop and no picker, but drops still land', async () => {
    const onValueChange = rs.fn();
    render(
      <Root data-testid='fi' maxFiles={3} onValueChange={onValueChange}>
        <Dropzone disableClick>Drop files here</Dropzone>
        <HiddenInput />
      </Root>,
    );
    expect(dropzone()).toHaveAttribute('role', 'button');
    expect(dropzone()).not.toHaveAttribute('tabindex');
    const open = rs.spyOn(input(), 'click');
    await userEvent.click(dropzone());
    fireEvent.keyDown(dropzone(), { key: 'Enter' });
    fireEvent.keyDown(dropzone(), { key: ' ' });
    expect(open).not.toHaveBeenCalled();
    fireEvent.drop(dropzone(), { dataTransfer: transfer(makeFile('a.txt')) });
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('a rejected drop reports reason drop, a notification with no cancel', () => {
    const onReject = rs.fn();
    render(<Upload accept='.txt' onReject={onReject} />);
    const bad = makeFile('c.exe');
    fireEvent.drop(dropzone(), { dataTransfer: transfer(bad) });
    expect(onReject).toHaveBeenCalledWith([{ file: bad, reasons: ['file-type'] }], {
      reason: 'drop',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(onReject.mock.calls[0]?.[1]).not.toHaveProperty('cancel');
  });

  it('form reaches the hidden input', () => {
    render(<Upload form='settings' />);
    expect(input()).toHaveAttribute('form', 'settings');
  });

  it('invalid marks the dropzone and the trigger', () => {
    render(<Upload invalid />);
    expect(dropzone()).toHaveAttribute('data-invalid', '');
    expect(screen.getByRole('button', { name: 'Pick' })).toHaveAttribute('data-invalid', '');
  });
});

describe('FileInputReason', () => {
  it('lists exactly the words its senders send', () => {
    const exact: Equals<
      FileInputReason,
      'picker' | 'drop' | 'paste' | 'remove-press' | 'reset' | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });

  it('onReject details: picker, drop, paste, or the imperative addFiles', () => {
    const exact: Equals<
      FileInputRejectDetails,
      { reason: 'picker' | 'drop' | 'paste' | 'imperative'; event?: Event; source: ChangeSource }
    > = true;
    expect(exact).toBe(true);
  });
});

// From UI SDK c0159a7b: `packages/core/test/file-input.test.ts` (added / removed / rejected),
// `packages/web/test/file-input-paste-target.test.ts` and `tests/specs/file-input.list.spec.ts`,
// as unit cases on the React parts.
describe('FileInput from UI SDK c0159a7b', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = recordInputFiles();
  });
  afterEach(() => restore());

  const paste = (target: Element, files: File[], text = '', html = '') => {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    const types: Record<string, string> = { 'text/plain': text, 'text/html': html };
    Object.defineProperty(event, 'clipboardData', {
      value: { files, items: [], getData: (type: string) => types[type] ?? '' },
    });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('addFiles reports what it added, removed and rejected', () => {
    const onValueChange = rs.fn();
    render(<Upload accept='image/*' onValueChange={onValueChange} />);
    const png = makeFile('a.png', 3, 'image/png');
    const txt = makeFile('a.txt');
    pick(png, txt);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'picker',
      added: [png],
      removed: [],
      rejected: [{ file: txt, reasons: ['file-type'] }],
    });
    const pdf = makeFile('b.png', 4, 'image/png');
    pick(pdf);
    expect(onValueChange.mock.calls[1]?.[1]).toMatchObject({ added: [pdf], removed: [png] });
    fireEvent.click(screen.getByRole('button', { name: 'Remove b.png' }));
    expect(onValueChange.mock.calls[2]?.[1]).toMatchObject({
      reason: 'remove-press',
      added: [],
      removed: [pdf],
    });
  });

  it('a file pasted into the dropzone joins as a drop would, with the paste reason', () => {
    const onValueChange = rs.fn();
    render(<Upload maxFiles={3} onValueChange={onValueChange} />);
    const shot = makeFile('shot.png', 3, 'image/png');
    expect(paste(dropzone(), [shot])).toBe(true);
    expect(shown()).toEqual(['Remove shot.png']);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'paste', added: [shot] });
  });

  it("a pasteTarget takes pastes too, read when the paste happens; text stays the text field's", () => {
    render(
      <>
        <Root data-testid='fi' maxFiles={3}>
          <Dropzone pasteTarget='#prompt'>Drop</Dropzone>
          <HiddenInput />
          <Files />
        </Root>
        <textarea id='prompt' />
      </>,
    );
    const prompt = ofType(document.getElementById('prompt'), HTMLTextAreaElement);
    expect(paste(prompt, [makeFile('shot.png', 3, 'image/png')])).toBe(true);
    expect(shown()).toEqual(['Remove shot.png']);
    // Spreadsheet cells: text and HTML beside a picture of them.
    expect(
      paste(
        prompt,
        [makeFile('cells.png', 3, 'image/png')],
        'A\t1',
        '<table><tr><td>A</td></tr></table>',
      ),
    ).toBe(false);
    expect(shown()).toEqual(['Remove shot.png']);
  });

  it('a paste passes the gates a drop does: disabled, read-only, allowDrop, and allowPaste', () => {
    for (const props of [
      { disabled: true },
      { readOnly: true },
      { allowDrop: false },
      { allowPaste: false },
    ]) {
      const { unmount } = render(<Upload maxFiles={3} {...props} />);
      expect(paste(dropzone(), [makeFile('shot.png', 3, 'image/png')])).toBe(false);
      expect(shown()).toEqual([]);
      unmount();
    }
  });

  it('a drag shows whether its files look acceptable', () => {
    render(<Upload accept='image/*' />);
    const drag = (...types: string[]) => ({
      types: ['Files'],
      dropEffect: 'none',
      files: [],
      items: types.map(type => ({ kind: 'file', type })),
    });
    fireEvent.dragOver(dropzone(), { dataTransfer: drag('image/png') });
    expect(dropzone()).toHaveAttribute('data-drag-accept', '');
    expect(dropzone()).not.toHaveAttribute('data-drag-reject');
    fireEvent(dropzone(), new MouseEvent('dragleave', { bubbles: true }));
    expect(dropzone()).not.toHaveAttribute('data-drag-accept');
    // A text file, or two files in single mode.
    fireEvent.dragOver(dropzone(), { dataTransfer: drag('text/plain') });
    expect(dropzone()).toHaveAttribute('data-drag-reject', '');
    fireEvent(dropzone(), new MouseEvent('dragleave', { bubbles: true }));
    fireEvent.dragOver(dropzone(), { dataTransfer: drag('image/png', 'image/png') });
    expect(dropzone()).toHaveAttribute('data-drag-reject', '');
  });

  function Listed(props: RootProps) {
    return (
      <Root data-testid='fi' maxFiles={5} {...props}>
        <Trigger>Browse</Trigger>
        <HiddenInput />
        <List aria-label='Attachments'>
          <Item data-testid='item'>
            <ItemRemove />
          </Item>
        </List>
      </Root>
    );
  }
  const items = () => screen.getAllByRole('listitem');
  const names = () => items().map(item => item.querySelector('button')?.getAttribute('aria-label'));

  it('each file shows as an item; a remove button is named after its file, out of the tab order', () => {
    const a = makeFile('a.png');
    const b = makeFile('b.pdf');
    render(<Listed defaultValue={[a, b]} />);
    expect(screen.getByRole('list', { name: 'Attachments' })).toBeInTheDocument();
    expect(names()).toEqual(['Remove a.png', 'Remove b.pdf']);
    const remove = screen.getByRole('button', { name: 'Remove a.png' });
    expect(remove).toHaveAttribute('tabindex', '-1');
    fireEvent.click(remove);
    expect(names()).toEqual(['Remove b.pdf']);
  });

  it("a function child gets each item's file, to show its name", () => {
    render(
      <Root defaultValue={[makeFile('a.png'), makeFile('b.pdf')]} maxFiles={5}>
        <HiddenInput />
        <List aria-label='Attachments'>{file => <Item>{file.name}</Item>}</List>
      </Root>,
    );
    expect(items().map(item => item.textContent)).toEqual(['a.png', 'b.pdf']);
  });

  it('the list is one tab stop, and arrow keys, Home and End move between items', async () => {
    const user = userEvent.setup();
    render(<Listed defaultValue={['a.png', 'b.pdf', 'c.png'].map(name => makeFile(name))} />);
    expect(items().map(item => item.tabIndex)).toEqual([0, -1, -1]);
    items()[0]?.focus();
    await user.keyboard('{ArrowDown}');
    expect(items()[1]).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(items()[2]).toHaveFocus();
    // The ends stop (UI SDK: no wrap).
    await user.keyboard('{ArrowDown}');
    expect(items()[2]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items()[0]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(items()[0]).toHaveFocus();
    await user.keyboard('{End}');
    expect(items()[2]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(items()[1]).toHaveFocus();
    // Tab leaves, and comes back to the item focused last.
    expect(items().map(item => item.tabIndex)).toEqual([-1, 0, -1]);
  });

  it('Backspace on a focused item removes it and focuses the next one, then the trigger', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <Listed
        defaultValue={['a.png', 'b.pdf'].map(name => makeFile(name))}
        onValueChange={onValueChange}
      />,
    );
    items()[0]?.focus();
    await user.keyboard('{Backspace}');
    expect(names()).toEqual(['Remove b.pdf']);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'remove-press' });
    expect(items()[0]).toHaveFocus();
    await user.keyboard('{Delete}');
    expect(screen.queryAllByRole('listitem')).toEqual([]);
    expect(screen.getByRole('button', { name: 'Browse' })).toHaveFocus();
  });

  it('a removal a controlled owner ignores keeps the item and its focus', async () => {
    const user = userEvent.setup();
    const a = makeFile('a.png');
    render(<Listed value={[a]} onValueChange={() => undefined} />);
    items()[0]?.focus();
    await user.keyboard('{Backspace}');
    expect(names()).toEqual(['Remove a.png']);
    expect(items()[0]).toHaveFocus();
  });

  it("ItemName and ItemSize show the item's file name and size", () => {
    render(
      <Root defaultValue={[makeFile('a.png', 2000)]}>
        <List>
          <Item>
            <ItemName data-testid='name' />
            <ItemSize data-testid='size' />
          </Item>
        </List>
      </Root>,
    );
    expect(screen.getByTestId('name')).toHaveTextContent('a.png');
    expect(screen.getByTestId('name')).toHaveAttribute('data-slot', 'file-upload-item-name');
    expect(screen.getByTestId('size')).toHaveTextContent('2 kB');
    expect(screen.getByTestId('size')).toHaveAttribute('data-slot', 'file-upload-item-size');
  });

  it('Rejections is an alert that renders its child once per rejected file, until a file is accepted', () => {
    render(
      <Root data-testid='fi' accept='image/*' maxFiles={5}>
        <HiddenInput />
        <Rejections data-testid='rejected'>
          {rejection => <p>{`${rejection.file.name}: ${rejection.reasons.join(', ')}`}</p>}
        </Rejections>
      </Root>,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('data-slot', 'file-upload-rejections');
    expect(alert).toBeEmptyDOMElement();
    pick(makeFile('a.txt'), makeFile('b.txt'));
    expect([...alert.children].map(line => line.textContent)).toEqual([
      'a.txt: file-type',
      'b.txt: file-type',
    ]);
    pick(makeFile('c.png', 3, 'image/png'));
    expect(alert).toBeEmptyDOMElement();
  });
});
