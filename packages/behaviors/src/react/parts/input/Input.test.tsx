// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/input.test.ts, text-fields.test.ts (the input cases), text-field-default.test.ts,
// textarea.test.ts, and packages/react/test/input-reset.test.tsx, input-cancel-types.test.tsx,
// input-clear-initial.test.tsx, agent-text-field-value.test.tsx and agent-input-read-only.test.tsx.
// Ours: through the React parts in jsdom instead of fake elements and `part()` reads; the undo
// rule of `setValue` in the focused field, `clearOnEscape` and a kept Clear part.
import { useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '../../../agent/agent';
import { setPlatform } from '../../../behaviors/focus-and-keys/shortcut';
import { createInputController } from '../../../primitives/input/inputPrimitive';
import { InputRoot as Input, InputClear, InputGroup, TextareaRoot as Textarea } from './Input';

const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));
// The prototype's setter and an `input` event, as typing changes the value.
function type(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

afterEach(() => {
  cleanup();
  rs.unstubAllGlobals();
  rs.restoreAllMocks();
});

describe('input', () => {
  it('marks whether it holds text, and the native states it is given', () => {
    render(
      <>
        <Input aria-label='a' data-testid='a' />
        <Input aria-label='b' data-testid='b' defaultValue='Ada' disabled required />
      </>,
    );
    const a = screen.getByTestId('a');
    expect(a).toHaveAttribute('data-slot', 'input');
    expect(a).not.toHaveAttribute('data-filled');
    const b = screen.getByTestId('b');
    expect(b).toHaveAttribute('data-filled', '');
    expect(b).toHaveAttribute('data-disabled', '');
    expect(b).toHaveAttribute('data-required', '');
    // Ours: the native states reach the element too.
    expect(b).toBeDisabled();
    expect(b).toBeRequired();
  });

  it('the controller reports its changes with a reason, and a cancel keeps the value', () => {
    const controller = createInputController();
    const onValueChange = rs.fn((value: string, details: { reason: string; cancel(): void }) => {
      if (value === 'nope') details.cancel();
    });
    render(
      <Input
        aria-label='Name'
        defaultValue='Ada'
        controller={controller}
        onValueChange={onValueChange}
      />,
    );
    act(() => {
      controller.setValue('Grace');
      controller.setValue('nope');
      controller.clear();
    });
    expect(controller.getValue()).toBe('');
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled');
    expect(onValueChange.mock.calls.map(([value, details]) => [value, details.reason])).toEqual([
      ['Grace', 'imperative'],
      ['nope', 'imperative'],
      ['', 'imperative'],
    ]);
  });

  it('a controlled input keeps its value until the new one arrives', () => {
    const controller = createInputController();
    const onValueChange = rs.fn();
    render(
      <Input aria-label='Name' value='Ada' controller={controller} onValueChange={onValueChange} />,
    );
    act(() => {
      controller.setValue('Grace');
    });
    expect(onValueChange).toHaveBeenCalledWith(
      'Grace',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(controller.getValue()).toBe('Ada');
  });

  it('typing reports input-change, and a canceled keystroke puts the text back', () => {
    const reasons: string[] = [];
    render(
      <Input
        aria-label='Name'
        defaultValue='Ada'
        onValueChange={(value, details) => {
          reasons.push(details.reason);
          if (value === 'Adax') details.cancel();
        }}
      />,
    );
    const el = screen.getByRole<HTMLInputElement>('textbox');
    type(el, 'Adax');
    expect(el.value).toBe('Ada');
    type(el, 'Grace');
    expect(el.value).toBe('Grace');
    expect(reasons).toEqual(['input-change', 'input-change']);
  });

  // Ours: a handle's part reads this render's options, so the controlled value never reads back stale.
  it('a controlled input marks data-filled once its owner takes the typed value', () => {
    function Controlled() {
      const [value, setValue] = useState('');
      return <Input aria-label='Name' value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    const el = screen.getByRole<HTMLInputElement>('textbox');
    type(el, 'Ada');
    expect(el).toHaveValue('Ada');
    expect(el).toHaveAttribute('data-filled', '');
  });

  // Ours (R265): in the focused field a controller's write is one native edit the person can undo.
  it('setValue in the focused field is one undoable edit, elsewhere a typed write', () => {
    const controller = createInputController();
    render(<Input aria-label='Name' defaultValue='Ada' controller={controller} />);
    const el = screen.getByRole<HTMLInputElement>('textbox');
    const exec = rs.fn(() => false);
    document.execCommand = exec as unknown as typeof document.execCommand;
    act(() => {
      controller.setValue('Grace');
    });
    expect(exec).not.toHaveBeenCalled();
    act(() => el.focus());
    act(() => {
      controller.setValue('Lin');
    });
    expect(exec).toHaveBeenCalledWith('insertText', false, 'Lin');
    expect(el.value).toBe('Lin');
  });

  // Upstream text-field-default.test.ts.
  it.each([
    ['number', 'abc', ''],
    ['text', 'Ada\nLovelace', 'AdaLovelace'],
  ] as const)(
    'the default of a %s input reads back as the browser keeps it',
    (kind, defaultValue, value) => {
      const controller = createInputController();
      render(
        <Input
          aria-label='Field'
          type={kind}
          defaultValue={defaultValue}
          controller={controller}
        />,
      );
      const el = document.querySelector('input') as HTMLInputElement;
      expect(el.value).toBe(value);
      expect(controller.getValue()).toBe(value);
      expect(el.hasAttribute('data-filled')).toBe(!!value);
    },
  );

  // Upstream input-cancel-types.test.tsx.
  it.each([
    ['time', '09:00', '09:30'],
    ['number', '4', '45'],
    ['email', 'a@b.co', 'a@b.cox'],
  ])(
    'a canceled change on a %s input puts the value back without throwing',
    (kind, before, after) => {
      render(
        <Input
          type={kind}
          aria-label='Field'
          defaultValue={before}
          onValueChange={(_value, details) => details.cancel()}
        />,
      );
      const el = document.querySelector('input') as HTMLInputElement;
      expect(() => type(el, after)).not.toThrow();
      expect(el.value).toBe(before);
    },
  );
});

// Upstream input-reset.test.tsx.
describe('a form reset', () => {
  function Controlled({
    Control,
    reasons,
    keep = false,
  }: {
    Control: typeof Input | typeof Textarea;
    reasons: string[];
    keep?: boolean;
  }) {
    const [value, setValue] = useState('start');
    return (
      <Control
        aria-label='Name'
        value={value}
        defaultValue='start'
        onValueChange={(next, details) => {
          reasons.push(details.reason);
          if (keep && details.reason === 'reset') return details.cancel();
          setValue(next);
        }}
      />
    );
  }

  async function typeAndReset(ui: React.ReactNode) {
    rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<form>{ui}</form>);
    const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
    if (!el) throw new Error('no field');
    type(el, 'typed');
    await settle();
    act(() => el.form?.reset());
    await settle();
    return el;
  }

  it.each([
    ['Input', Input],
    ['Textarea', Textarea],
  ] as const)('a controlled %s with defaultValue returns to it on reset', async (_, Control) => {
    const reasons: string[] = [];
    const el = await typeAndReset(<Controlled Control={Control} reasons={reasons} />);
    expect({ value: el.value, reasons }).toEqual({
      value: 'start',
      reasons: ['input-change', 'reset'],
    });
  });

  it.each([
    ['Input', Input],
    ['Textarea', Textarea],
  ] as const)('a controlled %s keeps its value when the reset is canceled', async (_, Control) => {
    const reasons: string[] = [];
    const el = await typeAndReset(<Controlled Control={Control} reasons={reasons} keep />);
    expect({ value: el.value, reasons }).toEqual({
      value: 'typed',
      reasons: ['input-change', 'reset'],
    });
  });

  it('an uncontrolled Input returns to its defaultValue on reset', async () => {
    const reasons: string[] = [];
    const el = await typeAndReset(
      <Input
        aria-label='Name'
        defaultValue='start'
        onValueChange={(_, details) => reasons.push(details.reason)}
      />,
    );
    expect({ value: el.value, reasons }).toEqual({
      value: 'start',
      reasons: ['input-change', 'reset'],
    });
  });

  it('a controlled Input with no defaultValue keeps its value on reset', async () => {
    function Bare() {
      const [value, setValue] = useState('start');
      return <Input aria-label='Name' value={value} onValueChange={setValue} />;
    }
    const el = await typeAndReset(<Bare />);
    expect(el.value).toBe('typed');
  });
});

describe('input group', () => {
  it.each([
    ['defaultValue', { defaultValue: 'example.com' }],
    ['value', { value: 'example.com', onValueChange: () => undefined }],
  ] as const)(
    'the clear button shows from the first render when %s starts with text',
    (_, props) => {
      render(
        <InputGroup>
          <Input aria-label='Website' {...props} />
          <InputClear aria-label='Clear website' />
        </InputGroup>,
      );
      expect(screen.getByRole('button', { name: 'Clear website' })).toBeInTheDocument();
    },
  );

  it('marks the field state, and the clear button hides while empty, disabled or read-only', async () => {
    const { rerender } = render(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-slot', 'input-group');
    expect(group).toHaveAttribute('data-filled', '');
    rerender(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' disabled />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    await settle();
    expect(group).toHaveAttribute('data-disabled', '');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    rerender(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' readOnly />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    await settle();
    expect(group).toHaveAttribute('data-readonly', '');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('a press on the clear button empties the field with clear-press and focuses it', () => {
    const reasons: string[] = [];
    render(
      <InputGroup>
        <Input
          aria-label='Search'
          defaultValue='ada'
          onValueChange={(_, details) => reasons.push(details.reason)}
        />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(reasons).toEqual(['clear-press']);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('a press on the group’s own text focuses the field, not one on a button', () => {
    render(
      <InputGroup>
        <span>https://</span>
        <Input aria-label='Site' />
        <button type='button'>Go</button>
      </InputGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByRole('textbox')).not.toHaveFocus();
    fireEvent.click(screen.getByText('https://'));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('Escape empties a filled field with a Clear part, unless clearOnEscape is off', () => {
    const outer = rs.fn();
    render(
      <div onKeyDown={event => outer(event.nativeEvent.defaultPrevented)}>
        <InputGroup>
          <Input aria-label='Search' defaultValue='ada' />
          <InputClear aria-label='Clear' />
        </InputGroup>
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(outer).toHaveBeenLastCalledWith(true);
    cleanup();
    render(
      <div onKeyDown={event => outer(event.nativeEvent.defaultPrevented)}>
        <InputGroup clearOnEscape={false}>
          <Input aria-label='Search' defaultValue='ada' />
          <InputClear aria-label='Clear' />
        </InputGroup>
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.getByRole('textbox')).toHaveValue('ada');
    expect(outer).toHaveBeenLastCalledWith(false);
  });

  it('keepMounted="inert" keeps the empty field’s clear button in place, hidden', () => {
    render(
      <InputGroup>
        <Input aria-label='Search' />
        <InputClear aria-label='Clear' keepMounted='inert' data-testid='clear' />
      </InputGroup>,
    );
    const clear = screen.getByTestId('clear');
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    expect(clear).toHaveAttribute('data-hidden', '');
    type(screen.getByRole('textbox'), 'a');
    expect(clear).not.toHaveAttribute('data-hidden');
  });
});

describe('textarea', () => {
  // Stands in for a <textarea> with a 1px border, 8px padding and 20px lines.
  function fakeLayout() {
    // Without `field-sizing`, so it measures.
    rs.stubGlobal('CSS', { supports: () => false });
    const proto = HTMLTextAreaElement.prototype;
    const lines = (el: HTMLTextAreaElement) => el.value.split('\n').length;
    const scroll = (el: HTMLTextAreaElement) => 16 + 20 * lines(el);
    rs.spyOn(proto, 'scrollHeight', 'get').mockImplementation(function (this: HTMLTextAreaElement) {
      return scroll(this);
    });
    rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      const el = this as HTMLTextAreaElement;
      return el.style.height === 'auto' || el.style.height === ''
        ? scroll(el) + 2
        : Number.parseFloat(el.style.height);
    });
    rs.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
      return (this as HTMLElement).offsetHeight - 2;
    });
  }

  it('marks its state with data attributes', () => {
    render(<Textarea aria-label='Note' defaultValue='Hello' disabled readOnly required />);
    const el = screen.getByRole('textbox');
    expect(el).toHaveAttribute('data-filled', '');
    expect(el).toHaveAttribute('data-disabled', '');
    expect(el).toHaveAttribute('data-readonly', '');
    expect(el).toHaveAttribute('data-required', '');
  });

  it('without autoResize, it leaves its height alone', () => {
    fakeLayout();
    render(<Textarea aria-label='Note' />);
    type(screen.getByRole<HTMLTextAreaElement>('textbox'), 'One\nTwo\nThree');
    expect(screen.getByRole('textbox').style.height).toBe('');
  });

  it('with autoResize, it fits its text after typing, writes from code and controller changes', () => {
    fakeLayout();
    const controller = createInputController();
    const { unmount } = render(<Textarea aria-label='Note' autoResize controller={controller} />);
    const el = screen.getByRole<HTMLTextAreaElement>('textbox');
    expect(el.style.height).toBe('38px');
    el.value = 'One\nTwo\nThree';
    expect(el.style.height).toBe('78px');
    act(() => {
      controller.setValue('One');
    });
    expect(el.style.height).toBe('38px');
    type(el, 'One\nTwo');
    expect(el.style.height).toBe('58px');
    unmount();
    expect(el.style.height).toBe('');
    // Ours: React's own value tracker stays on the element; the wrapper that measured is gone.
    el.value = 'One\nTwo';
    expect(el.style.height).toBe('');
  });

  it('with autoResize, browsers with field-sizing size it with CSS', () => {
    rs.stubGlobal('CSS', {
      supports: (property: string, value: string) =>
        property === 'field-sizing' && value === 'content',
    });
    const { unmount } = render(<Textarea aria-label='Note' autoResize defaultValue='One' />);
    const el = screen.getByRole('textbox');
    expect(el.style.getPropertyValue('field-sizing')).toBe('content');
    unmount();
    expect(el.style.getPropertyValue('field-sizing')).toBe('');
  });

  it('turning autoResize on or off after binding starts or stops fitting', () => {
    fakeLayout();
    const { rerender } = render(<Textarea aria-label='Note' defaultValue={'One\nTwo'} />);
    const el = screen.getByRole('textbox');
    expect(el.style.height).toBe('');
    rerender(<Textarea aria-label='Note' defaultValue={'One\nTwo'} autoResize />);
    expect(el.style.height).toBe('58px');
    rerender(<Textarea aria-label='Note' defaultValue={'One\nTwo'} />);
    expect(el.style.height).toBe('');
  });

  describe('submitShortcut', () => {
    function setup(props: Partial<React.ComponentProps<typeof Textarea>> = {}, inForm = true) {
      const requestSubmit = rs.fn();
      const field = <Textarea aria-label='Message' defaultValue='Hi Hollis' {...props} />;
      render(inForm ? <form>{field}</form> : field);
      const el = screen.getByRole<HTMLTextAreaElement>('textbox');
      if (el.form) el.form.requestSubmit = requestSubmit;
      const press = (keys: Partial<KeyboardEventInit> & { keyCode?: number } = {}) =>
        !fireEvent.keyDown(el, { key: 'Enter', ...keys });
      return { press, requestSubmit };
    }

    afterEach(() => setPlatform('other'));

    it('without it, Enter starts a new line and nothing submits', () => {
      const { press, requestSubmit } = setup();
      expect(press()).toBe(false);
      expect(press({ ctrlKey: true })).toBe(false);
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('with enter, Enter submits the form and Shift+Enter starts a new line', () => {
      const { press, requestSubmit } = setup({ submitShortcut: 'enter' });
      expect(press({ shiftKey: true })).toBe(false);
      expect(press({ ctrlKey: true })).toBe(false);
      expect(requestSubmit).not.toHaveBeenCalled();
      expect(press()).toBe(true);
      expect(requestSubmit).toHaveBeenCalledTimes(1);
    });

    it('with mod+enter, Ctrl+Enter submits and Enter starts a new line', () => {
      const { press, requestSubmit } = setup({ submitShortcut: 'mod+enter' });
      expect(press()).toBe(false);
      expect(press({ metaKey: true })).toBe(false);
      expect(press({ ctrlKey: true, shiftKey: true })).toBe(false);
      expect(requestSubmit).not.toHaveBeenCalled();
      expect(press({ ctrlKey: true })).toBe(true);
      expect(requestSubmit).toHaveBeenCalledTimes(1);
    });

    it('with mod+enter on Apple platforms, Command+Enter submits', () => {
      setPlatform('apple');
      const { press, requestSubmit } = setup({ submitShortcut: 'mod+enter' });
      expect(press({ ctrlKey: true })).toBe(false);
      expect(press({ metaKey: true })).toBe(true);
      expect(requestSubmit).toHaveBeenCalledTimes(1);
    });

    it('onSubmit gets the value and the key press instead of the form submitting', () => {
      const onSubmit = rs.fn();
      const { press, requestSubmit } = setup({ submitShortcut: 'enter', onSubmit });
      press();
      expect(onSubmit).toHaveBeenCalledWith('Hi Hollis', { event: expect.any(KeyboardEvent) });
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('outside a form and without onSubmit, the shortcut leaves Enter to add a line', () => {
      const { press } = setup({ submitShortcut: 'enter' }, false);
      expect(press()).toBe(false);
    });

    it('outside a form, onSubmit still runs on the shortcut', () => {
      const onSubmit = rs.fn();
      const { press } = setup({ submitShortcut: 'mod+enter', onSubmit }, false);
      expect(press({ ctrlKey: true })).toBe(true);
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('nothing submits while an input method composes', () => {
      const onSubmit = rs.fn();
      const { press } = setup({ submitShortcut: 'enter', onSubmit });
      expect(press({ isComposing: true } as KeyboardEventInit)).toBe(false);
      // Safari ends a composition with isComposing false and key code 229.
      expect(press({ keyCode: 229 })).toBe(false);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});

// Upstream agent-text-field-value.test.tsx and agent-input-read-only.test.tsx.
describe('an agent', () => {
  const fields = [
    ['an Input', Input],
    ['a Textarea', Textarea as unknown as typeof Input],
  ] as const;

  async function setValue(Field: typeof Input, value: unknown) {
    const changes: unknown[] = [];
    render(<Field aria-label='Code' maxLength={3} onValueChange={next => changes.push(next)} />);
    await settle();
    let ok: boolean | undefined;
    await act(async () => {
      ok = (
        await createAgent().act({ steps: [{ ref: 'Code', action: 'setValue', args: [value] }] })
      ).ok;
    });
    const field = document.querySelector<HTMLInputElement>('input, textarea');
    return { ok, changes, shown: field?.value };
  }

  it.each(
    fields.flatMap(([name, Field]) =>
      [null, { a: 1 }, ['a', 'b'], true, 'abcdef'].map(
        value => [JSON.stringify(value), name, Field, value] as const,
      ),
    ),
  )('setValue refuses %s on %s', async (_, __, Field, value) => {
    expect(await setValue(Field, value)).toEqual({ ok: false, changes: [], shown: '' });
  });

  it.each(fields)('setValue on %s takes text that fits, and a number as text', async (_, Field) => {
    expect(await setValue(Field, 'abc')).toEqual({ ok: true, changes: ['abc'], shown: 'abc' });
    cleanup();
    expect(await setValue(Field, 42)).toEqual({ ok: true, changes: ['42'], shown: '42' });
  });

  it.each(['setValue', 'clear'])('%s leaves a read-only Input as it is', async action => {
    render(<Input aria-label='Email' defaultValue='a@b.co' readOnly />);
    await settle();
    let ok: boolean | undefined;
    await act(async () => {
      ok = (
        await createAgent().act({
          steps: [{ ref: 'Email', action, args: action === 'clear' ? [] : ['x@y.co'] }],
        })
      ).ok;
    });
    expect(ok).toBe(false);
    expect(document.querySelector('input')?.value).toBe('a@b.co');
  });

  it('still types in an Input that is not read-only', async () => {
    render(<Input aria-label='Email' defaultValue='a@b.co' />);
    await settle();
    let ok: boolean | undefined;
    await act(async () => {
      ok = (
        await createAgent().act({ steps: [{ ref: 'Email', action: 'setValue', args: ['x@y.co'] }] })
      ).ok;
    });
    expect(ok).toBe(true);
    expect(document.querySelector('input')?.value).toBe('x@y.co');
  });
});
