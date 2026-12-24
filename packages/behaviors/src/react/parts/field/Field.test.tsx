import { type ComponentProps, useState } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { setComponentValidity } from '../../../behaviors/fields-and-forms/form';
import { field } from '../../../primitives/field/fieldPrimitive';
import { mount } from '../../../testing/mount';
import { byTestId, ofType, query } from '../../../tests/dom';
import { captureNameWarnings } from '../../../tests/nameWarnings';
import * as FileParts from '../fileInput/FileInput';
import {
  Item as RadioItem,
  ItemInput as RadioItemInput,
  Root as RadioRoot,
} from '../radioGroup/RadioGroup';
import * as SelectParts from '../select/Select';
import {
  Control,
  Description,
  ErrorText,
  Label,
  Root,
  SetDescription,
  SetError,
  SetLegend,
  SetRoot,
  useFieldState,
} from './Field';

const ARK = {
  root: () => 'field::x',
  label: () => 'field::x::label',
  description: () => 'field::x::helper-text',
  error: () => 'field::x::error-text',
  control: () => 'x',
};

// What the field read from the browser's own validation.
function NativeMessage() {
  const validity = useFieldState(state => state.validity);
  return (
    <output data-testid='message'>
      {validity ? `${validity.valid} ${validity.message}` : 'null'}
    </output>
  );
}

const input = () => ofType(screen.getByRole('textbox'), HTMLInputElement);
// Every idref on the page names an element.
function danglingRefs() {
  const refs = ['aria-describedby', 'aria-errormessage', 'aria-labelledby', 'for'];
  return [...document.querySelectorAll('*')].flatMap(el =>
    refs.flatMap(name =>
      (el.getAttribute(name) ?? '')
        .split(/\s+/)
        .filter(id => id && !document.getElementById(id))
        .map(id => `${name}=${id}`),
    ),
  );
}

