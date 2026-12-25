// Ported from components/Checkbox/Checkbox.test.tsx: all six scenarios, none dropped (none asserts
// Zag internals). Two follow the lab API on purpose (spec §5.6 rule 6): consumer data-* attributes
// land on the <input> (the interactive node), no longer on the <label>, so "forwards arbitrary
// data-* to the root element" asserts the input, and "does not strand data-analytics-id on the
// hidden <input>" becomes "lands data-analytics-id on the input, not on the label". The
// interaction and accessibility scenarios of Checkbox.e2e.ts and the checkbox scenarios of
// components/Field/Field.test.tsx are ported too (as jsdom tests). The rest pins the lab API, look
// parity with every components/Checkbox story, the pattern check and the form behavior.

import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { createRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { groupChecked, toggleAll } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import {
  Checkbox as ArkCheckbox,
  CheckboxGroup as ArkCheckboxGroup,
  CheckboxIndicator as ArkCheckboxIndicator,
  CheckboxLabel as ArkCheckboxLabel,
} from '../../../components/Checkbox';
import * as ArkStories from '../../../components/Checkbox/Checkbox.stories';
import { Field, FieldDescription, FieldLabel, FieldLegend } from '../../../components/Field';
import { Selection, SelectionAll, SelectionItem } from '../../../components/Selection';
import { HStack, VStack } from '../../../components/Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/Tooltip';
import { Info } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { byTestId, defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import * as Lab from '../Field';
import {
  Checkbox,
  type CheckboxCheckedChangeDetails,
  type CheckboxCheckedChangeReason,
  type CheckboxCheckedState,
  CheckboxDescription,
  type CheckboxDescriptionProps,
  CheckboxGroup,
  type CheckboxGroupProps,
  type CheckboxGroupValueChangeDetails,
  type CheckboxGroupValueChangeReason,
  CheckboxIndicator,
  type CheckboxIndicatorProps,
  CheckboxLabel,
  type CheckboxLabelProps,
  type CheckboxProps,
} from './index';

describe('Attribute pass-through', () => {
  it('keeps the data-testid passed to CheckboxGroup', () => {
    render(
      <CheckboxGroup data-testid='frameworks'>
        <Checkbox value='react'>
          <CheckboxLabel>React</CheckboxLabel>
        </Checkbox>
      </CheckboxGroup>,
    );

    expect(screen.getByTestId('frameworks')).toBeInTheDocument();
  });

  it('forwards arbitrary data-* to the input (the interactive node)', () => {
    render(
      <Checkbox data-testid='checkbox' data-analytics-id='ACCEPT_TOS'>
        Accept
      </Checkbox>,
    );

    expect(screen.getByTestId('checkbox--input')).toHaveAttribute(
      'data-analytics-id',
      'ACCEPT_TOS',
    );
    expect(screen.getByTestId('checkbox--input')).toBe(screen.getByRole('checkbox'));
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'settings', field: 'accept-tos' });

    render(
      <Checkbox
        data-testid='checkbox'
        data-analytics-id='ACCEPT_TOS'
        data-analytics-props={payload}
      >
        Accept
      </Checkbox>,
    );

    const input = screen.getByRole('checkbox');
    expect(input).toHaveAttribute('data-analytics-id', 'ACCEPT_TOS');
    expect(input).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not let {...rest} fight disabled defaults', () => {
    render(
      <Checkbox disabled data-testid='checkbox' data-analytics-id='X'>
        Accept
      </Checkbox>,
    );

    expect(screen.getByRole('checkbox')).toHaveAttribute('data-analytics-id', 'X');
    expect(screen.getByRole('checkbox')).toBeDisabled();
    expect(screen.getByTestId('checkbox')).toHaveAttribute('data-disabled');
  });

  it('user clicks resolve to the data-analytics-id element via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <Checkbox data-testid='checkbox' data-analytics-id='ACCEPT_TOS'>
        Accept
      </Checkbox>,
    );
    await userEvent.click(screen.getByTestId('checkbox'));

    expect(captured).toHaveBeenCalledWith('ACCEPT_TOS');
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('lands data-analytics-id on the input, not on the label', () => {
    render(
      <Checkbox data-testid='checkbox' data-analytics-id='ACCEPT_TOS'>
        Accept
      </Checkbox>,
    );

    expect(screen.getByTestId('checkbox')).not.toHaveAttribute('data-analytics-id');
    expect(screen.getByRole('checkbox')).toHaveAttribute('data-analytics-id', 'ACCEPT_TOS');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<CheckboxCheckedState, boolean | 'indeterminate'>,
      Equals<CheckboxProps['checked'], CheckboxCheckedState | undefined>,
      Equals<CheckboxProps['defaultChecked'], CheckboxCheckedState | undefined>,
      Equals<
        CheckboxProps['onCheckedChange'],
        ((checked: CheckboxCheckedState, details: CheckboxCheckedChangeDetails) => void) | undefined
      >,
      Equals<CheckboxCheckedChangeReason, 'press' | 'reset' | 'restore' | 'imperative'>,
      Equals<CheckboxCheckedChangeDetails['reason'], CheckboxCheckedChangeReason>,
      Equals<CheckboxProps['value'], string | undefined>,
      Equals<CheckboxProps['name'], string | undefined>,
      Equals<CheckboxProps['disabled'], boolean | undefined>,
      Equals<CheckboxProps['readOnly'], boolean | undefined>,
      Equals<CheckboxProps['invalid'], boolean | undefined>,
      Equals<CheckboxProps['required'], boolean | undefined>,
      Equals<CheckboxProps['ref'], Ref<HTMLInputElement> | undefined>,
      Equals<CheckboxProps['className'], string | undefined>,
      Equals<CheckboxProps['style'], CSSProperties | undefined>,
      Equals<CheckboxProps['children'], ReactNode>,
      Equals<CheckboxProps['data-testid'], string | undefined>,
      Equals<CheckboxProps['parent'], boolean | undefined>,
      Equals<CheckboxGroupProps['parentCounts'], 'all' | 'enabled' | undefined>,
      Equals<CheckboxGroupProps['allValues'], string[] | undefined>,
      Equals<'onChange' | 'type' extends keyof CheckboxProps ? true : false, false>,
      Equals<CheckboxIndicatorProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<CheckboxIndicatorProps['data-testid'], string | undefined>,
      Equals<CheckboxLabelProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<CheckboxLabelProps['asChild'], boolean | undefined>,
      Equals<CheckboxDescriptionProps['ref'], Ref<HTMLParagraphElement> | undefined>,
      Equals<CheckboxDescriptionProps['asChild'], boolean | undefined>,
      Equals<CheckboxGroupProps['value'], string[] | undefined>,
      Equals<CheckboxGroupProps['defaultValue'], string[] | undefined>,
      Equals<
        CheckboxGroupProps['onValueChange'],
        ((value: string[], details: CheckboxGroupValueChangeDetails) => void) | undefined
      >,
      Equals<CheckboxGroupValueChangeReason, 'item-press' | 'reset' | 'restore' | 'imperative'>,
      Equals<CheckboxGroupValueChangeDetails['reason'], CheckboxGroupValueChangeReason>,
      Equals<CheckboxGroupProps['variant'], 'default' | 'card' | undefined>,
      Equals<CheckboxGroupProps['name'], string | undefined>,
      Equals<CheckboxGroupProps['disabled'], boolean | undefined>,
      Equals<CheckboxGroupProps['invalid'], boolean | undefined>,
      Equals<CheckboxGroupProps['readOnly'], boolean | undefined>,
      Equals<CheckboxGroupProps['asChild'], boolean | undefined>,
      Equals<CheckboxGroupProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof CheckboxGroupProps ? true : false, false>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('checkbox-api: the unkeyed details names are gone; group required / form are deferred (R214)', () => {
    // CheckboxChangeDetails → CheckboxCheckedChangeDetails, CheckboxGroupChangeDetails →
    // CheckboxGroupValueChangeDetails: the index names every export, and neither.
    const index = readFileSync(join(__dirname, 'index.ts'), 'utf8');
    expect(index).not.toMatch(/\bCheckboxChangeDetails\b/);
    expect(index).not.toMatch(/\bCheckboxGroupChangeDetails\b/);
    // No DS oracle (Ark UseCheckboxGroupProps has neither): absent in lab too.
    const required: HasKey<CheckboxGroupProps, 'required'> = false;
    const form: HasKey<CheckboxGroupProps, 'form'> = false;
    expect([required, form]).toEqual([false, false]);
  });
});

const tooltip = (
  <Tooltip>
    <TooltipTrigger>
      <Info />
    </TooltipTrigger>
    <TooltipContent>Additional information</TooltipContent>
  </Tooltip>
);
const terms = 'By clicking this checkbox, you agree to the terms and conditions.';
const FRAMEWORKS = ['react', 'solid', 'vue', 'svelte'];
const label = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

const plainGroup = (variant?: 'card') => (
  <CheckboxGroup
    variant={variant}
    name='framework'
    defaultValue={['vue']}
    data-testid='framework-group'
  >
    {FRAMEWORKS.map(name => (
      <Checkbox key={name} value={name}>
        <CheckboxIndicator />
        <CheckboxLabel>{label(name)}</CheckboxLabel>
      </Checkbox>
    ))}
  </CheckboxGroup>
);

/** The lab version of every components/Checkbox story, through the lab API. */
const labStories: Record<string, ReactElement> = {
  Basic: (
    <Checkbox data-testid='checkbox'>
      <CheckboxIndicator />
      <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
    </Checkbox>
  ),
  Checked: (
    <Checkbox checked>
      <CheckboxIndicator />
      <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
    </Checkbox>
  ),
  Indeterminate: (
    <Checkbox checked='indeterminate'>
      <CheckboxIndicator />
      <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
    </Checkbox>
  ),
  Disabled: (
    <VStack>
      {([false, true, 'indeterminate'] as const).map(checked => (
        <Checkbox key={String(checked)} checked={checked || undefined} disabled>
          <CheckboxIndicator />
          <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
        </Checkbox>
      ))}
    </VStack>
  ),
  WithDescription: (
    <Checkbox>
      <CheckboxIndicator />
      <CheckboxLabel>
        Accept terms and conditions
        {tooltip}
      </CheckboxLabel>
      <CheckboxDescription>{terms}</CheckboxDescription>
    </Checkbox>
  ),
  Group: plainGroup(),
  Card: (
    <CheckboxGroup variant='card' name='framework' defaultValue={['vue', 'angular']}>
      {[...FRAMEWORKS, 'angular'].map(name => (
        <Checkbox key={name} value={name} disabled={name === 'svelte' || name === 'angular'}>
          <CheckboxIndicator />
          <CheckboxLabel>
            {label(name)}
            {name === 'solid' && tooltip}
          </CheckboxLabel>
          <CheckboxDescription>{terms}</CheckboxDescription>
        </Checkbox>
      ))}
    </CheckboxGroup>
  ),
  FormField: (
    <HStack align='start' gap={40}>
      <Field>
        <FieldLabel>Label {tooltip}</FieldLabel>
        <FieldDescription>This is an input description.</FieldDescription>
        {plainGroup()}
      </Field>
      <Field>
        <FieldLabel>Label{tooltip}</FieldLabel>
        <FieldDescription>This is an input description.</FieldDescription>
        {plainGroup('card')}
      </Field>
    </HStack>
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

// The input is the control in both; Ark's carries no data-scope/data-part, the lab's a data-slot.
// The box is DS's Checkmark in both: its own `checkmark` slot under Ark, the kernel's
// `checkbox-control` slot (which the kernel keeps) in the lab.
const IGNORE = {
  ignoreSlots: ['checkbox-input'],
  aliases: { 'checkbox-control': 'checkmark' },
};

// lookParity sees slotted elements only; the indicator wrapper and the box icons have no
// data-slot, so every element inside each checkbox (the input aside) is compared here too.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  // Both roots are the <label> holding the checkbox input (Ark's and the lab's).
  const looks = [...container.querySelectorAll('label')]
    .filter(el => el.querySelector('input[type="checkbox"]') !== null)
    .map(box =>
      [...box.querySelectorAll('*')]
        .filter(el => el.tagName !== 'INPUT')
        .map(el => `${el.tagName} ${[...el.classList].sort().join(' ')}`)
        .join(' | '),
    );
  unmount();
  return looks;
};

describe('Look parity with components/Checkbox', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      expect(await lookParity(defined(labStories[name], name), <ArkStory />, IGNORE)).toBe('');
    });
    it(`${name}: unslotted elements inside each checkbox have the Ark classes`, () => {
      const lab = inner(defined(labStories[name], name));
      expect(lab.length).toBeGreaterThan(0);
      expect(lab).toEqual(inner(<ArkStory />));
    });
  }

  it('a disabled group, default and card: every slot matches Ark', async () => {
    for (const variant of ['default', 'card'] as const) {
      const lab = (
        <CheckboxGroup variant={variant} disabled defaultValue={['a']}>
          <Checkbox value='a'>
            <CheckboxIndicator />
            <CheckboxLabel>A</CheckboxLabel>
          </Checkbox>
        </CheckboxGroup>
      );
      const ark = (
        <ArkCheckboxGroup variant={variant} disabled defaultValue={['a']}>
          <ArkCheckbox value='a'>
            <ArkCheckboxIndicator />
            <ArkCheckboxLabel>A</ArkCheckboxLabel>
          </ArkCheckbox>
        </ArkCheckboxGroup>
      );
      expect(await lookParity(lab, ark, IGNORE)).toBe('');
    }
  });

  // lookParity can't interact: compare the box's state attributes after the same steps.
  const boxAttrs = ['data-state', 'data-hover', 'data-active', 'data-focus-visible'];
  const steps = async (tree: ReactElement) => {
    const { container, unmount } = render(tree);
    // The box is the indicator's only child in both.
    const box = () => within(container).queryByTestId('box--indicator')?.firstElementChild;
    const snap = () => boxAttrs.map(attr => `${attr}=${box()?.getAttribute(attr)}`).join(' ');
    const root = query(container, 'label', HTMLElement);
    const seen: string[] = [];
    await userEvent.hover(root);
    seen.push(snap());
    fireEvent.pointerDown(root);
    seen.push(snap());
    fireEvent.pointerUp(root);
    await userEvent.click(root);
    // jsdom 31 matches :focus-visible on any first focus (nothing focused before), a click too;
    // a browser doesn't (lab:a11y checks it there). Ark tracks the modality itself, so the click
    // step leaves focus-visible out.
    seen.push(snap().replace(/ data-focus-visible=\S*/, ''));
    await userEvent.unhover(root);
    act(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await userEvent.tab();
    seen.push(snap());
    await userEvent.keyboard(' ');
    seen.push(snap());
    unmount();
    return seen;
  };

  it('hover, press, click and keyboard focus put the same state attributes on the box as Ark', async () => {
    const lab = await steps(
      <Checkbox data-testid='box'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept</CheckboxLabel>
      </Checkbox>,
    );
    const ark = await steps(
      <ArkCheckbox data-testid='box'>
        <ArkCheckboxIndicator />
        <ArkCheckboxLabel>Accept</ArkCheckboxLabel>
      </ArkCheckbox>,
    );
    expect(lab).toEqual(ark);
    expect(lab[3]).toMatch(/data-focus-visible=(?!null)/);
  });
});

