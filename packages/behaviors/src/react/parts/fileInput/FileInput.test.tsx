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
import { Dropzone, HiddenInput, Root, Trigger, useFileInputState } from './FileInput';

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
const input = () => byId('fi--hidden-input') as HTMLInputElement;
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
  const target = globalThis as { DataTransfer?: unknown };
  const previous = target.DataTransfer;
  target.DataTransfer = TestDataTransfer;
  return () => {
    if (original) Object.defineProperty(HTMLInputElement.prototype, 'files', original);
    target.DataTransfer = previous;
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
    for (const props of [{ disabled: true }, { readOnly: true }] as RootProps[]) {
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
      'picker' | 'drop' | 'remove-press' | 'reset' | 'imperative'
    > = true;
    expect(exact).toBe(true);
  });

  it('onReject details: picker, drop, or the imperative addFiles', () => {
    const exact: Equals<
      FileInputRejectDetails,
      { reason: 'picker' | 'drop' | 'imperative'; event?: Event; source: ChangeSource }
    > = true;
    expect(exact).toBe(true);
  });
});
