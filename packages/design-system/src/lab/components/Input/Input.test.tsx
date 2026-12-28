// The lab Input against DS Input on Ark: every components/Input/Input.test.tsx scenario, the R56
// precedence, the label click (Task 1 row I4), the Inputs story's references and look parity.
import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { Input, type InputProps, type InputSize } from '.';
import * as DsField from '../../../components/Field';
import { Input as DsInput } from '../../../components/Input';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { watchAdd } from '../../testing/watchAdd';
import * as LabField from '../Field';

const { Field, FieldDescription, FieldError, FieldLabel } = LabField;

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the <input>', () => {
    render(<Input data-testid='input' data-analytics-id='HOST_FILTER' />);

    const input = screen.getByTestId('input');
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('data-analytics-id', 'HOST_FILTER');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'host', field: 'name' });

    render(
      <Input data-testid='input' data-analytics-id='HOST_FILTER' data-analytics-props={payload} />,
    );

    const input = screen.getByTestId('input');
    expect(input).toHaveAttribute('data-analytics-id', 'HOST_FILTER');
    expect(input).toHaveAttribute('data-analytics-props', payload);
  });

  it('consumer attrs override the field merge on conflicting keys', () => {
    render(
      <Input data-testid='input' data-analytics-id='X' aria-label='consumer-label' disabled />,
    );

    const input = screen.getByTestId('input');
    expect(input).toHaveAttribute('data-analytics-id', 'X');
    expect(input).toHaveAttribute('aria-label', 'consumer-label');
    expect(input).toBeDisabled();
  });
});

describe('Size variants', () => {
  it('defaults to the default (36px) height with no size prop', () => {
    render(<Input data-testid='input' />);
    expect(screen.getByTestId('input').className).toContain('h-36');
  });

  it('renders the medium (32px) height', () => {
    render(<Input data-testid='input' size='medium' />);
    expect(screen.getByTestId('input').className).toContain('h-32');
  });

  it('renders the small (24px) height', () => {
    render(<Input data-testid='input' size='small' />);
    expect(screen.getByTestId('input').className).toContain('h-24');
  });

  it('renders the inline-edit (28px) height', () => {
    render(<Input data-testid='input' size='inline-edit' />);
    expect(screen.getByTestId('input').className).toContain('h-28');
  });
});

describe('Placeholder typography', () => {
  it('gives the placeholder an explicit line-height matching text-sm', () => {
    render(<Input data-testid='input' placeholder='Enter name' />);
    expect(screen.getByTestId('input').className).toContain('placeholder:text-sm');
  });
});