const box = (name: string | RegExp = 'Accept') =>
  ofType(screen.getByRole('checkbox', { name }), HTMLInputElement);
const checkedValues = () =>
  screen
    .getAllByRole('checkbox')
    .map(el => ofType(el, HTMLInputElement))
    .filter(el => el.checked)
    .map(el => el.value);

// Checked and Indeterminate are read-only (controlled, no handler): Space can't change them, so
// the pattern runs on the same state as a default. FormField's Field (Ark) references a legend it
// doesn't render, so the pattern runs on its groups.
const patternCases: Record<string, ReactElement> = {
  ...labStories,
  Checked: (
    <Checkbox defaultChecked>
      <CheckboxIndicator />
      <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
    </Checkbox>
  ),
  Indeterminate: (
    <Checkbox defaultChecked='indeterminate'>
      <CheckboxIndicator />
      <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
    </Checkbox>
  ),
};

describe('Behavior', () => {
  for (const [name, story] of Object.entries(patternCases)) {
    it(`${name}: passes checkPattern checkbox`, async () => {
      const { container } = render(story);
      const groups = within(container).queryAllByTestId('framework-group');
      for (const root of name === 'FormField'
        ? groups
        : [defined(container.firstElementChild, 'the root')]) {
        await checkPattern(root, 'checkbox', { act });
      }
    });
  }

  it('Checked and Indeterminate stay as given: controlled without a handler', async () => {
    render(defined(labStories.Indeterminate, 'Indeterminate'));
    await userEvent.click(box(/Accept/));
    expect(box(/Accept/).indeterminate).toBe(true);
  });

  it('toggles checked state when clicked (data-state on the label)', async () => {
    render(defined(labStories.Basic, 'Basic'));
    const checkbox = screen.getByTestId('checkbox');
    expect(checkbox).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute('data-state', 'checked');
    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute('data-state', 'unchecked');
  });

  it('is toggleable via keyboard Space key after Tab', async () => {
    render(defined(labStories.Basic, 'Basic'));
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(screen.getByTestId('checkbox')).toHaveAttribute('data-state', 'checked');
  });

  it('labels the input with CheckboxLabel and describes it with CheckboxDescription', () => {
    render(defined(labStories.WithDescription, 'WithDescription'));
    expect(screen.getByRole('checkbox')).toHaveAccessibleName('Accept terms and conditions');
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription(terms);
  });

  it('onCheckedChange(checked, details): controlled stays when ignored; cancel() vetoes', async () => {
    const onCheckedChange = rs.fn();
    const { unmount } = render(
      <Checkbox checked='indeterminate' onCheckedChange={onCheckedChange}>
        <CheckboxIndicator />
        <CheckboxLabel>Accept</CheckboxLabel>
      </Checkbox>,
    );
    await userEvent.click(box());
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'press' }),
    );
    expect(box().indeterminate).toBe(true);
    unmount();
    render(
      <Checkbox defaultChecked onCheckedChange={(_checked, details) => details.cancel()}>
        <CheckboxLabel>Accept</CheckboxLabel>
      </Checkbox>,
    );
    await userEvent.click(box());
    expect(box()).toBeChecked();
  });

  it('the indicator draws the check and the dash from the state', async () => {
    function Controlled() {
      const [checked, setChecked] = useState<CheckboxCheckedState>('indeterminate');
      return (
        <Checkbox checked={checked} onCheckedChange={setChecked} data-testid='box'>
          <CheckboxIndicator />
          <CheckboxLabel>Accept</CheckboxLabel>
        </Checkbox>
      );
    }
    render(<Controlled />);
    // Both icons stay mounted (they fade with the state); the box's data-state picks the one shown.
    const mark = () => screen.getByTestId('box--indicator').firstElementChild;
    expect(mark()?.querySelectorAll('svg')).toHaveLength(2);
    expect(mark()).toHaveAttribute('data-state', 'indeterminate');
    await userEvent.click(box());
    expect(mark()).toHaveAttribute('data-state', 'checked');
    await userEvent.click(box());
    expect(mark()).toHaveAttribute('data-state', 'unchecked');
  });

  it('group: value array through onValueChange(value, details); items toggle independently', async () => {
    const onValueChange = rs.fn();
    render(
      <CheckboxGroup name='framework' defaultValue={['vue']} onValueChange={onValueChange}>
        {FRAMEWORKS.map(name => (
          <Checkbox key={name} value={name}>
            <CheckboxLabel>{label(name)}</CheckboxLabel>
          </Checkbox>
        ))}
      </CheckboxGroup>,
    );
    await userEvent.click(screen.getByText('React'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['vue', 'react'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(checkedValues()).toEqual(['react', 'vue']);
    for (const el of screen.getAllByRole('checkbox')) {
      expect(el).toHaveAttribute('name', 'framework');
    }
  });

  it('group: details.cancel() vetoes; disabled disables every item', async () => {
    const { rerender } = render(
      <CheckboxGroup onValueChange={(_value, details) => details.cancel()}>
        <Checkbox value='a'>
          <CheckboxLabel>A</CheckboxLabel>
        </Checkbox>
      </CheckboxGroup>,
    );
    await userEvent.click(box('A'));
    expect(box('A')).not.toBeChecked();
    rerender(
      <CheckboxGroup disabled>
        <Checkbox value='a'>
          <CheckboxLabel>A</CheckboxLabel>
        </Checkbox>
      </CheckboxGroup>,
    );
    expect(box('A')).toBeDisabled();
  });

  it('a "select all" parent outside the group, with groupChecked and toggleAll', async () => {
    function SelectAll() {
      const [value, setValue] = useState<string[]>(['vue']);
      const handleAllChange = () => setValue(toggleAll(FRAMEWORKS, value));
      return (
        <>
          <Checkbox checked={groupChecked(FRAMEWORKS, value)} onCheckedChange={handleAllChange}>
            <CheckboxLabel>All</CheckboxLabel>
          </Checkbox>
          <CheckboxGroup value={value} onValueChange={setValue}>
            {FRAMEWORKS.map(name => (
              <Checkbox key={name} value={name}>
                <CheckboxLabel>{label(name)}</CheckboxLabel>
              </Checkbox>
            ))}
          </CheckboxGroup>
        </>
      );
    }
    render(<SelectAll />);
    expect(box('All').indeterminate).toBe(true);
    await userEvent.click(box('All'));
    expect(checkedValues()).toEqual(['on', ...FRAMEWORKS]);
  });

  it('in a form: submits name=value while checked, form.reset() restores the defaults', async () => {
    render(
      <form data-testid='form'>
        <Checkbox name='tos' required>
          <CheckboxLabel>Accept</CheckboxLabel>
        </Checkbox>
        <CheckboxGroup name='framework' defaultValue={['vue']}>
          {FRAMEWORKS.map(name => (
            <Checkbox key={name} value={name}>
              <CheckboxLabel>{label(name)}</CheckboxLabel>
            </Checkbox>
          ))}
        </CheckboxGroup>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(box('Accept'));
    await userEvent.click(box('React'));
    await userEvent.click(box('Vue'));
    const data = () =>
      [...new FormData(form)].map(
        ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
      );
    expect(data()).toEqual(['tos=on', 'framework=react']);
    act(() => form.reset());
    await waitFor(() => expect(data()).toEqual(['framework=vue']));
    expect(box('Accept')).not.toBeChecked();
  });

  it('inside a Field: a direct CheckboxGroup makes it a fieldset; each checkbox toggles alone', async () => {
    render(
      <Field data-testid='regions'>
        <FieldLegend>Regions</FieldLegend>
        <CheckboxGroup>
          {['us1', 'eu1'].map(value => (
            <Checkbox key={value} value={value}>
              <CheckboxLabel>{value}</CheckboxLabel>
            </Checkbox>
          ))}
        </CheckboxGroup>
      </Field>,
    );
    expect(screen.getByTestId('regions').tagName).toBe('FIELDSET');
    await userEvent.click(screen.getByText('eu1'));
    expect(box('us1')).not.toBeChecked();
    expect(box('eu1')).toBeChecked();
  });

  it('group readOnly matches components/CheckboxGroup (R213): marks, click, Space, focus', async () => {
    const probe = async (ui: ReactElement) => {
      const { unmount } = render(ui);
      const marks = ['a', 'b'].map(value => {
        const root = screen.getByTestId(value);
        const input = within(root).getByRole('checkbox');
        return [root.getAttribute('data-readonly'), input.getAttribute('aria-readonly')];
      });
      await userEvent.click(screen.getByText('b'));
      const focused = document.activeElement === box('b');
      await userEvent.keyboard(' ');
      await userEvent.click(screen.getByText('a'));
      const checked = [box('a').checked, box('b').checked];
      unmount();
      return { marks, focused, checked };
    };
    const dsChange = rs.fn();
    const ds = await probe(
      <ArkCheckboxGroup readOnly defaultValue={['a']} onValueChange={dsChange}>
        <ArkCheckbox value='a' data-testid='a'>
          <ArkCheckboxLabel>a</ArkCheckboxLabel>
        </ArkCheckbox>
        <ArkCheckbox value='b' data-testid='b'>
          <ArkCheckboxLabel>b</ArkCheckboxLabel>
        </ArkCheckbox>
      </ArkCheckboxGroup>,
    );
    const labChange = rs.fn();
    const lab = await probe(
      <CheckboxGroup readOnly defaultValue={['a']} onValueChange={labChange}>
        <Checkbox value='a' data-testid='a'>
          <CheckboxLabel>a</CheckboxLabel>
        </Checkbox>
        <Checkbox value='b' data-testid='b'>
          <CheckboxLabel>b</CheckboxLabel>
        </Checkbox>
      </CheckboxGroup>,
    );
    expect(ds).toEqual({
      marks: [
        ['', null],
        ['', null],
      ],
      focused: true,
      checked: [true, false],
    });
    expect(dsChange).not.toHaveBeenCalled();
    expect(labChange).not.toHaveBeenCalled();
    // A deliberate difference (UI SDK): `aria-readonly` on each input, which Ark leaves off.
    expect(lab).toEqual({
      ...ds,
      marks: [
        ['', 'true'],
        ['', 'true'],
      ],
    });
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: --indicator, --label, --description, --input; the group as --group', () => {
    render(
      <Field data-testid='field'>
        <CheckboxGroup>
          <Checkbox value='a' data-testid='a'>
            <CheckboxIndicator />
            <CheckboxLabel>A</CheckboxLabel>
            <CheckboxDescription>About A</CheckboxDescription>
          </Checkbox>
        </CheckboxGroup>
      </Field>,
    );
    expect(screen.getByTestId('field--group')).toHaveAttribute('role', 'group');
    expect(screen.getByTestId('a').tagName).toBe('LABEL');
    expect(screen.getByTestId('a--indicator')).toBeInTheDocument();
    expect(screen.getByTestId('a--label')).toHaveTextContent('A');
    expect(screen.getByTestId('a--description')).toHaveTextContent('About A');
    expect(screen.getByTestId('a--input')).toBe(box('A'));
  });

  it('renders no derived test id without a root one', () => {
    const { container } = render(defined(labStories.WithDescription, 'WithDescription'));
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the input; className and style on the label; div props on the group', () => {
    const ref = createRef<HTMLInputElement>();
    const groupRef = createRef<HTMLDivElement>();
    render(
      <CheckboxGroup ref={groupRef} aria-label='Options' className='extra-group'>
        <Checkbox value='a' ref={ref} id='a' className='extra' style={{ order: 1 }} data-testid='a'>
          <CheckboxLabel className='extra-label'>A</CheckboxLabel>
        </Checkbox>
      </CheckboxGroup>,
    );
    expect(ref.current).toBe(box('A'));
    expect(box('A')).toHaveAttribute('id', 'a');
    expect(screen.getByTestId('a')).toHaveClass('extra');
    expect(screen.getByTestId('a')).toHaveStyle({ order: '1' });
    expect(screen.getByText('A')).toHaveClass('extra-label');
    expect(groupRef.current).toBe(screen.getByRole('group', { name: 'Options' }));
    expect(groupRef.current).toHaveClass('extra-group');
  });

  it('carries no Ark markup (data-scope, data-part)', () => {
    for (const story of Object.values(labStories)) {
      const { container, unmount } = render(story);
      const ark = [...container.querySelectorAll('[data-scope="checkbox"]')];
      expect(ark).toHaveLength(0);
      unmount();
    }
  });
});

describe('in a lab Field (R66)', () => {
  it('clicking the FieldLabel toggles the Checkbox; the input is the Field control', async () => {
    render(
      <Lab.Field id='tos' invalid required>
        <Lab.FieldLabel>Accept terms</Lab.FieldLabel>
        <Checkbox data-testid='cb'>
          <CheckboxIndicator />
        </Checkbox>
        <Lab.FieldDescription>Read them first</Lab.FieldDescription>
        <Lab.FieldError>Required</Lab.FieldError>
      </Lab.Field>,
    );
    const input = await screen.findByRole('checkbox', { name: 'Accept terms' });
    expect(input).toHaveAttribute('id', 'tos');
    expect(input).toHaveAttribute('aria-describedby', 'field::tos::helper-text');
    expect(input).toHaveAttribute('aria-errormessage', 'field::tos::error-text');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(screen.getByTestId('cb')).toHaveAttribute('data-invalid', '');
    expect(screen.getByTestId('cb')).toHaveAttribute('data-required', '');
    await userEvent.click(screen.getByText('Accept terms'));
    expect(input).toBeChecked();
  });

  it("own props win over the Field's, key by key; readOnly from the Field blocks a press", async () => {
    const { rerender } = render(
      <Lab.Field readOnly disabled invalid>
        <Lab.FieldLabel>Accept terms</Lab.FieldLabel>
        <Checkbox data-testid='cb' />
      </Lab.Field>,
    );
    const input = await screen.findByRole('checkbox', { name: 'Accept terms' });
    expect(input).toBeDisabled();
    expect(screen.getByTestId('cb')).toHaveAttribute('data-readonly', '');
    rerender(
      <Lab.Field readOnly disabled invalid>
        <Lab.FieldLabel>Accept terms</Lab.FieldLabel>
        <Checkbox data-testid='cb' disabled={false} invalid={false} />
      </Lab.Field>,
    );
    expect(input).toBeEnabled();
    expect(input).not.toHaveAttribute('aria-invalid');
    await userEvent.click(screen.getByText('Accept terms'));
    expect(input).not.toBeChecked();
    expect(input).toHaveFocus();
    rerender(
      <Lab.Field readOnly>
        <Lab.FieldLabel>Accept terms</Lab.FieldLabel>
        <Checkbox data-testid='cb' readOnly={false} />
      </Lab.Field>,
    );
    await userEvent.click(screen.getByText('Accept terms'));
    expect(input).toBeChecked();
  });

  it('a checkbox in a CheckboxGroup takes nothing from a div Field; the group is named by the label', async () => {
    render(
      <Lab.Field id='fw' invalid disabled required>
        <Lab.FieldLabel>Frameworks</Lab.FieldLabel>
        <div>
          <CheckboxGroup data-testid='group'>
            <Checkbox value='react' data-testid='react'>
              <CheckboxLabel>React</CheckboxLabel>
            </Checkbox>
          </CheckboxGroup>
        </div>
      </Lab.Field>,
    );
    const group = await screen.findByRole('group', { name: 'Frameworks' });
    expect(group).toBe(screen.getByTestId('group'));
    expect(group).toHaveAttribute('id', 'fw');
    const input = box('React');
    expect(input).toBeEnabled();
    for (const attr of ['id', 'aria-invalid', 'required', 'aria-describedby']) {
      expect(input).not.toHaveAttribute(attr);
    }
    expect(screen.getByTestId('react')).not.toHaveAttribute('data-invalid');
  });
});

// DS Selection's select all (SelectionAll over useSelectionState) as the oracle for a lab group's
// `parent` Checkbox with `parentCounts='enabled'`: the same checked, indeterminate and disabled
// states, and the same enabled items after a press. One deliberate difference (behaviors
// `checkboxGroup` header): DS selectAll and clear drop selected disabled items; the parent keeps them.
describe('select all: DS Selection oracle (parentCounts enabled)', () => {
  const IDS = ['a', 'b', 'c'];
  const getItemId = (id: string) => id;
  function Ds({ off, initial }: { off: string[]; initial: string[] }) {
    const [value, setValue] = useState(initial);
    return (
      <Selection
        items={IDS}
        getItemId={getItemId}
        value={value}
        onChange={setValue}
        data-testid='ds'
      >
        <SelectionAll />
        {IDS.map(id => (
          <SelectionItem key={id} itemId={id} disabled={off.includes(id)}>
            {id}
          </SelectionItem>
        ))}
      </Selection>
    );
  }
  function LabAll({ off, initial }: { off: string[]; initial: string[] }) {
    const [value, setValue] = useState(initial);
    return (
      <CheckboxGroup
        value={value}
        onValueChange={setValue}
        parentCounts='enabled'
        aria-label='Items'
        data-testid='lab'
      >
        <Checkbox parent aria-label='Select all'>
          <CheckboxIndicator />
        </Checkbox>
        {IDS.map(id => (
          <Checkbox key={id} value={id} disabled={off.includes(id)} aria-label={id}>
            <CheckboxIndicator />
          </Checkbox>
        ))}
      </CheckboxGroup>
    );
  }
  // Each checkbox in a side, select all first: its look state and whether it is disabled.
  const states = (testId: string) =>
    [...screen.getByTestId(testId).querySelectorAll<HTMLInputElement>('input[type=checkbox]')].map(
      input =>
        `${input.closest('label')?.getAttribute('data-state')}${input.disabled ? ':off' : ''}`,
    );

  const cases: [string, string[], string[]][] = [
    ['none selected', [], []],
    ['some selected', [], ['a']],
    ['all selected', [], IDS],
    ['every enabled one selected, a disabled one not', ['c'], ['a', 'b']],
    ['only a disabled one selected', ['c'], ['c']],
    ['every item disabled', IDS, ['a']],
  ];
  it.each(cases)(
    '%s: the same states, and the same enabled items after a press',
    async (_, off, initial) => {
      render(
        <>
          <Ds off={off} initial={initial} />
          <LabAll off={off} initial={initial} />
        </>,
      );
      await act(async () => undefined);
      expect(states('lab')).toEqual(states('ds'));
      const all = (testId: string) =>
        query(screen.getByTestId(testId), 'input[type=checkbox]', HTMLInputElement);
      if (all('ds').disabled) return;
      await userEvent.click(all('ds'));
      await userEvent.click(all('lab'));
      const enabled = (list: string[]) =>
        list.filter((_state, index) => !off.includes(IDS[index - 1] ?? ''));
      expect(enabled(states('lab'))).toEqual(enabled(states('ds')));
    },
  );

  it('keeps a selected disabled item on a press, where DS drops it (the one deliberate difference)', async () => {
    render(
      <>
        <Ds off={['c']} initial={['c']} />
        <LabAll off={['c']} initial={['c']} />
      </>,
    );
    await act(async () => undefined);
    for (const side of ['ds', 'lab']) {
      await userEvent.click(
        query(screen.getByTestId(side), 'input[type=checkbox]', HTMLInputElement),
      );
    }
    expect(states('ds').at(-1)).toBe('unchecked:off');
    expect(states('lab').at(-1)).toBe('checked:off');
  });

  it("names the items in the parent's aria-controls (DS sets none)", async () => {
    render(<LabAll off={[]} initial={[]} />);
    await act(async () => undefined);
    const ids = screen.getByRole('checkbox', { name: 'Select all' }).getAttribute('aria-controls');
    expect(
      ids?.split(' ').map(id => document.getElementById(id)?.getAttribute('aria-label')),
    ).toEqual(IDS);
  });
});
