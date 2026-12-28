// Ported from components/Radio/Radio.test.tsx: all five scenarios, none dropped (none asserts Zag
// internals). Three follow the lab API on purpose (spec §5.6 rule 6): consumer data-* attributes
// land on the <input> (the interactive node), no longer on the <label>, so "forwards
// data-analytics-id to the <label> click target" asserts the input, "forwards data-analytics-props
// JSON payload verbatim" reads it there, and "does not silently re-route to the hidden <input>"
// becomes "lands data-analytics-id on the input, not on the label". The interaction scenario of
// Radio.e2e.ts is ported too (as a jsdom test). The rest pins the lab API, look parity with every
// components/Radio story, the pattern check, the keyboard and the form behavior.

import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { createRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern, patternProblems } from '@wallarm-org/behaviors/testing';

import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '../../../components/Field';
import {
  Radio as ArkRadio,
  RadioGroup as ArkRadioGroup,
  RadioIndicator as ArkRadioIndicator,
  RadioLabel as ArkRadioLabel,
} from '../../../components/Radio';
import * as ArkStories from '../../../components/Radio/Radio.stories';
import { HStack } from '../../../components/Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/Tooltip';
import { Info } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { byTestId, defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { CheckboxGroup } from '../Checkbox';
import * as Lab from '../Field';
import {
  RadioGroup,
  RadioGroupDescription,
  type RadioGroupDescriptionProps,
  RadioGroupIndicator,
  type RadioGroupIndicatorProps,
  RadioGroupItem,
  type RadioGroupItemProps,
  RadioGroupLabel,
  type RadioGroupLabelProps,
  type RadioGroupProps,
  type RadioGroupValueChangeDetails,
  type RadioGroupValueChangeReason,
} from './index';

describe('Attribute pass-through', () => {
  it('keeps the data-testid passed to RadioGroup', () => {
    render(
      <RadioGroup name='framework' data-testid='framework'>
        <RadioGroupItem value='react'>
          <RadioGroupLabel>React</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );

    expect(screen.getByTestId('framework')).toHaveAttribute('role', 'radiogroup');
  });

  it('forwards data-analytics-id to the <input> (the interactive node) inside the <label>', () => {
    render(
      <RadioGroup name='framework'>
        <RadioGroupItem value='react' data-testid='radio' data-analytics-id='PICK_REACT'>
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );

    expect(screen.getByTestId('radio').tagName).toBe('LABEL');
    expect(screen.getByRole('radio')).toHaveAttribute('data-analytics-id', 'PICK_REACT');
    expect(screen.getByRole('radio')).toBe(screen.getByTestId('radio--input'));
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'framework', value: 'react' });

    render(
      <RadioGroup name='framework'>
        <RadioGroupItem
          value='react'
          data-testid='radio'
          data-analytics-id='PICK_REACT'
          data-analytics-props={payload}
        >
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );

    const input = screen.getByRole('radio');
    expect(input).toHaveAttribute('data-analytics-id', 'PICK_REACT');
    expect(input).toHaveAttribute('data-analytics-props', payload);
  });

  it('lands data-analytics-id on the input, not on the label', () => {
    render(
      <RadioGroup name='framework'>
        <RadioGroupItem value='react' data-testid='radio' data-analytics-id='PICK_REACT'>
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );

    const input = document.querySelector('input[type="radio"]');
    expect(input).not.toBeNull();
    expect(input).toHaveAttribute('data-analytics-id', 'PICK_REACT');
    expect(screen.getByTestId('radio')).not.toHaveAttribute('data-analytics-id');
  });

  it('user clicks resolve to the data-analytics-id element via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <RadioGroup name='framework'>
        <RadioGroupItem value='react' data-testid='radio' data-analytics-id='PICK_REACT'>
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    await userEvent.click(screen.getByTestId('radio'));

    expect(captured).toHaveBeenCalledWith('PICK_REACT');
    expect(screen.getByRole('radio')).toBeChecked();
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<RadioGroupProps['value'], string | null | undefined>,
      Equals<RadioGroupProps['defaultValue'], string | null | undefined>,
      Equals<
        RadioGroupProps['onValueChange'],
        ((value: string | null, details: RadioGroupValueChangeDetails) => void) | undefined
      >,
      Equals<
        RadioGroupValueChangeReason,
        'item-press' | 'list-navigation' | 'reset' | 'imperative'
      >,
      Equals<RadioGroupValueChangeDetails['reason'], RadioGroupValueChangeReason>,
      Equals<RadioGroupProps['name'], string | undefined>,
      Equals<RadioGroupProps['disabled'], boolean | undefined>,
      Equals<RadioGroupProps['invalid'], boolean | undefined>,
      Equals<RadioGroupProps['required'], boolean | undefined>,
      Equals<RadioGroupProps['readOnly'], boolean | undefined>,
      Equals<RadioGroupProps['form'], string | undefined>,
      Equals<RadioGroupProps['orientation'], 'horizontal' | 'vertical' | undefined>,
      Equals<RadioGroupProps['variant'], 'default' | 'card' | undefined>,
      Equals<RadioGroupProps['asChild'], boolean | undefined>,
      Equals<RadioGroupProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<RadioGroupProps['className'], string | undefined>,
      Equals<RadioGroupProps['data-testid'], string | undefined>,
      Equals<'onChange' extends keyof RadioGroupProps ? true : false, false>,
      Equals<RadioGroupItemProps['value'], string>,
      Equals<RadioGroupItemProps['disabled'], boolean | undefined>,
      Equals<RadioGroupItemProps['ref'], Ref<HTMLInputElement> | undefined>,
      Equals<RadioGroupItemProps['className'], string | undefined>,
      Equals<RadioGroupItemProps['style'], CSSProperties | undefined>,
      Equals<RadioGroupItemProps['children'], ReactNode>,
      Equals<RadioGroupItemProps['data-testid'], string | undefined>,
      Equals<
        'onChange' | 'type' | 'name' | 'checked' | 'required' extends keyof RadioGroupItemProps
          ? true
          : false,
        false
      >,
      Equals<RadioGroupIndicatorProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<RadioGroupIndicatorProps['asChild'], boolean | undefined>,
      Equals<RadioGroupIndicatorProps['data-testid'], string | undefined>,
      Equals<RadioGroupLabelProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<RadioGroupLabelProps['asChild'], boolean | undefined>,
      Equals<RadioGroupDescriptionProps['ref'], Ref<HTMLParagraphElement> | undefined>,
      Equals<RadioGroupDescriptionProps['asChild'], boolean | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('radio-group-api: the unkeyed details name is gone', () => {
    // RadioGroupChangeDetails → RadioGroupValueChangeDetails
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bRadioGroupChangeDetails\b/,
    );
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
const terms = 'By selected this value, you agree to the terms and conditions.';

const formGroup = (variant?: 'card') => (
  <RadioGroup variant={variant} name='framework' defaultValue='svelte'>
    <RadioGroupItem value='react'>
      <RadioGroupIndicator />
      <RadioGroupLabel>React</RadioGroupLabel>
      <RadioGroupDescription>{terms}</RadioGroupDescription>
    </RadioGroupItem>
    <RadioGroupItem value='solid'>
      <RadioGroupIndicator />
      <RadioGroupLabel>Solid</RadioGroupLabel>
    </RadioGroupItem>
    <RadioGroupItem value='vue' disabled>
      <RadioGroupIndicator />
      <RadioGroupLabel>Vue</RadioGroupLabel>
    </RadioGroupItem>
    <RadioGroupItem value='svelte'>
      <RadioGroupIndicator />
      <RadioGroupLabel>Svelte</RadioGroupLabel>
    </RadioGroupItem>
  </RadioGroup>
);

/** The lab version of every components/Radio story, through the lab API. */
const labStories: Record<string, ReactElement> = {
  Basic: (
    <RadioGroup name='framework' defaultValue='svelte'>
      <RadioGroupItem value='react' data-testid='radio-react'>
        <RadioGroupIndicator />
        <RadioGroupLabel>React</RadioGroupLabel>
        <RadioGroupDescription>{terms}</RadioGroupDescription>
      </RadioGroupItem>
      <RadioGroupItem value='solid'>
        <RadioGroupIndicator />
        <RadioGroupLabel>
          Solid
          {tooltip}
        </RadioGroupLabel>
      </RadioGroupItem>
      <RadioGroupItem value='vue' disabled>
        <RadioGroupIndicator />
        <RadioGroupLabel>Vue</RadioGroupLabel>
      </RadioGroupItem>
      <RadioGroupItem value='svelte'>
        <RadioGroupIndicator />
        <RadioGroupLabel>Svelte</RadioGroupLabel>
      </RadioGroupItem>
    </RadioGroup>
  ),
  Card: (
    <RadioGroup variant='card' name='framework' defaultValue='vue'>
      <RadioGroupItem value='react'>
        <RadioGroupIndicator />
        <RadioGroupLabel>React</RadioGroupLabel>
        <RadioGroupDescription>{terms}</RadioGroupDescription>
      </RadioGroupItem>
      <RadioGroupItem value='solid'>
        <RadioGroupIndicator />
        <RadioGroupLabel>
          Solid
          {tooltip}
        </RadioGroupLabel>
      </RadioGroupItem>
      <RadioGroupItem value='vue' disabled>
        <RadioGroupIndicator />
        <RadioGroupLabel>Vue</RadioGroupLabel>
        <RadioGroupDescription>{terms}</RadioGroupDescription>
      </RadioGroupItem>
      <RadioGroupItem value='svelte'>
        <RadioGroupIndicator />
        <RadioGroupLabel>Svelte</RadioGroupLabel>
      </RadioGroupItem>
    </RadioGroup>
  ),
  FormField: (
    <HStack align='start' gap={40}>
      <Field>
        <FieldLabel>
          Label
          {tooltip}
        </FieldLabel>
        <FieldDescription>This is an input description.</FieldDescription>
        {formGroup()}
      </Field>
      <Field>
        <FieldLabel>
          Label
          {tooltip}
        </FieldLabel>
        <FieldDescription>This is an input description.</FieldDescription>
        {formGroup('card')}
      </Field>
    </HStack>
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

// The input is the radio in both; Ark's carries no data-scope/data-part, the lab's a data-slot.
// RadioDescription renders its own `data-scope="radio"`, so Ark's description reads as
// `radio-description`; it is the lab's `radio-group-description` (Ark's item classes select it
// as `[data-part=description]`, read in the `radio-group` scope). The circle is DS's
// `radio-indicator` slot under Ark, the kernel's `radio-group-item-control` slot in the lab.
const PARITY = {
  ignoreSlots: ['radio-group-item-input'],
  aliases: {
    'radio-description': 'radio-group-description',
    'radio-group-item-control': 'radio-indicator',
  },
};

// lookParity sees slotted elements only; the dot icon and the tooltip trigger have no data-slot,
// so every element inside each item (the input aside) is compared here too.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  const looks = [...container.querySelectorAll('label')].map(item =>
    [...item.querySelectorAll('*')]
      .filter(el => el.tagName !== 'INPUT')
      .map(el => `${el.tagName} ${[...el.classList].sort().join(' ')}`)
      .join(' | '),
  );
  unmount();
  return looks;
};

describe('Look parity with components/Radio', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      expect(await lookParity(defined(labStories[name], name), <ArkStory />, PARITY)).toBe('');
    });
    it(`${name}: unslotted elements inside each item have the Ark classes`, () => {
      const lab = inner(defined(labStories[name], name));
      expect(lab.length).toBeGreaterThan(0);
      expect(lab).toEqual(inner(<ArkStory />));
    });
  }

  it('a disabled group, default and card, horizontal: every slot matches Ark', async () => {
    for (const variant of ['default', 'card'] as const) {
      const lab = (
        <RadioGroup variant={variant} disabled orientation='horizontal' defaultValue='a'>
          {['a', 'b'].map(value => (
            <RadioGroupItem key={value} value={value}>
              <RadioGroupIndicator />
              <RadioGroupLabel>{value}</RadioGroupLabel>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      );
      const ark = (
        <ArkRadioGroup variant={variant} disabled orientation='horizontal' defaultValue='a'>
          {['a', 'b'].map(value => (
            <ArkRadio key={value} value={value}>
              <ArkRadioIndicator />
              <ArkRadioLabel>{value}</ArkRadioLabel>
            </ArkRadio>
          ))}
        </ArkRadioGroup>
      );
      expect(await lookParity(lab, ark, PARITY)).toBe('');
      expect(inner(lab)).toEqual(inner(ark));
    }
  });

  // lookParity can't interact: compare the indicator's state attributes after the same steps.
  const controlAttrs = ['data-state', 'data-hover', 'data-active', 'data-focus-visible'];
  const steps = async (tree: ReactElement) => {
    const { container, unmount } = render(tree);
    const control = () =>
      // oxlint-disable-next-line wds/no-data-slot-locator -- the same steps run on the Ark tree, which has no test ids; the slot is what both share
      container.querySelector('[data-slot="radio-group-item-control"], [data-part="item-control"]');
    const snap = () =>
      controlAttrs.map(attr => `${attr}=${control()?.getAttribute(attr)}`).join(' ');
    const item = query(container, 'label', HTMLElement);
    const seen: string[] = [];
    await userEvent.hover(item);
    seen.push(snap());
    fireEvent.pointerDown(item);
    // Zag commits the press after the event (outside act): let both sides settle.
    await act(() => new Promise(resolve => setTimeout(resolve)));
    seen.push(snap());
    fireEvent.pointerUp(item);
    await userEvent.click(item);
    // jsdom 31 matches :focus-visible on any first focus (nothing focused before), a click too;
    // a browser doesn't (lab:a11y checks it there). Ark tracks the modality itself, so the click
    // step leaves focus-visible out.
    seen.push(snap().replace(/ data-focus-visible=\S*/, ''));
    await userEvent.unhover(item);
    act(() => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
    });
    await userEvent.tab();
    seen.push(snap());
    unmount();
    return seen;
  };

  it('hover, press, click and keyboard focus put the same state attributes on the indicator as Ark', async () => {
    const lab = await steps(
      <RadioGroup>
        <RadioGroupItem value='a'>
          <RadioGroupIndicator />
          <RadioGroupLabel>A</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    const ark = await steps(
      <ArkRadioGroup>
        <ArkRadio value='a'>
          <ArkRadioIndicator />
          <ArkRadioLabel>A</ArkRadioLabel>
        </ArkRadio>
      </ArkRadioGroup>,
    );
    expect(lab).toEqual(ark);
    expect(lab[0]).toMatch(/data-hover=(?!null)/);
    expect(lab[1]).toMatch(/data-active=(?!null)/);
  });
});

const radio = (name: string | RegExp) =>
  ofType(screen.getByRole('radio', { name }), HTMLInputElement, 'the radio');
const checkedValues = () =>
  screen
    .getAllByRole('radio')
    .map(el => ofType(el, HTMLInputElement, 'a radio'))
    .filter(el => el.checked)
    .map(el => el.value);

// The stories as the pattern runs them, with three changes their content forces, all the same in
// Ark: the Tooltip trigger inside a label is a second tab stop and a button inside the radiogroup
// (APG radio group owns radios only), so it is plain text here; FormField's two groups share
// `name='framework'`, which makes their native radios one group in the browser, so the second
// has its own name here; Card checks its disabled radio, which leaves a named native group no
// tab stop (see the test below), so it checks an enabled one here.
const patternCases: Record<string, ReactElement> = {
  Basic: (
    <RadioGroup name='framework' defaultValue='svelte'>
      {['react', 'solid', 'vue', 'svelte'].map(value => (
        <RadioGroupItem key={value} value={value} disabled={value === 'vue'}>
          <RadioGroupIndicator />
          <RadioGroupLabel>{value}</RadioGroupLabel>
          {value === 'react' && <RadioGroupDescription>{terms}</RadioGroupDescription>}
        </RadioGroupItem>
      ))}
    </RadioGroup>
  ),
  Card: (
    <RadioGroup variant='card' name='framework' defaultValue='react'>
      {['react', 'solid', 'vue', 'svelte'].map(value => (
        <RadioGroupItem key={value} value={value} disabled={value === 'vue'}>
          <RadioGroupIndicator />
          <RadioGroupLabel>{value}</RadioGroupLabel>
        </RadioGroupItem>
      ))}
    </RadioGroup>
  ),
  FormField: (
    <HStack align='start' gap={40}>
      <Field>
        <FieldLabel>Label</FieldLabel>
        {formGroup()}
      </Field>
      <Field>
        <FieldLabel>Label</FieldLabel>
        <RadioGroup variant='card' name='framework-card' defaultValue='svelte'>
          {['react', 'solid', 'vue', 'svelte'].map(value => (
            <RadioGroupItem key={value} value={value} disabled={value === 'vue'}>
              <RadioGroupIndicator />
              <RadioGroupLabel>{value}</RadioGroupLabel>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </Field>
    </HStack>
  ),
};

describe('Behavior', () => {
  it('has a pattern case for every story', () => {
    expect(Object.keys(patternCases).sort()).toEqual(Object.keys(labStories).sort());
  });

  for (const [name, story] of Object.entries(patternCases)) {
    it(`${name}: passes checkPattern radio-group`, async () => {
      const { container } = render(story);
      const groups = [...container.querySelectorAll('[role="radiogroup"]')];
      expect(groups.length).toBeGreaterThan(0);
      // The stories name their groups through Field (or not at all): name each one here.
      for (const group of groups) {
        group.setAttribute('aria-label', 'Framework');
        await checkPattern(group, 'radio-group', { act });
      }
    });
  }

  it('a named group whose checked radio is disabled has no tab stop, as the browser groups native radios (same in Ark)', async () => {
    const tree = (
      Group: typeof RadioGroup | typeof ArkRadioGroup,
      Item: typeof RadioGroupItem | typeof ArkRadio,
    ) => (
      <Group name='framework' defaultValue='vue' aria-label='Framework'>
        {['react', 'vue'].map(value => (
          <Item key={value} value={value} disabled={value === 'vue'}>
            {value}
          </Item>
        ))}
      </Group>
    );
    for (const [Group, Item] of [
      [RadioGroup, RadioGroupItem],
      [ArkRadioGroup, ArkRadio],
    ] as const) {
      const { container, unmount } = render(tree(Group, Item));
      const problems = await patternProblems(
        ofType(container.firstElementChild, Element, 'the group'),
        'radio-group',
        {
          act,
        },
      );
      expect(problems.join('\n')).toMatch(/has no tab stop/);
      unmount();
    }
  });

  it('selects a different option when clicked (data-state on the item)', async () => {
    render(defined(labStories.Basic, 'Basic'));
    const react = screen.getByTestId('radio-react');
    expect(react).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(react);
    expect(react).toHaveAttribute('data-state', 'checked');
    expect(checkedValues()).toEqual(['react']);
  });

  it('one tab stop on the checked radio; arrows check the next enabled one, skipping the disabled', async () => {
    const onValueChange = rs.fn();
    render(
      <RadioGroup name='framework' defaultValue='solid' onValueChange={onValueChange}>
        {['react', 'solid', 'vue', 'svelte'].map(value => (
          <RadioGroupItem key={value} value={value} disabled={value === 'vue'}>
            <RadioGroupLabel>{value}</RadioGroupLabel>
          </RadioGroupItem>
        ))}
      </RadioGroup>,
    );
    await userEvent.tab();
    expect(radio('solid')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('svelte')).toHaveFocus();
    expect(checkedValues()).toEqual(['svelte']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'svelte',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('react')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(radio('svelte')).toHaveFocus();
  });

  it('Home and End do nothing, as on Ark’s native radios', () => {
    const onValueChange = rs.fn();
    render(
      <RadioGroup name='framework' defaultValue='solid' onValueChange={onValueChange}>
        {['react', 'solid', 'svelte'].map(value => (
          <RadioGroupItem key={value} value={value}>
            <RadioGroupLabel>{value}</RadioGroupLabel>
          </RadioGroupItem>
        ))}
      </RadioGroup>,
    );
    act(() => radio('solid').focus());
    // user-event can't press Home/End in a radio (it moves a text caret): dispatch the keydown.
    fireEvent.keyDown(radio('solid'), { key: 'Home' });
    fireEvent.keyDown(radio('solid'), { key: 'End' });
    expect(radio('solid')).toHaveFocus();
    expect(checkedValues()).toEqual(['solid']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('labels the input with RadioGroupLabel and describes it with RadioGroupDescription', () => {
    render(defined(labStories.Basic, 'Basic'));
    expect(radio('React')).toHaveAccessibleDescription(terms);
  });

  it('onValueChange(value, details): controlled stays when ignored; cancel() vetoes', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(
      <RadioGroup name='a' value='x' onValueChange={onValueChange}>
        {['x', 'y'].map(value => (
          <RadioGroupItem key={value} value={value}>
            <RadioGroupLabel>{value}</RadioGroupLabel>
          </RadioGroupItem>
        ))}
      </RadioGroup>,
    );
    await userEvent.click(radio('y'));
    expect(onValueChange).toHaveBeenCalledWith(
      'y',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(checkedValues()).toEqual(['x']);
    unmount();
    render(
      <RadioGroup name='b' defaultValue='x' onValueChange={(_value, details) => details.cancel()}>
        {['x', 'y'].map(value => (
          <RadioGroupItem key={value} value={value}>
            <RadioGroupLabel>{value}</RadioGroupLabel>
          </RadioGroupItem>
        ))}
      </RadioGroup>,
    );
    await userEvent.click(radio('y'));
    expect(checkedValues()).toEqual(['x']);
  });

  it('a controlled group follows onValueChange={setValue}', async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <RadioGroup value={value} onValueChange={setValue}>
          {['x', 'y'].map(item => (
            <RadioGroupItem key={item} value={item} data-testid={`item-${item}`}>
              <RadioGroupIndicator />
              <RadioGroupLabel>{item}</RadioGroupLabel>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      );
    }
    render(<Controlled />);
    expect(checkedValues()).toEqual([]);
    await userEvent.click(radio('y'));
    expect(checkedValues()).toEqual(['y']);
    // The dot stays mounted; the indicator's state shows it.
    const states = ['x', 'y'].map(item =>
      screen.getByTestId(`item-${item}--indicator`).getAttribute('data-state'),
    );
    expect(states).toEqual(['unchecked', 'checked']);
  });

  it('disabled on the group disables every radio', () => {
    render(
      <RadioGroup disabled>
        <RadioGroupItem value='x'>
          <RadioGroupLabel>x</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    expect(radio('x')).toBeDisabled();
  });

  it('in a form: submits name=value of the checked radio, required is native, form.reset() restores the default', async () => {
    render(
      <form data-testid='form'>
        <RadioGroup name='framework' required>
          {['react', 'vue'].map(value => (
            <RadioGroupItem key={value} value={value}>
              <RadioGroupLabel>{value}</RadioGroupLabel>
            </RadioGroupItem>
          ))}
        </RadioGroup>
        <RadioGroup name='size' defaultValue='m'>
          {['s', 'm'].map(value => (
            <RadioGroupItem key={value} value={value}>
              <RadioGroupLabel>{value}</RadioGroupLabel>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    const data = () =>
      [...new FormData(form)].map(
        ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
      );
    expect(data()).toEqual(['size=m']);
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(radio('vue'));
    await userEvent.click(radio('s'));
    expect(data()).toEqual(['framework=vue', 'size=s']);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    await waitFor(() => expect(data()).toEqual(['size=m']));
  });

  it('readOnly and form match components/Radio (R213): marks, form, click and ArrowDown', async () => {
    const probe = async (ui: ReactElement) => {
      const { unmount } = render(ui);
      const group = screen.getByTestId('group');
      const marks = {
        root: ['aria-readonly', 'data-readonly', 'aria-disabled', 'data-disabled'].map(name =>
          group.getAttribute(name),
        ),
        items: ['a', 'b'].map(value => {
          const item = screen.getByTestId(value);
          const input = query(item, 'input', HTMLInputElement);
          return [
            item.getAttribute('data-readonly'),
            item.getAttribute('data-disabled'),
            input.getAttribute('form'),
            input.disabled,
            input.getAttribute('aria-readonly'),
          ];
        }),
      };
      await userEvent.click(screen.getByText('b'));
      await userEvent.keyboard('{ArrowDown}');
      const checked = ['a', 'b'].map(
        value => query(screen.getByTestId(value), 'input', HTMLInputElement).checked,
      );
      unmount();
      return { marks, checked };
    };
    const dsChange = rs.fn();
    const ds = await probe(
      <ArkRadioGroup
        readOnly
        form='f'
        defaultValue='a'
        onValueChange={dsChange}
        data-testid='group'
      >
        {['a', 'b'].map(value => (
          <ArkRadio key={value} value={value} data-testid={value}>
            <ArkRadioLabel>{value}</ArkRadioLabel>
          </ArkRadio>
        ))}
      </ArkRadioGroup>,
    );
    const labChange = rs.fn();
    const lab = await probe(
      <RadioGroup readOnly form='f' defaultValue='a' onValueChange={labChange} data-testid='group'>
        {['a', 'b'].map(value => (
          <RadioGroupItem key={value} value={value} data-testid={value}>
            <RadioGroupLabel>{value}</RadioGroupLabel>
          </RadioGroupItem>
        ))}
      </RadioGroup>,
    );
    expect(ds).toEqual({
      marks: {
        root: ['true', null, null, null],
        items: [
          ['', null, 'f', true, null],
          ['', null, 'f', true, null],
        ],
      },
      checked: [true, false],
    });
    expect(dsChange).not.toHaveBeenCalled();
    expect(labChange).not.toHaveBeenCalled();
    expect(lab).toEqual(ds);
  });

  it('inside a FieldSet with a legend: Field wraps the group; selection works', async () => {
    render(
      <FieldSet>
        <FieldLegend>Delivery</FieldLegend>
        <Field>
          <RadioGroup defaultValue='standard' aria-label='Delivery'>
            {['standard', 'express'].map(value => (
              <RadioGroupItem key={value} value={value}>
                <RadioGroupIndicator />
                <RadioGroupLabel>{value}</RadioGroupLabel>
              </RadioGroupItem>
            ))}
          </RadioGroup>
        </Field>
      </FieldSet>,
    );
    expect(screen.getByRole('group', { name: 'Delivery' }).tagName).toBe('FIELDSET');
    await userEvent.click(screen.getByText('express'));
    expect(checkedValues()).toEqual(['express']);
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: --indicator, --label, --description, --input; the group as --group', () => {
    render(
      <Field data-testid='field'>
        <RadioGroup>
          <RadioGroupItem value='a' data-testid='a'>
            <RadioGroupIndicator />
            <RadioGroupLabel>A</RadioGroupLabel>
            <RadioGroupDescription>About A</RadioGroupDescription>
          </RadioGroupItem>
        </RadioGroup>
      </Field>,
    );
    expect(screen.getByTestId('field--group')).toHaveAttribute('role', 'radiogroup');
    expect(screen.getByTestId('a').tagName).toBe('LABEL');
    expect(screen.getByTestId('a--indicator')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('a--label')).toHaveTextContent('A');
    expect(screen.getByTestId('a--description')).toHaveTextContent('About A');
    expect(screen.getByTestId('a--input')).toBe(radio('A'));
  });

  it('renders no derived test id without a root one', () => {
    const { container } = render(defined(labStories.Card, 'Card'));
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the input; className and style on the label; div props on the group', () => {
    const ref = createRef<HTMLInputElement>();
    const groupRef = createRef<HTMLDivElement>();
    render(
      <RadioGroup ref={groupRef} aria-label='Options' className='extra-group'>
        <RadioGroupItem
          value='a'
          ref={ref}
          id='a'
          className='extra'
          style={{ order: 1 }}
          data-testid='a'
        >
          <RadioGroupIndicator className='extra-indicator' />
          <RadioGroupLabel className='extra-label'>A</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>,
    );
    expect(ref.current).toBe(radio('A'));
    expect(radio('A')).toHaveAttribute('id', 'a');
    expect(screen.getByTestId('a')).toHaveClass('extra');
    expect(screen.getByTestId('a')).toHaveStyle({ order: '1' });
    expect(screen.getByTestId('a--indicator')).toHaveClass('extra-indicator');
    expect(screen.getByText('A')).toHaveClass('extra-label');
    expect(groupRef.current).toBe(screen.getByRole('radiogroup', { name: 'Options' }));
    expect(groupRef.current).toHaveClass('extra-group');
  });

  it('carries no Ark markup (data-scope, data-part)', () => {
    for (const story of Object.values(labStories)) {
      const { container, unmount } = render(story);
      expect(container.querySelectorAll('[data-scope^="radio"], [data-part^="item"]')).toHaveLength(
        0,
      );
      unmount();
    }
  });
});

describe('in a lab Field (R58, W4)', () => {
  const items = ['standard', 'express'].map(value => (
    <RadioGroupItem key={value} value={value}>
      <RadioGroupIndicator />
      <RadioGroupLabel>{value}</RadioGroupLabel>
    </RadioGroupItem>
  ));

  it('a RadioGroup in a div Field takes nothing; in a fieldset-mode Field it takes disabled and invalid', async () => {
    const { unmount } = render(
      <Lab.Field id='plan' disabled invalid required>
        <Lab.FieldLabel>Plan</Lab.FieldLabel>
        <RadioGroup data-testid='rg'>{items}</RadioGroup>
      </Lab.Field>,
    );
    // Named by the FieldLabel (Ark's own label id dangles), with the control id the label's `for` names.
    const group = await screen.findByRole('radiogroup', { name: 'Plan' });
    expect(group).toHaveAttribute('id', 'plan');
    for (const attr of ['aria-disabled', 'data-disabled', 'data-invalid', 'required', 'disabled']) {
      expect(group).not.toHaveAttribute(attr);
    }
    for (const input of screen.getAllByRole('radio')) {
      expect(input).toBeEnabled();
      expect(input).not.toHaveAttribute('aria-invalid');
    }
    unmount();

    render(
      <Lab.Field id='fs' disabled invalid>
        <Lab.FieldLegend>Delivery</Lab.FieldLegend>
        <CheckboxGroup />
        <RadioGroup data-testid='rg'>{items}</RadioGroup>
      </Lab.Field>,
    );
    const inFieldset = screen.getByTestId('rg');
    expect(inFieldset).toHaveAttribute('aria-labelledby', 'fieldset::fs::legend');
    expect(inFieldset).toHaveAttribute('aria-disabled', 'true');
    expect(inFieldset).toHaveAttribute('data-disabled', '');
    expect(inFieldset).toHaveAttribute('data-invalid', '');
    for (const input of screen.getAllByRole('radio')) {
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it("own disabled, invalid and aria-labelledby win over the fieldset's", () => {
    render(
      <Lab.Field id='fs' invalid>
        <Lab.FieldLegend>Delivery</Lab.FieldLegend>
        <CheckboxGroup />
        <span id='own'>Own</span>
        <RadioGroup data-testid='rg' invalid={false} aria-labelledby='own'>
          {items}
        </RadioGroup>
      </Lab.Field>,
    );
    expect(screen.getByTestId('rg')).toHaveAttribute('aria-labelledby', 'own');
    expect(screen.getByTestId('rg')).not.toHaveAttribute('data-invalid');
  });
});