describe('Field state', () => {
  it('inherits invalid and disabled from the Field', () => {
    render(
      <Field invalid disabled>
        <Input />
      </Field>,
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('aria-disabled', 'true');
  });

  it('explicit invalid={false} and disabled={false} win over the Field', () => {
    render(
      <Field invalid disabled>
        <Input invalid={false} disabled={false} />
      </Field>,
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).toBeEnabled();
    expect(input).toHaveAttribute('aria-disabled', 'false');
  });

  it("an undefined prop never erases the Field's value (R56)", () => {
    render(
      <Field id='f' readOnly required>
        <Input id={undefined} readOnly={undefined} required={undefined} />
      </Field>,
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('id', 'f');
    expect(input).toHaveAttribute('readonly');
    expect(input).toBeRequired();
  });

  it("is the Field's control part: its own aria-describedby replaces the Field's, as Ark", async () => {
    render(
      <Field>
        <Input aria-describedby='own' />
        <FieldDescription>Hint</FieldDescription>
      </Field>,
    );
    // After the found-control microtask, which would append the description to a found control.
    await act(async () => undefined);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'own');
  });

  it("takes Ark's control attributes (Task 1 row F3)", async () => {
    render(
      <Field id='inv' invalid required>
        <FieldLabel>Name</FieldLabel>
        <Input data-testid='input' />
        <FieldDescription>Hint</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>,
    );

    const input = screen.getByTestId('input');
    await waitFor(() =>
      expect(input).toHaveAttribute('aria-errormessage', 'field::inv::error-text'),
    );
    expect(input).toHaveAttribute('id', 'inv');
    expect(input).toHaveAttribute('aria-describedby', 'field::inv::helper-text');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-disabled', 'false');
    expect(input).toHaveAttribute('data-invalid', '');
    expect(input).toHaveAttribute('data-required', '');
    expect(input).toBeRequired();
  });
});

describe('FieldLabel', () => {
  it('clicking the FieldLabel focuses the Input', async () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>,
    );

    await userEvent.setup().click(screen.getByText('Name'));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it("an Input with its own id keeps it, and the label's for follows (R57)", async () => {
    render(
      <Field id='field'>
        <FieldLabel>Name</FieldLabel>
        <Input id='mine' />
      </Field>,
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('id', 'mine');
    await waitFor(() => expect(screen.getByText('Name')).toHaveAttribute('for', 'mine'));
    await userEvent.setup().click(screen.getByText('Name'));
    expect(input).toHaveFocus();
  });
});

const IDREFS = ['for', 'aria-describedby', 'aria-errormessage', 'aria-labelledby', 'aria-controls'];

describe('references', () => {
  it('no lab Field reference dangles', async () => {
    // The DS Field `Inputs` story with the lab parts, plus an invalid Field and a late description.
    const { container, rerender } = render(
      <LabField.FieldSet>
        <LabField.FieldGroup>
          <Field>
            <FieldLabel>Username</FieldLabel>
            <Input type='text' placeholder='Max Leiter' />
            <FieldDescription>Choose a unique username for your account.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Password</FieldLabel>
            <FieldDescription>Must be at least 8 characters long.</FieldDescription>
            <Input type='password' placeholder='********' />
          </Field>
          <Field invalid>
            <FieldLabel>Email</FieldLabel>
            <Input />
            <FieldError>Required</FieldError>
          </Field>
        </LabField.FieldGroup>
      </LabField.FieldSet>,
    );
    const refs = () =>
      [...container.querySelectorAll('*')].flatMap(el =>
        IDREFS.flatMap(name => (el.getAttribute(name) ?? '').split(/\s+/).filter(Boolean)),
      );
    // Three label `for`s, two descriptions, one error message.
    await waitFor(() => expect(refs()).toHaveLength(6));
    for (const id of refs()) expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
    const ids = [...container.querySelectorAll('[id]')].map(el => el.id);
    expect(new Set(ids).size).toBe(ids.length);

    // Unmounting the description and the error removes the references to them.
    rerender(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
      </Field>,
    );
    const input = screen.getByRole('textbox');
    await waitFor(() => expect(input).not.toHaveAttribute('aria-errormessage'));
    expect(input).not.toHaveAttribute('aria-describedby');
    for (const id of refs()) expect(document.getElementById(id)).not.toBeNull();
  });
});

describe('look parity with DS Input', () => {
  const states: [string, Record<string, unknown>][] = [
    ['Basic', {}],
    ['Size medium', { size: 'medium' }],
    ['Size small', { size: 'small' }],
    ['Disabled', { disabled: true }],
    ['WithValue', { value: 'Some value...', readOnly: true }],
    ['WithError', { invalid: true }],
  ];
  for (const [name, props] of states) {
    it(`matches in ${name}`, async () => {
      const { invalid, ...rest } = props;
      const lab = <Input placeholder='Placeholder' {...props} />;
      const ark = (
        <DsInput
          placeholder='Placeholder'
          {...rest}
          error={typeof invalid === 'boolean' ? invalid : undefined}
        />
      );
      // The input primitive marks a disabled field with `data-disabled`, which no DS class reads.
      const labOnlyAttrs: Record<string, string[]> = props.disabled
        ? { input: ['data-disabled'] }
        : {};
      expect(await lookParity(lab, ark, { labOnlyAttrs })).toBe('');
    });
  }

  const inField = (
    K: typeof LabField | typeof DsField,
    Control: typeof Input,
    props: { invalid?: boolean; disabled?: boolean },
  ): ReactElement => (
    <K.Field id='p' {...props}>
      <K.FieldLabel>Name</K.FieldLabel>
      <Control />
      <K.FieldDescription>Hint</K.FieldDescription>
      <K.FieldError>Required</K.FieldError>
    </K.Field>
  );
  for (const props of [{}, { invalid: true }, { disabled: true }]) {
    it(`matches in a Field ${JSON.stringify(props)}`, async () => {
      expect(
        await lookParity(inField(LabField, Input, props), inField(DsField, DsInput, props), {
          labOnlyAttrs: props.disabled ? { input: ['data-disabled'] } : {},
        }),
      ).toBe('');
    });
  }
});

describe('Props', () => {
  it('takes invalid, not error (input-api #1)', () => {
    type Pins = [
      Equals<Extract<keyof InputProps, 'error'>, never>,
      Equals<InputProps['invalid'], boolean | undefined>,
      Equals<InputSize, 'default' | 'medium' | 'small' | 'inline-edit'>,
    ];
    const pins: Pins = [true, true, true];
    expect(pins).toHaveLength(3);
    // `error` is gone; it is `invalid`.
    const errorGone: HasKey<InputProps, 'error'> = false;
    expect(errorGone).toBe(false);
  });
});

// The markup before the lab Input joined the native field (Task 9): joining adds no attribute.
const BEFORE_JOIN =
  '<input data-testid="input" placeholder="Name" class="transition-[color,background-color,border-color,box-shadow,opacity] flex w-full rounded-8 border bg-component-input-bg px-12 font-sans text-sm text-text-primary placeholder:text-text-secondary placeholder:text-sm shadow-xs focus-visible:ring-3 focus-visible:outline-none disabled:aria-disabled:cursor-not-allowed disabled:aria-disabled:opacity-50 border-border-primary hover:not-disabled:border-component-border-input-hover focus-visible:not-disabled:border-border-strong-primary focus-visible:ring-focus-primary h-36 py-8" aria-invalid="false" aria-disabled="false" data-slot="input">';

// The attributes of an element, sorted, so markup compares whatever their order.
const attributes = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  const el = host.firstElementChild;
  return el ? [...el.attributes].map(({ name, value }) => `${name}=${value}`).sort() : [];
};

describe('agent bridge', () => {
  it('the input primitive joins without changing markup', () => {
    const { add, restore } = watchAdd();
    try {
      const { container } = render(<Input data-testid='input' placeholder='Name' />);
      expect(attributes(container.innerHTML)).toEqual(attributes(BEFORE_JOIN));
      expect(add).toHaveBeenCalledTimes(1);
      const [instance] = add.mock.calls[0] ?? [];
      expect(instance?.name).toBe('input');
      expect(instance?.parts.get('root:')?.el).toBe(screen.getByTestId('input'));
    } finally {
      restore();
    }
  });
});
