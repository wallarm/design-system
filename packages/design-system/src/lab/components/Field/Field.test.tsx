// The lab Field family against DS Field on Ark: Ark's DOM (Task 1 rows F1-F8), the DS test-id
// slots, fieldset mode (components/Field/Field.test.tsx lines 30 and 41), the R58 inheritance, the
// R61 fixes and look parity. The DS description and error scenarios (lines 90, 104, 119) run with
// the lab Input; line 150 (outside a Field) is 'FieldDescription and FieldError outside a Field'.

import type { ComponentProps, FC, ReactElement, ReactNode } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as Lab from '.';
import * as Ds from '../../../components/Field';
import { ofType } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { Checkbox, CheckboxGroup, type CheckboxGroupProps, CheckboxLabel } from '../Checkbox';
import { Input } from '../Input';
import { RadioGroup, RadioGroupItem } from '../Radio';
import { FieldControlScope } from './FieldContext';

const {
  Field,
  FieldAction,
  FieldDescription,
  FieldError,
  FieldIndicator,
  FieldLabel,
  FieldLegend,
  useFieldControl,
} = Lab;

// Stands in for CheckboxGroup loaded from another bundle: same tag, different function identity.
const ForeignCheckboxGroup: FC<CheckboxGroupProps> = props => <CheckboxGroup {...props} />;
Object.assign(ForeignCheckboxGroup, { fieldSlot: 'checkbox-group' as const });

const options = ['us1', 'eu1'].map(value => (
  <Checkbox key={value} value={value}>
    <CheckboxLabel>{value}</CheckboxLabel>
  </Checkbox>
));
const Wrapper: FC<{ children: ReactNode }> = ({ children }) => <div>{children}</div>;

// An element's attributes, `class` left out (F1 rows drop it too).
const attrsOf = (el: Element) =>
  Object.fromEntries(
    [...el.attributes].filter(a => a.name !== 'class').map(a => [a.name, a.value] as const),
  );

