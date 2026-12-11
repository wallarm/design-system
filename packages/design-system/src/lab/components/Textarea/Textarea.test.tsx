// The lab Textarea against DS Textarea on Ark: every components/Textarea/Textarea.test.tsx scenario
// (its duplicated Rendering, Disabled, Error and Auto-resize describes once), useAutoResize through
// the lab Textarea (Task 1 row I2), the Field wiring and look parity.
import { createRef } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Textarea as DsTextarea } from '../../../components/Textarea';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { watchAdd } from '../../testing/watchAdd';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { Textarea, type TextareaProps, type TextareaSize } from '.';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the <textarea>', () => {
    render(<Textarea data-testid='textarea' data-analytics-id='COMMENT_FIELD' />);

    const textarea = screen.getByTestId('textarea');
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('data-analytics-id', 'COMMENT_FIELD');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'rule', field: 'description' });

    render(
      <Textarea
        data-testid='textarea'
        data-analytics-id='COMMENT_FIELD'
        data-analytics-props={payload}
      />,
    );

    const textarea = screen.getByTestId('textarea');
    expect(textarea).toHaveAttribute('data-analytics-id', 'COMMENT_FIELD');
    expect(textarea).toHaveAttribute('data-analytics-props', payload);
  });

  it('consumer attrs land on <textarea>, not the wrapper <div>', () => {
    const { container } = render(
      <Textarea data-testid='textarea' data-analytics-id='COMMENT_FIELD' />,
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.tagName).toBe('DIV');
    expect(wrapper).not.toHaveAttribute('data-analytics-id');

    const textarea = screen.getByTestId('textarea');
    expect(textarea).toHaveAttribute('data-analytics-id', 'COMMENT_FIELD');
  });
});