describe('field primitive', () => {
  it("a field shows the browser's message when its control is invalid", async () => {
    render(
      <form data-testid='form'>
        <Root>
          <input required data-testid='control' />
          <NativeMessage />
        </Root>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    const control = byTestId('control', HTMLInputElement);
    const message = () => screen.getByTestId('message').textContent;
    // Not before a submit finds it invalid.
    expect(message()).toBe('null');
    act(() => {
      form.checkValidity();
    });
    expect(control.validationMessage).not.toBe('');
    expect(message()).toBe(`false ${control.validationMessage}`);
    // It follows the control from then on; the field's own `invalid` stays the app's.
    expect(control).not.toHaveAttribute('aria-invalid');
    await act(async () => {
      fireEvent.input(control, { target: { value: 'x' } });
    });
    expect(message()).toBe('true ');
    await act(async () => setComponentValidity(control, 'Taken.'));
    expect(message()).toBe('false Taken.');
    await act(async () => {
      control.disabled = true;
    });
    expect(message()).toBe('true ');
    await act(async () => {
      form.reset();
      await new Promise(resolve => setTimeout(resolve));
    });
    expect(message()).toBe('null');
  });

  it("a field leaves a nested field's control to that field", () => {
    render(
      <Root>
        <Root>
          <input required data-testid='control' />
        </Root>
        <NativeMessage />
      </Root>,
    );
    act(() => {
      byTestId('control', HTMLInputElement).checkValidity();
    });
    expect(screen.getByTestId('message')).toHaveTextContent('null');
  });

  // UI SDK e84e44f9 (packages/vue/test/radio-group-nested-field-error.test.ts), as React.
  it.each([false, true])(
    "a required radio group shows its field's error when nothing is chosen (each radio in a field of its own: %s)",
    nested => {
      render(
        <form data-testid='form'>
          <Root>
            <Label>Plan</Label>
            <RadioRoot name='plan' required>
              {['hobby', 'pro'].map(value =>
                nested ? (
                  <Root key={value}>
                    <RadioItem value={value}>
                      <RadioItemInput value={value} />
                    </RadioItem>
                    <Label>{value}</Label>
                  </Root>
                ) : (
                  <RadioItem key={value} value={value}>
                    <RadioItemInput value={value} aria-label={value} />
                  </RadioItem>
                ),
              )}
            </RadioRoot>
            <ErrorText match='valueMissing'>Choose a plan.</ErrorText>
          </Root>
        </form>,
      );
      act(() => {
        byTestId('form', HTMLFormElement).checkValidity();
      });
      expect(screen.queryByText('Choose a plan.')).not.toBe(null);
    },
  );

  it('a label names the control part and a description describes it', () => {
    render(
      <Root ids={ARK}>
        <Label>Email</Label>
        <Control />
        <Description>We never share it</Description>
      </Root>,
    );
    const control = screen.getByRole('textbox', { name: 'Email' });
    expect(control).toHaveAccessibleDescription('We never share it');
    expect(control.id).toBe('x');
  });

  it('references only mounted parts, and follows mount and unmount', () => {
    function Fixture() {
      const [hint, setHint] = useState(false);
      return (
        <Root ids={ARK}>
          <Control />
          {hint && <Description>Hint</Description>}
          <button type='button' onClick={() => setHint(!hint)}>
            toggle
          </button>
        </Root>
      );
    }
    render(<Fixture />);
    expect(input()).not.toHaveAttribute('aria-describedby');
    expect(danglingRefs()).toEqual([]);
    act(() => screen.getByRole('button').click());
    expect(input()).toHaveAttribute('aria-describedby', 'field::x::helper-text');
    act(() => screen.getByRole('button').click());
    expect(input()).not.toHaveAttribute('aria-describedby');
    expect(danglingRefs()).toEqual([]);
  });

  it('aria-errormessage only while invalid and an error is mounted', () => {
    const { rerender } = render(
      <Root ids={ARK}>
        <Control />
        <ErrorText>Required</ErrorText>
      </Root>,
    );
    expect(input()).not.toHaveAttribute('aria-errormessage');
    expect(input()).not.toHaveAttribute('aria-invalid');
    rerender(
      <Root ids={ARK} invalid>
        <Control />
        <ErrorText>Required</ErrorText>
      </Root>,
    );
    expect(input()).toHaveAttribute('aria-errormessage', 'field::x::error-text');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveAttribute('data-invalid', '');
    // The error is not a description (Ark: helper text only).
    expect(input()).not.toHaveAttribute('aria-describedby');
    rerender(
      <Root ids={ARK} invalid>
        <Control />
      </Root>,
    );
    expect(input()).not.toHaveAttribute('aria-errormessage');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
  });

  it('pushes disabled, required and readOnly to the control and marks the parts', () => {
    render(
      <Root ids={ARK} disabled required readOnly data-testid='root'>
        <Label>Name</Label>
        <Control />
        <Description>Hint</Description>
      </Root>,
    );
    expect(input()).toBeDisabled();
    expect(input()).toBeRequired();
    expect(input()).toHaveAttribute('readonly');
    expect(input()).toHaveAttribute('data-required', '');
    expect(input()).toHaveAttribute('data-readonly', '');
    const root = screen.getByTestId('root');
    expect(root).toHaveAttribute('role', 'group');
    expect(root).toHaveAttribute('data-disabled', '');
    expect(root).toHaveAttribute('data-readonly', '');
    // Ark: no data-required on the root (F1), only on the label and control.
    expect(root).not.toHaveAttribute('data-required');
    expect(screen.getByText('Name')).toHaveAttribute('data-required', '');
    expect(screen.getByText('Hint')).toHaveAttribute('data-disabled', '');
  });

  it('a control part with its own id keeps it, and the label htmlFor follows it', () => {
    render(
      <Root ids={ARK}>
        <Label>Email</Label>
        <Control id='mine' />
      </Root>,
    );
    expect(input().id).toBe('mine');
    expect(screen.getByText('Email')).toHaveAttribute('for', 'mine');
    expect(screen.getByRole('textbox', { name: 'Email' })).toBe(input());
  });

  it("a label's own htmlFor wins over the control id (Ark mergeProps)", async () => {
    const warnings = captureNameWarnings();
    render(
      <Root ids={ARK}>
        <Label htmlFor='other'>Email</Label>
        <Control />
      </Root>,
    );
    expect(screen.getByText('Email')).toHaveAttribute('for', 'other');
    expect(await warnings()).toEqual([
      '[behaviors] field.label labels nothing: no element has id "other". (WDS-B011)',
    ]);
  });

  it('with a control part, the root writes nothing to the DOM', async () => {
    render(
      <Root ids={ARK}>
        <Control aria-describedby='mine' />
        <Description>Hint</Description>
      </Root>,
    );
    await act(async () => undefined);
    // Only React's render, where the part's own prop wins: no found-control write appends to it.
    expect(input()).toHaveAttribute('aria-describedby', 'mine');
  });

  it('a found native input gets the control attrs', async () => {
    render(
      <Root ids={ARK} invalid required>
        <Label>Email</Label>
        <input />
        <Description>Hint</Description>
        <ErrorText>Bad</ErrorText>
      </Root>,
    );
    await waitFor(() =>
      expect(input()).toHaveAttribute('aria-describedby', 'field::x::helper-text'),
    );
    expect(input().id).toBe('x');
    expect(input()).toHaveAttribute('aria-errormessage', 'field::x::error-text');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toBeRequired();
    expect(input()).toHaveAttribute('data-invalid', '');
    expect(screen.getByRole('textbox', { name: 'Email' })).toBe(input());
  });

  it('a found control keeps its own attributes and loses only the field ones', async () => {
    function Fixture() {
      const [hint, setHint] = useState(true);
      return (
        <Root ids={ARK} invalid>
          <Label>Email</Label>
          <input id='own' aria-describedby='hint' aria-invalid='false' data-own='yes' />
          <span id='hint'>own hint</span>
          {hint && <Description>Field hint</Description>}
          <button type='button' onClick={() => setHint(false)}>
            hide
          </button>
        </Root>
      );
    }
    render(<Fixture />);
    await waitFor(() =>
      expect(input()).toHaveAttribute('aria-describedby', 'hint field::x::helper-text'),
    );
    expect(input().id).toBe('own');
    expect(screen.getByText('Email')).toHaveAttribute('for', 'own');
    // The author's own value is never overwritten; what the control lacks is written.
    expect(input()).toHaveAttribute('aria-invalid', 'false');
    expect(input()).toHaveAttribute('data-invalid', '');
    act(() => screen.getByRole('button').click());
    await waitFor(() => expect(input()).toHaveAttribute('aria-describedby', 'hint'));
    expect(input()).toHaveAttribute('data-own', 'yes');
  });

  it('removing the field removes only what it wrote from a found control', async () => {
    const control = document.createElement('input');
    control.setAttribute('aria-describedby', 'hint');
    function Fixture({ wired }: { wired: boolean }) {
      const host = (el: HTMLElement | null) => {
        if (el && !el.contains(control)) el.append(control);
      };
      return wired ? (
        <Root ids={ARK} invalid>
          <div ref={host} />
          <Description>Hint</Description>
        </Root>
      ) : null;
    }
    const { rerender } = render(<Fixture wired />);
    await waitFor(() =>
      expect(control).toHaveAttribute('aria-describedby', 'hint field::x::helper-text'),
    );
    expect(control).toHaveAttribute('aria-invalid', 'true');
    // The author takes an attribute over: it is the control's own from now on.
    control.setAttribute('aria-invalid', 'false');
    rerender(<Fixture wired={false} />);
    expect(control).toHaveAttribute('aria-describedby', 'hint');
    expect(control).toHaveAttribute('aria-invalid', 'false');
    expect(control).not.toHaveAttribute('data-invalid');
    expect(control.id).toBe('');
  });

  it("a nested field's control is not the outer field's", async () => {
    const warnings = captureNameWarnings();
    render(
      <Root ids={ARK}>
        <Label>Outer</Label>
        <Root ids={{ control: () => 'inner', label: () => 'inner-label' }}>
          <Label>Inner</Label>
          <input />
        </Root>
      </Root>,
    );
    await waitFor(() => expect(input().id).toBe('inner'));
    expect(screen.getByRole('textbox', { name: 'Inner' })).toBe(input());
    expect(screen.getByText('Outer')).toHaveAttribute('for', 'x');
    expect(await warnings()).toEqual([
      '[behaviors] field.label labels nothing: no element has id "x". (WDS-B011)',
    ]);
  });

  it('an ids-only change re-syncs a control part and a found control, so nothing dangles', async () => {
    const ids = (key: string) => ({
      label: () => `${key}-label`,
      description: () => `${key}-hint`,
      control: () => key,
    });
    function Fixture({ found }: { found: boolean }) {
      const [key, setKey] = useState('x');
      return (
        <Root ids={ids(key)}>
          <Label>Email</Label>
          {found ? <input /> : <Control />}
          <Description>Hint</Description>
          <button type='button' onClick={() => setKey('y')}>
            rename
          </button>
        </Root>
      );
    }
    for (const found of [false, true]) {
      const { unmount } = render(<Fixture found={found} />);
      await waitFor(() => expect(input()).toHaveAttribute('aria-describedby', 'x-hint'));
      act(() => screen.getByRole('button').click());
      await act(async () => undefined);
      expect(screen.getByText('Hint').id).toBe('y-hint');
      expect(input().id).toBe('y');
      expect(input()).toHaveAttribute('aria-describedby', 'y-hint');
      expect(screen.getByText('Email')).toHaveAttribute('for', 'y');
      expect(danglingRefs()).toEqual([]);
      unmount();
    }
  });

  it('finds a control that mounts after the field, with no store change', async () => {
    function Fixture() {
      const [shown, setShown] = useState(false);
      return (
        <>
          <Root ids={ARK} required>
            <Label>Email</Label>
            {shown && <input />}
            <Description>Hint</Description>
          </Root>
          <button type='button' onClick={() => setShown(true)}>
            show
          </button>
        </>
      );
    }
    render(<Fixture />);
    await act(async () => undefined);
    act(() => screen.getByRole('button').click());
    await waitFor(() => expect(input().id).toBe('x'));
    expect(input()).toHaveAttribute('aria-describedby', 'field::x::helper-text');
    expect(input()).toBeRequired();
    expect(screen.getByRole('textbox', { name: 'Email' })).toBe(input());
  });

  it("the label follows a found control's id that changes after it is found", async () => {
    function Fixture() {
      const [own, setOwn] = useState('a');
      return (
        <>
          <Root ids={ARK}>
            <Label>Email</Label>
            <input id={own} />
          </Root>
          <button type='button' onClick={() => setOwn('b')}>
            rename
          </button>
        </>
      );
    }
    render(<Fixture />);
    await waitFor(() => expect(screen.getByText('Email')).toHaveAttribute('for', 'a'));
    act(() => screen.getByRole('button').click());
    await waitFor(() => expect(screen.getByText('Email')).toHaveAttribute('for', 'b'));
    expect(danglingRefs()).toEqual([]);
  });

  it('ids option gives Ark scheme', () => {
    render(
      <Root ids={ARK} data-testid='root'>
        <Label>Email</Label>
        <Control />
        <Description>Hint</Description>
        <ErrorText>Bad</ErrorText>
      </Root>,
    );
    expect(screen.getByTestId('root').id).toBe('field::x');
    expect(screen.getByText('Email').id).toBe('field::x::label');
    expect(screen.getByText('Email')).toHaveAttribute('for', 'x');
    expect(screen.getByText('Hint').id).toBe('field::x::helper-text');
    expect(screen.getByText('Bad').id).toBe('field::x::error-text');
    expect(input().id).toBe('x');
  });
});

describe('fieldSet primitive', () => {
  const IDS = {
    legend: () => 'fieldset::fs::legend',
    description: () => 'fieldset::fs::helper-text',
    error: () => 'fieldset::fs::error-text',
  };

  it('legend names it while mounted, describedby is error then helper, native disabled', () => {
    function Fixture({ parts = true, invalid }: { parts?: boolean; invalid?: boolean }) {
      return (
        <SetRoot ids={IDS} data-testid='fs' disabled invalid={invalid}>
          {parts && <SetLegend>Frameworks</SetLegend>}
          <input type='checkbox' aria-label='react' />
          {parts && <SetDescription>Pick some</SetDescription>}
          <SetError>Pick one</SetError>
        </SetRoot>
      );
    }
    const { rerender } = render(<Fixture invalid />);
    const set = screen.getByTestId('fs');
    expect(set.tagName).toBe('FIELDSET');
    expect(set).toBeDisabled();
    expect(set).toHaveAttribute('data-disabled', '');
    expect(set).toHaveAttribute('data-invalid', '');
    expect(screen.getByRole('checkbox')).toBeDisabled();
    expect(set).toHaveAttribute('aria-labelledby', 'fieldset::fs::legend');
    expect(set).toHaveAttribute(
      'aria-describedby',
      'fieldset::fs::error-text fieldset::fs::helper-text',
    );
    expect(set).not.toHaveAttribute('required');
    expect(set).not.toHaveAttribute('readonly');
    rerender(<Fixture parts={false} invalid />);
    expect(set).not.toHaveAttribute('aria-labelledby');
    expect(set).toHaveAttribute('aria-describedby', 'fieldset::fs::error-text');
    rerender(<Fixture parts={false} />);
    expect(set).not.toHaveAttribute('aria-describedby');
    expect(danglingRefs()).toEqual([]);
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 field fix, titled by its commit subject. Ours
// keeps Ark's DOM: one description id and one error id per field, and no focus state (Ark's field
// tracks none), so f57c90a8 (`data-focused` at bind) has nothing to probe.
describe('UI SDK 64223f12 field fixes', () => {
  // The idrefs of `attr` on `el`, as the texts they name.
  const named = (el: Element, attr: string) =>
    (el.getAttribute(attr) ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map(id => document.getElementById(id)?.textContent);

  // 79d05d19, from tests/specs/web-lifecycle.spec.ts: a button that takes its control role after
  // it arrives (a select trigger a custom element binds a moment later) is found and labelled.
  it("find a field's control when it takes its role after it arrives", async () => {
    render(
      <Root>
        <Label>Office</Label>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- labelled by the Field's Label, which the case checks */}
        <button type='button' data-testid='trigger' />
      </Root>,
    );
    await act(async () => undefined);
    const trigger = screen.getByTestId('trigger');
    act(() => trigger.setAttribute('role', 'combobox'));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Office' })).toBe(trigger));
    // jsdom moves no focus on a label click; the label's `for` is what moves it in a browser.
    expect(screen.getByText('Office')).toHaveAttribute('for', trigger.id);
  });

  // 81943edd, from packages/react/test/field-description-ids.test.tsx. Skipped (R288): Ark's
  // `getHelperTextProps` gives every description the one `helperTextId`, and the control's
  // `aria-describedby` names only it, so DS fields and field sets share the id too.
  it.skip('give each description an id of its own', async () => {
    render(
      <>
        <Root>
          <Description>First</Description>
          <input />
          <Description>Second</Description>
        </Root>
        <SetRoot data-testid='set'>
          <SetLegend>Address</SetLegend>
          <SetDescription>Third</SetDescription>
          <SetDescription>Fourth</SetDescription>
        </SetRoot>
      </>,
    );
    await act(async () => undefined);
    const ids = [...document.querySelectorAll('p')].map(el => el.id);
    expect(new Set(ids).size).toBe(4);
    expect(named(input(), 'aria-describedby')).toEqual(['First', 'Second']);
    expect(named(screen.getByTestId('set'), 'aria-describedby')).toEqual(['Third', 'Fourth']);
  });

  // e154eadf, from packages/react/test/field-error-ids.test.tsx and form-ssr.test.tsx: the first
  // error shown has the id the control names (ours names errors by `aria-errormessage`, Ark's).
  it('give the first shown field error the id its control names', async () => {
    const { rerender } = render(
      <Root invalid>
        <input />
        <ErrorText>A</ErrorText>
        <ErrorText>B</ErrorText>
      </Root>,
    );
    await act(async () => undefined);
    expect(named(input(), 'aria-errormessage')).toEqual(['A']);
    rerender(
      <Root invalid>
        <input />
        <ErrorText>B</ErrorText>
      </Root>,
    );
    await act(async () => undefined);
    expect(named(input(), 'aria-errormessage')).toEqual(['B']);
    expect(danglingRefs()).toEqual([]);
  });

  // e154eadf's other half. Skipped (R288): Ark's `getErrorTextProps` gives every error the one
  // `errorTextId`, so two DS errors share an id too.
  it.skip('errors keep their own ids as they flip', async () => {
    render(
      <Root invalid>
        <input />
        <ErrorText>A</ErrorText>
        <ErrorText>B</ErrorText>
      </Root>,
    );
    await act(async () => undefined);
    const ids = [screen.getByText('A').id, screen.getByText('B').id];
    expect(new Set(ids).size).toBe(2);
  });
});

describe('Field around a Select', () => {
  const OPTIONS = () => [
    { value: 'de', label: 'Germany' },
    { value: 'fr', label: 'France' },
  ];

  function CountryField({ input }: { input?: boolean }) {
    return (
      <Root>
        <Label>Country</Label>
        <SelectParts.Root items={OPTIONS}>
          <SelectParts.Trigger data-testid='country' asChild={input}>
            {input ? (
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a div host is focusable only by its author, as the lab SelectInput's.
              <div tabIndex={0}>Pick</div>
            ) : (
              'Pick'
            )}
          </SelectParts.Trigger>
          <SelectParts.HiddenSelect />
          <SelectParts.Positioner>
            <SelectParts.Content>
              <SelectParts.Item value='de'>Germany</SelectParts.Item>
              <SelectParts.Item value='fr'>France</SelectParts.Item>
            </SelectParts.Content>
          </SelectParts.Positioner>
        </SelectParts.Root>
      </Root>
    );
  }

  it('names the trigger in the same commit, before anything waits', () => {
    render(<CountryField />);
    const trigger = screen.getByTestId('country');
    expect(screen.getByText('Country').getAttribute('for')).toBe(trigger.id);
    expect(screen.getByRole('combobox', { name: 'Country' })).toBe(trigger);
  });

  it('a label press clicks the button trigger, which opens the list, as UI SDK', async () => {
    render(<CountryField />);
    await act(() => Promise.resolve());
    const trigger = screen.getByTestId('country');
    fireEvent.click(screen.getByText('Country'));
    await act(() => Promise.resolve());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('a label press opens a non-button trigger, which `for` cannot name, as its click would', async () => {
    const user = userEvent.setup();
    render(<CountryField input />);
    await act(() => Promise.resolve());
    const trigger = screen.getByTestId('country');
    await user.click(screen.getByText('Country'));
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBeTruthy();
    // A second one closes it, as a second trigger click would.
    await user.click(screen.getByText('Country'));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Field label activation', () => {
  function ClickField({
    as = 'div',
    onControlClick,
    ...props
  }: ComponentProps<typeof Root> & { as?: 'div' | 'button'; onControlClick: () => void }) {
    const Control = as;
    return (
      <Root {...props}>
        <Label>
          Plan <a href='#help'>help</a>
        </Label>
        <Control
          // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a bare combobox: the case presses its label, it has no popup
          role='combobox'
          aria-expanded={false}
          tabIndex={0}
          data-testid='control'
          onClick={onControlClick}
        />
      </Root>
    );
  }
  const setup = async (props: Partial<ComponentProps<typeof ClickField>> = {}) => {
    const count = { clicks: 0 };
    const onControlClick = () => {
      count.clicks += 1;
    };
    render(<ClickField onControlClick={onControlClick} {...props} />);
    await act(() => Promise.resolve());
    return { count, control: screen.getByTestId('control'), label: screen.getByText('Plan') };
  };

  it('focuses and clicks a control `for` cannot name, once', async () => {
    const { count, control, label } = await setup();
    expect(label.getAttribute('for')).toBe(control.id);
    fireEvent.click(label);
    expect(document.activeElement).toBe(control);
    expect(count.clicks).toBe(1);
  });

  it('leaves a labelable control to the native activation: one click', async () => {
    const { count, label } = await setup({ as: 'button' });
    fireEvent.click(label);
    expect(count.clicks).toBe(1);
  });

  it('only focuses the control of a read-only field', async () => {
    const { count, control, label } = await setup({ readOnly: true });
    fireEvent.click(label);
    expect(document.activeElement).toBe(control);
    expect(count.clicks).toBe(0);
  });

  it('does nothing for a disabled field', async () => {
    const { count, control, label } = await setup({ disabled: true });
    fireEvent.click(label);
    expect(document.activeElement).not.toBe(control);
    expect(count.clicks).toBe(0);
  });

  it('activates nothing from interactive content in the label, or a secondary button', async () => {
    const { count, control, label } = await setup();
    fireEvent.click(screen.getByRole('link', { name: 'help' }));
    fireEvent.click(label, { button: 1 });
    expect(document.activeElement).not.toBe(control);
    expect(count.clicks).toBe(0);
  });
});

// Ported from UI SDK c0159a7b: packages/core/test/field.test.ts (validity, `match`, `valid`, on React
// parts and a real input instead of a stand-in), packages/core/test/field-control-name.test.ts (on
// `mount`) and packages/react/test/field-description-ids.test.tsx (81943edd, opt in by `value`).
describe('UI SDK c0159a7b field', () => {
  const submit = () => {
    const form = query(document, 'form', HTMLFormElement);
    act(() => {
      form.requestSubmit();
    });
  };
  function Email(props: ComponentProps<typeof Root>) {
    return (
      <form noValidate={false}>
        <Root data-testid='field' {...props}>
          <Label>Email</Label>
          <input type='email' required />
          <ErrorText data-testid='any'>Any</ErrorText>
          <ErrorText match='valueMissing' data-testid='missing'>
            Missing
          </ErrorText>
          <ErrorText match='typeMismatch' data-testid='mismatch'>
            Mismatch
          </ErrorText>
          <ErrorText match={false} data-testid='never'>
            Never
          </ErrorText>
          <ErrorText match='any' data-testid='browser'>
            {error => `Browser: ${error.message}`}
          </ErrorText>
        </Root>
      </form>
    );
  }

  it("the browser's validation shows once a submit finds the control invalid; a flag picks its error", async () => {
    render(<Email />);
    await act(async () => undefined);
    // Without `match`, always rendered (the DS contract); a flag, only for that problem.
    expect(screen.getByTestId('any')).toBeInTheDocument();
    expect(screen.queryByTestId('missing')).toBeNull();
    expect(screen.queryByTestId('never')).toBeNull();
    expect(screen.queryByTestId('browser')).toBeNull();
    submit();
    expect(screen.getByTestId('missing')).toBeInTheDocument();
    // `"any"`: any problem; function children read the browser's message.
    expect(screen.getByTestId('browser').textContent).toMatch(/^Browser: .+/);
    expect(screen.queryByTestId('mismatch')).toBeNull();
    fireEvent.input(input(), { target: { value: 'ada' } });
    await waitFor(() => expect(screen.getByTestId('mismatch')).toBeInTheDocument());
    expect(screen.queryByTestId('missing')).toBeNull();
  });

  it('edits refresh what shows: data-valid once the revealed validation passes, and a reset hides it', async () => {
    render(<Email />);
    await act(async () => undefined);
    const root = screen.getByTestId('field');
    expect(root).not.toHaveAttribute('data-valid');
    submit();
    fireEvent.input(input(), { target: { value: 'ada@example.com' } });
    await waitFor(() => expect(root).toHaveAttribute('data-valid', ''));
    expect(screen.getByText('Email')).toHaveAttribute('data-valid', '');
    act(() => query(document, 'form', HTMLFormElement).reset());
    await waitFor(() => expect(root).not.toHaveAttribute('data-valid'));
  });

  it('`valid` never shows while `invalid` is passed, even as false', async () => {
    for (const invalid of [undefined, true, false]) {
      const { unmount } = render(<Email invalid={invalid} />);
      await act(async () => undefined);
      // The submit finds it empty, which reveals the validation; the edit then makes it pass.
      submit();
      fireEvent.input(input(), { target: { value: 'ada@example.com' } });
      await act(async () => undefined);
      if (invalid === undefined) {
        await waitFor(() => expect(screen.getByTestId('field')).toHaveAttribute('data-valid', ''));
      } else expect(screen.getByTestId('field')).not.toHaveAttribute('data-valid');
      unmount();
    }
  });

  it('a validity flag never picks an error while `invalid` is passed; a boolean `match` still decides', async () => {
    for (const invalid of [true, false]) {
      const { unmount } = render(<Email invalid={invalid} />);
      await act(async () => undefined);
      submit();
      await act(async () => undefined);
      expect(screen.queryByTestId('missing')).toBeNull();
      expect(screen.getByTestId('any')).toBeInTheDocument();
      expect(screen.queryByTestId('never')).toBeNull();
      unmount();
    }
  });

  it('`data-focused` while focus is inside the field, already there before it binds too', async () => {
    render(<Email />);
    const root = screen.getByTestId('field');
    expect(root).not.toHaveAttribute('data-focused');
    act(() => input().focus());
    expect(root).toHaveAttribute('data-focused', '');
    act(() => input().blur());
    expect(root).not.toHaveAttribute('data-focused');
    function AutoFocused() {
      return (
        <Root data-testid='auto'>
          {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- the case checks an autofocused control marks its field */}
          <input autoFocus aria-label='Auto' />
        </Root>
      );
    }
    render(<AutoFocused />);
    expect(screen.getByTestId('auto')).toHaveAttribute('data-focused', '');
  });

  it("the label says required when the control does, though the field isn't", async () => {
    const { rerender } = render(
      <Root>
        <Label>Email</Label>
        <input required />
      </Root>,
    );
    await act(async () => undefined);
    expect(screen.getByText('Email')).toHaveAttribute('data-required', '');
    rerender(
      <Root>
        <Label>Email</Label>
        <input />
      </Root>,
    );
    await waitFor(() => expect(screen.getByText('Email')).not.toHaveAttribute('data-required'));
  });

  it('a description with a value takes its own id, and the control names each', async () => {
    render(
      <Root>
        <Description>Shared</Description>
        <input />
        <Description value='format'>Format</Description>
        <Description value='limit'>Limit</Description>
      </Root>,
    );
    await act(async () => undefined);
    const ids = [...document.querySelectorAll('p')].map(el => el.id);
    expect(new Set(ids).size).toBe(3);
    expect(
      (input().getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map(id => document.getElementById(id)?.textContent),
    ).toEqual(['Shared', 'Format', 'Limit']);
    expect(danglingRefs()).toEqual([]);
  });

  it("keeps the field's name on a React input that writes its own (none) after each change", async () => {
    render(
      <form data-testid='form'>
        <Root name='email'>
          <Label>Email</Label>
          <input />
        </Root>
      </form>,
    );
    await act(async () => undefined);
    await userEvent.type(input(), 'ada');
    await act(async () => undefined);
    expect(input()).toHaveAttribute('name', 'email');
    expect(new FormData(byTestId('form', HTMLFormElement)).get('email')).toBe('ada');
  });

  describe('a found control takes the field name', () => {
    const mounts: { unmount(): void }[] = [];
    afterEach(() => {
      for (const view of mounts.splice(0)) view.unmount();
    });
    function mountField(name: string) {
      const view = mount(field, { name }, '<root><label>Email</label><input /></root>');
      mounts.push(view);
      return view;
    }
    const control = (view: { root: HTMLElement }) => query(view.root, 'input', HTMLInputElement);
    function replaceControl(view: { root: HTMLElement }, name?: string) {
      const next = document.createElement('input');
      if (name !== undefined) next.name = name;
      control(view).replaceWith(next);
      return next;
    }

    it("the control the field named follows the field's new name", async () => {
      const view = mountField('email');
      await view.settle();
      expect(control(view).name).toBe('email');
      view.rerender({ name: 'contact' });
      expect(control(view).name).toBe('contact');
    });

    it('a new control that names itself what the field named the old one keeps its own name', async () => {
      const view = mountField('email');
      await view.settle();
      const next = replaceControl(view, 'email');
      await view.settle();
      view.rerender({ name: 'contact' });
      expect(next.name).toBe('email');
    });

    it("a new control without a name takes the field's", async () => {
      const view = mountField('email');
      await view.settle();
      const next = replaceControl(view);
      await view.settle();
      view.rerender({ name: 'contact' });
      expect(next.name).toBe('contact');
    });

    it("a control's own name stays, and the field's goes when it lets the control go", async () => {
      const view = mount(field, { name: 'email' }, '<root><input name="own" /></root>');
      mounts.push(view);
      await view.settle();
      expect(control(view).name).toBe('own');
      const named = mountField('email');
      await named.settle();
      const input = control(named);
      named.unmount();
      mounts.pop();
      expect(input.getAttribute('name')).toBeNull();
    });
  });
});

// UI SDK 57c49f91, from packages/react/test/author-attributes{,-ssr}.test.tsx (titles upstream's).
// Ours: an `<input>` is named by a native `<label for>` (Ark), which its own `aria-label` already
// wins over, so a `role="slider"` element, which the field names by `aria-labelledby`, stands in;
// the server's HTML cases run after mount, since our field finds its control once mounted.
describe('UI SDK c0159a7b field: a control named by its own aria-label', () => {
  function View({ label }: { label?: string }) {
    return (
      <Root>
        <Label data-testid='label'>Volume</Label>
        <div role='slider' aria-valuenow={4} tabIndex={0} aria-label={label} data-testid='slider' />
      </Root>
    );
  }
  const slider = () => screen.getByTestId('slider');

  it("a control in a field is named by the label passed to it over the field's label", async () => {
    render(<View label='Speaker volume' />);
    await act(async () => undefined);
    expect(slider()).toHaveAttribute('aria-label', 'Speaker volume');
    expect(slider()).not.toHaveAttribute('aria-labelledby');
  });

  it("a control in a field with a blank label is named by the field's label", async () => {
    render(<View label=' ' />);
    await act(async () => undefined);
    expect(slider()).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
  });

  it("a control in a field goes back to the field's label when the label passed to it is taken away", async () => {
    const { rerender } = render(<View label='Speaker volume' />);
    await act(async () => undefined);
    expect(slider()).not.toHaveAttribute('aria-labelledby');
    rerender(<View />);
    await act(async () => undefined);
    expect(slider()).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
  });
});

describe('Field around a FileInput', () => {
  it('names the trigger, not the hidden input, and a label press opens the picker', async () => {
    render(
      <Root>
        <Label>Report</Label>
        <FileParts.Root>
          <FileParts.Trigger data-testid='pick'>Pick</FileParts.Trigger>
          <FileParts.HiddenInput data-testid='file' />
        </FileParts.Root>
      </Root>,
    );
    await act(() => Promise.resolve());
    const trigger = screen.getByTestId('pick');
    expect(screen.getByText('Report').getAttribute('for')).toBe(trigger.id);
    expect(screen.getByRole('button', { name: 'Report' })).toBe(trigger);
    expect(danglingRefs()).toEqual([]);
    let picked = 0;
    screen.getByTestId('file').addEventListener('click', () => picked++);
    fireEvent.click(screen.getByText('Report'));
    expect(picked).toBe(1);
  });
});