describe('lab Field', () => {
  it("Field root renders Ark's attributes", () => {
    const plain = {
      id: 'field::plain',
      role: 'group',
      'data-testid': 'plain',
      'data-slot': 'field',
      'data-orientation': 'vertical',
    };
    const { rerender } = render(<Field id='plain' data-testid='plain' />);
    expect(attrsOf(screen.getByTestId('plain'))).toEqual(plain);
    for (const [prop, attr] of [
      ['invalid', 'data-invalid'],
      ['disabled', 'data-disabled'],
      ['readOnly', 'data-readonly'],
    ] as const) {
      rerender(<Field id='plain' data-testid='plain' {...{ [prop]: true }} />);
      expect(attrsOf(screen.getByTestId('plain'))).toEqual({ ...plain, [attr]: '' });
    }
    // F1: required puts no data-required on the root.
    rerender(<Field id='plain' data-testid='plain' required />);
    expect(attrsOf(screen.getByTestId('plain'))).toEqual(plain);
  });

  it("parts take Ark's ids and wire a found control (F2-F4)", async () => {
    render(
      <Field id='inv' data-testid='inv' invalid required>
        <FieldLabel>Name</FieldLabel>
        <input />
        <FieldDescription>Hint</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>,
    );
    expect(attrsOf(screen.getByTestId('inv--label'))).toEqual({
      id: 'field::inv::label',
      for: 'inv',
      'data-testid': 'inv--label',
      'data-slot': 'field-label',
      'data-invalid': '',
      'data-required': '',
    });
    expect(screen.getByTestId('inv--description')).toHaveAttribute('id', 'field::inv::helper-text');
    expect(attrsOf(screen.getByTestId('inv--error'))).toEqual({
      id: 'field::inv::error-text',
      'data-testid': 'inv--error',
      role: 'alert',
      'data-slot': 'field-error',
    });
    // Found-control mode writes in a microtask.
    const input = await screen.findByRole('textbox', { name: 'Name' });
    expect(input).toHaveAttribute('aria-errormessage', 'field::inv::error-text');
    expect(input).toHaveAttribute('id', 'inv');
    expect(input).toHaveAttribute('aria-describedby', 'field::inv::helper-text');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
  });

  it('parts take the DS test-id slots', () => {
    render(
      <Field data-testid='x'>
        <FieldLabel data-testid='own'>Name</FieldLabel>
        <input />
        <FieldAction>Edit</FieldAction>
        <FieldIndicator />
        <FieldDescription>Hint</FieldDescription>
        <FieldError>Oops</FieldError>
        <Lab.FieldContent>
          <Lab.FieldTitle>Title</Lab.FieldTitle>
        </Lab.FieldContent>
        <Lab.FieldGroup />
        <Lab.FieldSeparator />
        <Lab.FieldSet />
        <FieldLegend>Legend</FieldLegend>
      </Field>,
    );
    for (const slot of [
      'label',
      'action',
      'indicator',
      'description',
      'error',
      'content',
      'title',
      'group',
      'separator',
      'set',
      'legend',
    ]) {
      expect(screen.getByTestId(`x--${slot}`)).toBeInTheDocument();
    }
    // R61: a consumer test id on a sub-part is dropped, the slot id wins.
    expect(screen.queryByTestId('own')).toBeNull();
  });

  it('a direct CheckboxGroup child makes it a fieldset; a foreign one is found by its slot tag', () => {
    for (const Group of [CheckboxGroup, ForeignCheckboxGroup]) {
      const { unmount } = render(
        <Field id='fs' data-testid='fs' invalid required readOnly>
          <FieldLegend>Regions</FieldLegend>
          <Group />
          <FieldDescription>Pick one</FieldDescription>
          <FieldError>Required</FieldError>
        </Field>,
      );
      const root = screen.getByTestId('fs');
      expect(root.tagName).toBe('FIELDSET');
      // F6 without its leaks (R59): no id, no required/readonly, a legend id that resolves.
      expect(attrsOf(root)).toEqual({
        role: 'group',
        'data-testid': 'fs',
        'data-slot': 'field',
        'data-orientation': 'vertical',
        'data-invalid': '',
        'aria-labelledby': 'fieldset::fs::legend',
        'aria-describedby': 'fieldset::fs::error-text fieldset::fs::helper-text',
      });
      expect(screen.getByTestId('fs--legend')).toHaveAttribute('id', 'fieldset::fs::legend');
      expect(screen.getByRole('group', { name: 'Regions' })).toBe(root);
      unmount();
    }
  });

  it('a fieldset-mode Field without a legend names nothing (R59)', () => {
    render(
      <Field data-testid='fs'>
        <CheckboxGroup />
      </Field>,
    );
    expect(screen.getByTestId('fs')).not.toHaveAttribute('aria-labelledby');
  });

  it('FieldIndicator outside a Field renders (Optional)', () => {
    render(<FieldIndicator />);
    expect(screen.getByText('(Optional)')).toBeInTheDocument();
  });

  it('FieldIndicator shows * in a required Field', () => {
    render(
      <Field required>
        <FieldIndicator />
      </Field>,
    );
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('FieldAction color gives the classes the DS type gives (field-api #1)', () => {
    const colors: Lab.FieldActionColor[] = ['default', 'alt', 'muted', 'table'];
    const exact: Equals<Lab.FieldActionColor, Ds.FieldActionType> = true;
    expect(exact).toBe(true);
    for (const color of colors) {
      const { unmount } = render(
        <>
          <Ds.FieldAction type={color} data-testid='ds'>
            DS
          </Ds.FieldAction>
          <Field data-testid='lab'>
            <FieldAction color={color}>Lab</FieldAction>
          </Field>
        </>,
      );
      expect(screen.getByTestId('lab--action').className).toBe(screen.getByText('DS').className);
      unmount();
    }
  });

  it('FieldAction type is gone and Field internals are not exported (field-api #1)', () => {
    // FieldAction type → color (the native type stays omitted).
    const typeGone: HasKey<Lab.FieldActionProps, 'type'> = false;
    // FieldActionType → FieldActionColor.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(/\bFieldActionType\b/);
    // definedProps and FieldControlScope are internal (import them from ./FieldContext).
    const definedGone: HasKey<typeof Lab, 'definedProps'> = false;
    const scopeGone: HasKey<typeof Lab, 'FieldControlScope'> = false;
    expect([typeGone, definedGone, scopeGone]).toEqual([false, false, false]);
    expect(Object.keys(Lab)).not.toContain('definedProps');
    expect(Object.keys(Lab)).not.toContain('FieldControlScope');
    const partProps: [
      Equals<Lab.FieldContentProps, ComponentProps<typeof Lab.FieldContent>>,
      Equals<Lab.FieldGroupProps, ComponentProps<typeof Lab.FieldGroup>>,
      Equals<Lab.FieldSeparatorProps, ComponentProps<typeof Lab.FieldSeparator>>,
      Equals<Lab.FieldSetProps, ComponentProps<typeof Lab.FieldSet>>,
      Equals<Lab.FieldTitleProps, ComponentProps<typeof Lab.FieldTitle>>,
      Equals<Lab.FieldIndicatorProps, ComponentProps<typeof Lab.FieldIndicator>>,
    ] = [true, true, true, true, true, true];
    expect(partProps).toEqual([true, true, true, true, true, true]);
  });

  it('FieldAction does not submit a form', async () => {
    const onSubmit = rs.fn((event: Event) => event.preventDefault());
    render(
      <form onSubmit={e => onSubmit(e.nativeEvent)}>
        <Field>
          <FieldAction>Reset</FieldAction>
        </Field>
      </form>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('a Field inherits disabled from a fieldset-mode Field', () => {
    render(
      <Field data-testid='outer' disabled>
        <CheckboxGroup />
        <Field data-testid='inner'>
          <input />
        </Field>
        <Field data-testid='own' disabled={false} />
      </Field>,
    );
    expect(screen.getByTestId('outer').tagName).toBe('FIELDSET');
    expect(screen.getByTestId('inner')).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('own')).not.toHaveAttribute('data-disabled');
  });

  it("a consumer id on a part becomes the Field's id for it, so no reference dangles", async () => {
    const { rerender } = render(
      <Field id='own' invalid>
        <FieldLabel id='my-label'>Name</FieldLabel>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the Field names this found control through aria-labelledby, which is what the test pins */}
        <div role='textbox' tabIndex={0} />
        <FieldDescription id='my-hint'>Hint</FieldDescription>
        <FieldError id='my-error'>Oops</FieldError>
      </Field>,
    );
    // A non-labelable found control is named through aria-labelledby.
    const control = await screen.findByRole('textbox', { name: 'Name' });
    expect(screen.getByText('Name')).toHaveAttribute('id', 'my-label');
    expect(control).toHaveAttribute('aria-labelledby', 'my-label');
    expect(control).toHaveAttribute('aria-describedby', 'my-hint');
    expect(control).toHaveAttribute('aria-errormessage', 'my-error');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'my-error');
    // Dropping the consumer id restores the generated one.
    rerender(
      <Field id='own' invalid>
        <FieldLabel>Name</FieldLabel>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the Field names this found control through aria-labelledby, which is what the test pins */}
        <div role='textbox' tabIndex={0} />
      </Field>,
    );
    expect(screen.getByText('Name')).toHaveAttribute('id', 'field::own::label');
    await waitFor(() =>
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'field::own::label'),
    );

    rerender(
      <Field data-testid='fs'>
        <FieldLegend id='my-legend'>Regions</FieldLegend>
        <CheckboxGroup />
        <FieldDescription id='my-pick'>Pick one</FieldDescription>
      </Field>,
    );
    const root = screen.getByTestId('fs');
    expect(root).toHaveAttribute('aria-labelledby', 'my-legend');
    expect(root).toHaveAttribute('aria-describedby', 'my-pick');
    expect(screen.getByRole('group', { name: 'Regions' })).toBe(root);
  });

  it('a consumer part id reaches the control part references too (no dangling ref)', async () => {
    render(
      <Field id='x' invalid>
        <FieldLabel>Name</FieldLabel>
        <Input data-testid='in' />
        <FieldDescription id='hint'>Hint</FieldDescription>
        <FieldError id='err'>Oops</FieldError>
      </Field>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('in')).toHaveAttribute('aria-describedby', 'hint'),
    );
    expect(screen.getByTestId('in')).toHaveAttribute('aria-errormessage', 'err');
    render(
      <Field id='r'>
        <FieldLabel id='lbl'>Plan</FieldLabel>
        <RadioGroup>
          <RadioGroupItem value='a'>A</RadioGroupItem>
        </RadioGroup>
      </Field>,
    );
    await waitFor(() =>
      expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-labelledby', 'lbl'),
    );
    expect(screen.getByRole('radiogroup', { name: 'Plan' })).toBeInTheDocument();
  });

  it('a Field id change moves the control, its label and its references', async () => {
    const view = (id: string, found: boolean) => (
      <Field id={id}>
        <FieldLabel>Name</FieldLabel>
        {found ? <input /> : <Input />}
        <FieldDescription>Hint</FieldDescription>
      </Field>
    );
    for (const found of [false, true]) {
      const { rerender, unmount } = render(view('x', found));
      await waitFor(() => expect(screen.getByRole('textbox').id).toBe('x'));
      rerender(view('y', found));
      await waitFor(() => expect(screen.getByText('Name')).toHaveAttribute('for', 'y'));
      const box = screen.getByRole('textbox', { name: 'Name' });
      expect(box.id).toBe('y');
      expect(box).toHaveAttribute('aria-describedby', 'field::y::helper-text');
      expect(screen.getByText('Hint').id).toBe('field::y::helper-text');
      unmount();
    }
  });

  it('a consumer htmlFor on FieldLabel wins, as DS (Ark mergeProps)', () => {
    for (const K of [Lab, Ds] as const) {
      const { unmount } = render(
        <K.Field id='a'>
          <K.FieldLabel htmlFor='other'>L</K.FieldLabel>
          <input />
        </K.Field>,
      );
      expect(screen.getByText('L')).toHaveAttribute('for', 'other');
      unmount();
    }
  });

  it('FieldLabel asChild renders the child outside a Field and in fieldset mode, as DS', () => {
    for (const K of [Lab, Ds] as const) {
      const { unmount } = render(
        <>
          <K.FieldLabel asChild>
            <span data-testid='outside'>x</span>
          </K.FieldLabel>
          <K.Field>
            <CheckboxGroup />
            <K.FieldLabel asChild>
              <span data-testid='fieldset'>y</span>
            </K.FieldLabel>
          </K.Field>
        </>,
      );
      for (const testId of ['outside', 'fieldset']) {
        const el = screen.getByTestId(testId);
        expect(el.tagName).toBe('SPAN');
        expect(el).toHaveAttribute('data-slot', 'field-label');
        expect(el.parentElement?.tagName).not.toBe('LABEL');
      }
      unmount();
    }
  });

  it('FieldDescription and FieldError outside a Field have no id', () => {
    render(
      <>
        <FieldDescription>Help</FieldDescription>
        <FieldError>Oops</FieldError>
        <FieldLabel>Plain</FieldLabel>
      </>,
    );
    expect(screen.getByText('Help')).not.toHaveAttribute('id');
    expect(screen.getByRole('alert')).not.toHaveAttribute('id');
    expect(screen.getByRole('alert')).not.toHaveAttribute('aria-live');
    expect(screen.getByText('Plain')).not.toHaveAttribute('for');
  });

  it('useFieldControl gives a control part the attrs; FieldControlScope null fences it', async () => {
    function Control({ name }: { name: string }) {
      const control = useFieldControl();
      return <input {...control?.attrs} ref={control?.ref} name={name} />;
    }
    render(
      <Field id='c' invalid>
        <FieldLabel>Name</FieldLabel>
        <Control name='part' />
        <FieldControlScope value={null}>
          <Control name='fenced' />
        </FieldControlScope>
        <FieldDescription>Hint</FieldDescription>
      </Field>,
    );
    const part = await screen.findByRole('textbox', { name: 'Name' });
    expect(part).toHaveAttribute('name', 'part');
    expect(part).toHaveAttribute('aria-describedby', 'field::c::helper-text');
    expect(part).toHaveAttribute('aria-invalid', 'true');
    // With a part adopted, found-control mode writes nothing to the fenced input.
    const fenced = screen.getAllByRole('textbox')[1];
    expect(fenced && attrsOf(fenced)).toEqual({ name: 'fenced' });
  });

  // components/Field/Field.test.tsx lines 52-75, with the lab Checkbox.
  it.each([
    ['a direct group', (children: ReactNode) => <CheckboxGroup>{children}</CheckboxGroup>],
    [
      'a wrapped group',
      (children: ReactNode) => (
        <Wrapper>
          <CheckboxGroup>{children}</CheckboxGroup>
        </Wrapper>
      ),
    ],
  ])('gives each checkbox its own hidden input in %s', async (_, group) => {
    const user = userEvent.setup();
    render(<Field required>{group(options)}</Field>);
    await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(2));
    const inputs = screen.getAllByRole('checkbox').map(el => ofType(el, HTMLInputElement));
    // DS asserts unique ids (Ark gives each input its own). The kernel input has none, so no id is
    // shared. R66: a checkbox in a group takes nothing from the Field, found-control mode included.
    for (const input of inputs) {
      expect(input).not.toHaveAttribute('id');
      expect(input).not.toBeRequired();
    }
    await user.click(screen.getByText('eu1'));
    const [us1, eu1] = inputs;
    expect(us1?.checked).toBe(false);
    expect(eu1?.checked).toBe(true);
  });

  it('still wires a single Checkbox to the Field label', async () => {
    render(
      <Field>
        <FieldLabel>Accept terms</FieldLabel>
        <Checkbox value='accept' />
      </Field>,
    );
    expect(await screen.findByLabelText('Accept terms')).toBe(screen.getByRole('checkbox'));
  });

  // components/Field/Field.test.tsx line 131: the error first, then the description (Ark's order).
  it('describes a checkbox-group Field (fieldset) by its FieldError and FieldDescription', () => {
    render(
      <Field data-testid='regions' invalid>
        <FieldLegend>Regions</FieldLegend>
        <CheckboxGroup>{options}</CheckboxGroup>
        <FieldDescription>Pick at least one</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>,
    );
    expect(screen.getByTestId('regions').getAttribute('aria-describedby')?.split(' ')).toEqual([
      screen.getByTestId('regions--error').id,
      screen.getByTestId('regions--description').id,
    ]);
    // R58: the fieldset's invalid reaches every checkbox through the group.
    for (const input of screen.getAllByRole('checkbox')) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });

  describe('description and error wiring, with the lab Input', () => {
    it('points the control aria-describedby at FieldDescription', async () => {
      render(
        <Field data-testid='name'>
          <FieldLabel>Name</FieldLabel>
          <Input />
          <FieldDescription>Shown on your profile</FieldDescription>
        </Field>,
      );

      const description = screen.getByTestId('name--description');
      expect(description.id).not.toBe('');
      await waitFor(() =>
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', description.id),
      );
    });

    it('points the control aria-errormessage at FieldError when the Field is invalid', async () => {
      render(
        <Field data-testid='name' invalid>
          <FieldLabel>Name</FieldLabel>
          <Input />
          <FieldError>Required</FieldError>
        </Field>,
      );

      const error = screen.getByRole('alert');
      expect(error).toBe(screen.getByTestId('name--error'));
      expect(error.id).not.toBe('');
      await waitFor(() =>
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-errormessage', error.id),
      );
    });

    it('still renders FieldError in a valid Field, without wiring it', () => {
      render(
        <Field>
          <Input />
          <FieldError>Required</FieldError>
        </Field>,
      );

      expect(screen.getByRole('alert')).toHaveTextContent('Required');
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-errormessage');
    });

    it('follows a FieldDescription that mounts and unmounts after the Input', async () => {
      const tree = (described: boolean) => (
        <Field id='late'>
          <Input />
          {described && <FieldDescription>Hint</FieldDescription>}
        </Field>
      );
      const { rerender } = render(tree(false));
      const input = screen.getByRole('textbox');
      expect(input).not.toHaveAttribute('aria-describedby');
      rerender(tree(true));
      await waitFor(() =>
        expect(input).toHaveAttribute('aria-describedby', 'field::late::helper-text'),
      );
      rerender(tree(false));
      await waitFor(() => expect(input).not.toHaveAttribute('aria-describedby'));
    });
  });

  describe('look parity with DS Field', () => {
    const tree = (
      K: typeof Lab | typeof Ds,
      props: Partial<Record<'invalid' | 'disabled' | 'required', boolean>>,
    ): ReactElement => (
      <K.Field id='p' data-testid='p' {...props}>
        <K.FieldLabel>
          Name <K.FieldIndicator />
        </K.FieldLabel>
        <input />
        <K.FieldDescription>Hint</K.FieldDescription>
        <K.FieldError>Required</K.FieldError>
      </K.Field>
    );
    for (const state of [{}, { invalid: true }, { disabled: true }, { required: true }]) {
      it(`matches in ${JSON.stringify(state)}`, async () => {
        expect(await lookParity(tree(Lab, state), tree(Ds, state))).toBe('');
      });
    }

    it('matches in fieldset mode', async () => {
      const set = (K: typeof Lab | typeof Ds) => (
        <K.Field data-testid='fs' invalid>
          <K.FieldLegend>Regions</K.FieldLegend>
          <CheckboxGroup />
          <K.FieldDescription>Pick one</K.FieldDescription>
          <K.FieldError>Required</K.FieldError>
        </K.Field>
      );
      expect(await lookParity(set(Lab), set(Ds), { ignoreSlots: ['checkbox-group'] })).toBe('');
    });
  });
});