describe('Rendering', () => {
  it('renders data-slot="textarea" on the root element', () => {
    const { container } = render(<Textarea />);
    expect(container.querySelector('[data-slot="textarea"]')).toBeInTheDocument();
  });

  it('renders a native <textarea> element', () => {
    render(<Textarea data-testid='textarea' />);
    expect(screen.getByTestId('textarea').tagName).toBe('TEXTAREA');
  });

  it('applies placeholder text', () => {
    render(<Textarea placeholder='Enter text...' />);
    expect(screen.getByPlaceholderText('Enter text...')).toBeInTheDocument();
  });

  it('renders standalone without children prop', () => {
    const { container } = render(<Textarea />);

    expect(container.querySelector('[data-slot="textarea"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="textarea-footer"]')).not.toBeInTheDocument();
  });

  it('draws the resize glyph only without auto-resize', () => {
    const { container, rerender } = render(<Textarea />);
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 12 12');
    rerender(<Textarea maxRows={5} />);
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('Disabled state', () => {
  it('sets disabled attribute on <textarea>', () => {
    render(<Textarea data-testid='textarea' disabled />);
    expect(screen.getByTestId('textarea')).toBeDisabled();
  });

  it('sets aria-disabled when disabled', () => {
    render(<Textarea data-testid='textarea' disabled />);
    expect(screen.getByTestId('textarea')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Error state', () => {
  it('sets aria-invalid when invalid is true', () => {
    render(<Textarea data-testid='textarea' invalid />);
    expect(screen.getByTestId('textarea')).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not set aria-invalid when invalid is false', () => {
    render(<Textarea data-testid='textarea' />);
    expect(screen.getByTestId('textarea')).toHaveAttribute('aria-invalid', 'false');
  });
});

describe('Auto-resize mode', () => {
  it('sets resize-none class when maxRows is provided', () => {
    render(<Textarea data-testid='textarea' minRows={1} maxRows={5} />);
    const textarea = screen.getByTestId('textarea');
    expect(textarea.className).toContain('resize-none');
  });

  it('sets rows attribute from minRows', () => {
    render(<Textarea data-testid='textarea' minRows={3} maxRows={5} />);
    expect(screen.getByTestId('textarea')).toHaveAttribute('rows', '3');
  });

  it('defaults minRows to 1 when only maxRows is set', () => {
    render(<Textarea data-testid='textarea' maxRows={5} />);
    expect(screen.getByTestId('textarea')).toHaveAttribute('rows', '1');
  });

  it('sizes itself between minRows and maxRows on input, and calls onInput', () => {
    // jsdom never lays out, so the content height is stubbed (as useAutoResize.test.ts).
    rs.spyOn(window, 'getComputedStyle').mockReturnValue({
      lineHeight: '20px',
      paddingTop: '8px',
      paddingBottom: '8px',
      borderTopWidth: '1px',
      borderBottomWidth: '1px',
    } as CSSStyleDeclaration);
    const onInput = rs.fn();
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} minRows={1} maxRows={5} onInput={onInput} />);
    const textarea = ref.current as HTMLTextAreaElement;
    // The layout effect sized it to one row: 20 + 16 padding + 2 border.
    expect(textarea.style.height).toBe('38px');

    let scrollHeight = 76;
    Object.defineProperty(textarea, 'scrollHeight', { get: () => scrollHeight });
    fireEvent.input(textarea, { target: { value: 'a\nb\nc' } });
    expect(textarea.style.height).toBe('78px');
    expect(textarea.style.overflowY).toBe('hidden');
    expect(onInput).toHaveBeenCalledTimes(1);

    scrollHeight = 500;
    fireEvent.input(textarea, { target: { value: 'many lines' } });
    expect(textarea.style.height).toBe('118px');
    expect(textarea.style.overflowY).toBe('auto');
    rs.restoreAllMocks();
  });
});

describe('Size variants', () => {
  it('renders the small size at 64px min-height (matches Figma spec)', () => {
    render(<Textarea data-testid='textarea' size='small' />);
    expect(screen.getByTestId('textarea').className).toContain('min-h-[64px]');
  });

  it('renders the medium size at 72px min-height', () => {
    render(<Textarea data-testid='textarea' size='medium' />);
    expect(screen.getByTestId('textarea').className).toContain('min-h-[72px]');
  });

  it('renders the default size at 76px min-height with no size prop', () => {
    render(<Textarea data-testid='textarea' />);
    expect(screen.getByTestId('textarea').className).toContain('min-h-[76px]');
  });

  it('renders the inline-edit size at 4px padding, 64px min-height', () => {
    render(<Textarea data-testid='textarea' size='inline-edit' />);
    expect(screen.getByTestId('textarea').className).toContain('py-4');
    expect(screen.getByTestId('textarea').className).toContain('min-h-[64px]');
  });
});

describe('Field state', () => {
  it('inherits invalid and disabled from the Field', () => {
    render(
      <Field invalid disabled>
        <Textarea />
      </Field>,
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveAttribute('aria-disabled', 'true');
  });

  it('lets explicit control props win over the Field', () => {
    render(
      <Field invalid disabled>
        <Textarea invalid={false} disabled={false} />
      </Field>,
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('aria-invalid', 'false');
    expect(textarea).toBeEnabled();
  });

  it("is the Field's control part: its own aria-describedby replaces the Field's, as Ark", async () => {
    render(
      <Field>
        <Textarea aria-describedby='own' />
        <FieldDescription>Hint</FieldDescription>
      </Field>,
    );
    // After the found-control microtask, which would append the description to a found control.
    await act(async () => undefined);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'own');
  });

  it('takes the control id and description, and its label focuses it', async () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <Field id='fb'>
        <FieldLabel>Feedback</FieldLabel>
        <Textarea ref={ref} rows={4} />
        <FieldDescription>Share your thoughts.</FieldDescription>
      </Field>,
    );

    const textarea = screen.getByRole('textbox', { name: 'Feedback' });
    expect(ref.current).toBe(textarea);
    expect(textarea).toHaveAttribute('id', 'fb');
    // DS quirk, copied: `rows={effectiveMinRows}` comes after the props, so a consumer `rows`
    // without auto-resize is dropped (the DS Field Textareas story's `rows={4}` renders no rows).
    expect(textarea).not.toHaveAttribute('rows');
    await waitFor(() =>
      expect(textarea).toHaveAttribute('aria-describedby', 'field::fb::helper-text'),
    );
    await userEvent.setup().click(screen.getByText('Feedback'));
    expect(textarea).toHaveFocus();
  });
});

const LAB_ONLY = ['data-slot', 'data-filled', 'data-disabled', 'data-readonly', 'data-required'];

describe('look parity with DS Textarea', () => {
  const states: [string, Record<string, unknown>][] = [
    ['Basic', {}],
    ['Size medium', { size: 'medium' }],
    ['Size small', { size: 'small' }],
    ['Disabled', { disabled: true }],
    ['WithValue', { value: 'Some value...', readOnly: true }],
    ['WithError', { invalid: true }],
    ['AutoResize', { minRows: 1, maxRows: 5 }],
  ];
  for (const [name, props] of states) {
    it(`matches in ${name}`, async () => {
      const { invalid, ...rest } = props;
      const lab = <Textarea placeholder='Placeholder' {...props} />;
      const ark = (
        <DsTextarea placeholder='Placeholder' {...rest} error={invalid as boolean | undefined} />
      );
      // The lab <textarea> is `textarea-control`; DS's carries no data-slot. Compared below.
      expect(await lookParity(lab, ark, { ignoreSlots: ['textarea-control'] })).toBe('');
      // lookParity reads slotted elements; the inner <textarea> and the glyph carry no data-slot.
      // The textarea primitive's slot and state attributes are lab-only: no DS class reads them.
      const look = (container: HTMLElement) =>
        [...container.querySelectorAll('textarea, svg, path')].map(el =>
          [...el.attributes]
            .filter(a => !['id', 'style', ...LAB_ONLY].includes(a.name))
            .map(
              a =>
                `${a.name}=${a.name === 'class' ? a.value.split(' ').sort().join(' ') : a.value}`,
            )
            .sort(),
        );
      const labLook = look(render(lab).container);
      const arkLook = look(render(ark).container);
      expect(labLook).toEqual(arkLook);
    });
  }
});

describe('Props', () => {
  it('takes invalid, not error (textarea-api #1)', () => {
    type Pins = [
      Equals<Extract<keyof TextareaProps, 'error'>, never>,
      Equals<TextareaProps['invalid'], boolean | undefined>,
      Equals<TextareaSize, 'default' | 'medium' | 'small' | 'inline-edit'>,
    ];
    const pins: Pins = [true, true, true];
    expect(pins).toHaveLength(3);
    // Type-only: never rendered, so no unknown `error` attribute reaches the DOM.
    // @ts-expect-error `error` is gone; it is `invalid`.
    const withError = () => <Textarea error />;
    expect(withError).toBeTypeOf('function');
  });
});

// The markup before the lab Textarea joined the native field (Task 9): joining adds no attribute.
const BEFORE_JOIN =
  '<div class="relative" data-slot="textarea"><textarea data-testid="textarea" placeholder="Note" aria-invalid="false" aria-disabled="false" class="flex w-full px-12 rounded-8 border bg-component-input-bg font-sans text-sm text-text-primary placeholder:text-text-secondary placeholder:text-sm shadow-xs transition-[color,border,box-shadow] focus-visible:outline-none focus-visible:ring-3 disabled:aria-disabled:cursor-not-allowed disabled:aria-disabled:opacity-50 border-border-primary hover:not-disabled:border-component-border-input-hover focus-visible:not-disabled:border-border-strong-primary focus-visible:ring-focus-primary h-36 py-8 [scrollbar-width:thin] min-h-[76px]"></textarea><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 12 12" class="icon-inherit w-12 h-12 absolute bottom-0 right-0 text-icon-secondary pointer-events-none"><path d="M6 8L8 6M8 3L3 8" stroke="currentColor" stroke-linecap="round"></path></svg></div>';

describe('agent bridge', () => {
  it('the textarea primitive joins, adding only its data-slot', () => {
    const { add, restore } = watchAdd();
    try {
      const { container } = render(<Textarea data-testid='textarea' placeholder='Note' />);
      const textarea = container.querySelector('textarea');
      expect(textarea?.getAttribute('data-slot')).toBe('textarea-control');
      textarea?.removeAttribute('data-slot');
      const sorted = (html: string) => {
        const host = document.createElement('div');
        host.innerHTML = html;
        const el = host.querySelector('textarea');
        return el ? [...el.attributes].map(({ name, value }) => `${name}=${value}`).sort() : [];
      };
      expect(sorted(container.innerHTML)).toEqual(sorted(BEFORE_JOIN));
      expect(add).toHaveBeenCalledTimes(1);
      const [instance] = add.mock.calls[0] ?? [];
      expect(instance?.name).toBe('textarea');
      expect(instance?.parts.get('root:')?.el).toBe(screen.getByTestId('textarea'));
    } finally {
      restore();
    }
  });
});
