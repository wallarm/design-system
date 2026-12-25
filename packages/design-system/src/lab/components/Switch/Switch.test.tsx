// Ported from components/Switch/Switch.test.tsx: all five scenarios, none dropped (none asserts Zag
// internals). Two follow the lab API on purpose (spec §5.6 rule 6): consumer data-* attributes land
// on the <input> (the interactive node), no longer on the <label>, so "forwards arbitrary data-* to
// the root element" asserts the input, and "does not strand data-analytics-id on the hidden
// <input>" becomes "lands data-analytics-id on the input, not on the label". The interaction and
// accessibility scenarios of Switch.e2e.ts are ported too (as jsdom tests). The rest pins the lab
// API, look parity with every components/Switch story, the pattern check and the form behavior.

import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { createRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { VStack } from '../../../components/Stack';
import {
  Switch as ArkSwitch,
  SwitchControl as ArkSwitchControl,
  SwitchLabel as ArkSwitchLabel,
} from '../../../components/Switch';
import * as ArkStories from '../../../components/Switch/Switch.stories';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/Tooltip';
import { Info } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Lab from '../Field';
import {
  Switch,
  type SwitchCheckedChangeDetails,
  type SwitchCheckedChangeReason,
  SwitchDescription,
  type SwitchDescriptionProps,
  SwitchIndicator,
  type SwitchIndicatorProps,
  SwitchLabel,
  type SwitchLabelProps,
  type SwitchProps,
} from './index';

describe('Attribute pass-through', () => {
  it('forwards arbitrary data-* to the input (the interactive node)', () => {
    render(
      <Switch data-testid='switch' data-analytics-id='TOGGLE_BETA'>
        Beta features
      </Switch>,
    );

    expect(screen.getByTestId('switch--input')).toHaveAttribute('data-analytics-id', 'TOGGLE_BETA');
    expect(screen.getByTestId('switch--input')).toBe(screen.getByRole('switch'));
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'settings', field: 'beta' });

    render(
      <Switch data-testid='switch' data-analytics-id='TOGGLE_BETA' data-analytics-props={payload}>
        Beta features
      </Switch>,
    );

    const input = screen.getByRole('switch');
    expect(input).toHaveAttribute('data-analytics-id', 'TOGGLE_BETA');
    expect(input).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not let {...rest} fight disabled defaults', () => {
    render(
      <Switch disabled data-testid='switch' data-analytics-id='X'>
        Beta features
      </Switch>,
    );

    expect(screen.getByRole('switch')).toHaveAttribute('data-analytics-id', 'X');
    expect(screen.getByRole('switch')).toBeDisabled();
    expect(screen.getByTestId('switch')).toHaveAttribute('data-disabled');
  });

  it('user clicks resolve to the data-analytics-id element via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <Switch data-testid='switch' data-analytics-id='TOGGLE_BETA'>
        Beta features
      </Switch>,
    );
    await userEvent.click(screen.getByTestId('switch'));

    expect(captured).toHaveBeenCalledWith('TOGGLE_BETA');
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('lands data-analytics-id on the input, not on the label', () => {
    render(
      <Switch data-testid='switch' data-analytics-id='TOGGLE_BETA'>
        Beta features
      </Switch>,
    );

    expect(screen.getByTestId('switch')).not.toHaveAttribute('data-analytics-id');
    expect(screen.getByRole('switch')).toHaveAttribute('data-analytics-id', 'TOGGLE_BETA');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<SwitchProps['checked'], boolean | undefined>,
      Equals<SwitchProps['defaultChecked'], boolean | undefined>,
      Equals<
        SwitchProps['onCheckedChange'],
        ((checked: boolean, details: SwitchCheckedChangeDetails) => void) | undefined
      >,
      Equals<SwitchCheckedChangeReason, 'press' | 'reset' | 'restore' | 'imperative'>,
      Equals<SwitchCheckedChangeDetails['reason'], SwitchCheckedChangeReason>,
      Equals<SwitchProps['value'], string | undefined>,
      Equals<SwitchProps['name'], string | undefined>,
      Equals<SwitchProps['disabled'], boolean | undefined>,
      Equals<SwitchProps['readOnly'], boolean | undefined>,
      Equals<SwitchProps['invalid'], boolean | undefined>,
      Equals<SwitchProps['required'], boolean | undefined>,
      Equals<SwitchProps['ref'], Ref<HTMLInputElement> | undefined>,
      Equals<SwitchProps['className'], string | undefined>,
      Equals<SwitchProps['style'], CSSProperties | undefined>,
      Equals<SwitchProps['children'], ReactNode>,
      Equals<SwitchProps['data-testid'], string | undefined>,
      Equals<
        'onChange' | 'type' | 'role' | 'a11yMode' extends keyof SwitchProps ? true : false,
        false
      >,
      Equals<SwitchIndicatorProps['variant'], 'default' | 'icons' | undefined>,
      Equals<SwitchIndicatorProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<SwitchIndicatorProps['data-testid'], string | undefined>,
      Equals<SwitchLabelProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<SwitchLabelProps['asChild'], boolean | undefined>,
      Equals<SwitchDescriptionProps['ref'], Ref<HTMLParagraphElement> | undefined>,
      Equals<SwitchDescriptionProps['asChild'], boolean | undefined>,
      Equals<SwitchDescriptionProps['className'], string | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('switch-api: the unkeyed details name is gone', () => {
    // SwitchChangeDetails → SwitchCheckedChangeDetails: the index names every export, not it.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bSwitchChangeDetails\b/,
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
const MULTIPLE = [
  ['Email', 'Receive email notifications about important updates.', false],
  ['Push', 'Get push notifications on your mobile device.', true],
  ['SMS', 'Receive SMS notifications for critical alerts.', false],
] as const;

/** The lab version of every components/Switch story, through the lab API. */
const labStories: Record<string, ReactElement> = {
  Basic: (
    <Switch data-testid='switch'>
      <SwitchIndicator />
      <SwitchLabel>Enable notifications </SwitchLabel>
    </Switch>
  ),
  Checked: (
    <Switch checked>
      <SwitchIndicator />
      <SwitchLabel>Enable notifications</SwitchLabel>
    </Switch>
  ),
  Disabled: (
    <VStack>
      <Switch disabled>
        <SwitchIndicator />
        <SwitchLabel>Enable notifications</SwitchLabel>
      </Switch>
      <Switch checked disabled>
        <SwitchIndicator />
        <SwitchLabel>Enable notifications</SwitchLabel>
      </Switch>
    </VStack>
  ),
  WithDescription: (
    <Switch>
      <SwitchIndicator />
      <SwitchLabel>Enable notifications</SwitchLabel>
      <SwitchDescription>Receive notifications about updates and new features.</SwitchDescription>
    </Switch>
  ),
  Multiple: (
    <VStack align='start'>
      {MULTIPLE.map(([channel, description, checked]) => (
        <Switch key={channel} checked={checked || undefined}>
          <SwitchIndicator />
          <SwitchLabel>
            {channel} notifications {tooltip}
          </SwitchLabel>
          <SwitchDescription>{description}</SwitchDescription>
        </Switch>
      ))}
    </VStack>
  ),
  AccessibilityMode: (
    <VStack>
      <Switch>
        <SwitchIndicator variant='icons' />
        <SwitchLabel>Enable notifications</SwitchLabel>
      </Switch>
      <Switch checked>
        <SwitchIndicator variant='icons' />
        <SwitchLabel>Enable notifications</SwitchLabel>
      </Switch>
    </VStack>
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);
const lab = (name: string) => defined(labStories[name], `lab story ${name}`);

// The input is the control in both; Ark's carries no data-scope/data-part, the lab's a data-slot.
const IGNORE = { ignoreSlots: ['switch-input'] };

// lookParity sees slotted elements only; the a11y icons have no data-slot, so every element inside
// each switch's track is compared here too.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  const looks = [
    // oxlint-disable-next-line wds/no-data-slot-locator -- every track of the lab and Ark stories, which render no test ids; the slot and part are what both share
    ...container.querySelectorAll('[data-slot="switch-control"], [data-part="control"]'),
  ].map(track =>
    [...track.querySelectorAll('*')]
      .map(el => `${el.tagName} ${[...el.classList].sort().join(' ')}`)
      .join(' | '),
  );
  unmount();
  return looks;
};

describe('Look parity with components/Switch', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      expect(await lookParity(lab(name), <ArkStory />, IGNORE)).toBe('');
    });
    it(`${name}: every element inside each track has the Ark classes`, () => {
      const looks = inner(lab(name));
      expect(looks.length).toBeGreaterThan(0);
      expect(looks).toEqual(inner(<ArkStory />));
    });
  }

  // lookParity can't interact: compare the track's state attributes after the same steps.
  const trackAttrs = ['data-state', 'data-hover', 'data-active', 'data-focus-visible'];
  const steps = async (tree: ReactElement) => {
    const { container, unmount } = render(tree);
    const track = () =>
      // oxlint-disable-next-line wds/no-data-slot-locator -- the same steps run on the Ark tree, which has no test ids; the slot and part are what both share
      container.querySelector('[data-slot="switch-control"], [data-part="control"]');
    const snap = () => trackAttrs.map(attr => `${attr}=${track()?.getAttribute(attr)}`).join(' ');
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
      const { activeElement } = document;
      if (activeElement instanceof HTMLElement) activeElement.blur();
    });
    await userEvent.tab();
    seen.push(snap());
    await userEvent.keyboard(' ');
    seen.push(snap());
    unmount();
    return seen;
  };

  it('hover, press, click and keyboard focus put the same state attributes on the track as Ark', async () => {
    const lab = await steps(
      <Switch>
        <SwitchIndicator />
        <SwitchLabel>Wi-Fi</SwitchLabel>
      </Switch>,
    );
    const ark = await steps(
      <ArkSwitch>
        <ArkSwitchControl />
        <ArkSwitchLabel>Wi-Fi</ArkSwitchLabel>
      </ArkSwitch>,
    );
    expect(lab).toEqual(ark);
    expect(lab[3]).toMatch(/data-focus-visible=(?!null)/);
  });
});

const control = (name: string | RegExp = 'Wi-Fi') =>
  ofType(screen.getByRole('switch', { name }), HTMLInputElement);

// Checked and the checked ones in Disabled/Multiple/AccessibilityMode are read-only (controlled,
// no handler): Space can't change them, so the pattern runs on uncontrolled defaults.
const patternCases: Record<string, ReactElement> = {
  ...labStories,
  Checked: (
    <Switch defaultChecked>
      <SwitchIndicator />
      <SwitchLabel>Enable notifications</SwitchLabel>
    </Switch>
  ),
  Multiple: (
    <VStack align='start'>
      {MULTIPLE.map(([channel, description, checked]) => (
        <Switch key={channel} defaultChecked={checked}>
          <SwitchIndicator />
          <SwitchLabel>{channel} notifications</SwitchLabel>
          <SwitchDescription>{description}</SwitchDescription>
        </Switch>
      ))}
    </VStack>
  ),
  AccessibilityMode: (
    <VStack>
      {[false, true].map(checked => (
        <Switch key={String(checked)} defaultChecked={checked}>
          <SwitchIndicator variant='icons' />
          <SwitchLabel>Enable notifications</SwitchLabel>
        </Switch>
      ))}
    </VStack>
  ),
};

describe('Behavior', () => {
  for (const [name, story] of Object.entries(patternCases)) {
    it(`${name}: passes checkPattern switch`, async () => {
      const { container } = render(story);
      await checkPattern(ofType(container.firstElementChild, Element), 'switch', { act });
    });
  }

  it('the input is a native checkbox with role switch', () => {
    render(lab('Basic'));
    const input = ofType(screen.getByTestId('switch--input'), HTMLInputElement);
    expect(input.type).toBe('checkbox');
    expect(input).toHaveAttribute('role', 'switch');
    expect(input).toHaveAccessibleName('Enable notifications');
  });

  it('Checked stays as given: controlled without a handler', async () => {
    render(lab('Checked'));
    await userEvent.click(control(/Enable/));
    expect(control(/Enable/)).toBeChecked();
  });

  it('toggles on when clicked, off when clicked again (data-state on the label)', async () => {
    render(lab('Basic'));
    const switchEl = screen.getByTestId('switch');
    expect(switchEl).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(switchEl);
    expect(switchEl).toHaveAttribute('data-state', 'checked');
    await userEvent.click(switchEl);
    expect(switchEl).toHaveAttribute('data-state', 'unchecked');
  });

  it('is toggleable via keyboard Space key after Tab', async () => {
    render(lab('Basic'));
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(screen.getByTestId('switch')).toHaveAttribute('data-state', 'checked');
  });

  it('disabled: no toggle on click', async () => {
    const onCheckedChange = rs.fn();
    render(
      <Switch disabled onCheckedChange={onCheckedChange}>
        <SwitchIndicator />
        <SwitchLabel>Wi-Fi</SwitchLabel>
      </Switch>,
    );
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control()).not.toBeChecked();
  });

  it('labels the input with SwitchLabel and describes it with SwitchDescription', () => {
    render(lab('WithDescription'));
    expect(screen.getByRole('switch')).toHaveAccessibleName('Enable notifications');
    expect(screen.getByRole('switch')).toHaveAccessibleDescription(
      'Receive notifications about updates and new features.',
    );
  });

  it('onCheckedChange(checked, details): onCheckedChange={setState} works; cancel() vetoes', async () => {
    function Controlled() {
      const [checked, setChecked] = useState(false);
      return (
        <Switch checked={checked} onCheckedChange={setChecked}>
          <SwitchLabel>Wi-Fi</SwitchLabel>
        </Switch>
      );
    }
    const { unmount } = render(<Controlled />);
    await userEvent.click(control());
    expect(control()).toBeChecked();
    unmount();
    const onCheckedChange = rs.fn((_checked: boolean, details: SwitchCheckedChangeDetails) =>
      details.cancel(),
    );
    render(
      <Switch defaultChecked onCheckedChange={onCheckedChange}>
        <SwitchLabel>Wi-Fi</SwitchLabel>
      </Switch>,
    );
    await userEvent.click(control());
    expect(onCheckedChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'press' }),
    );
    expect(control()).toBeChecked();
  });

  it('variant="icons" keeps the cross and the tick mounted and cross-fades them by state', async () => {
    render(
      <Switch data-testid='s'>
        <SwitchIndicator variant='icons' />
        <SwitchLabel>Wi-Fi</SwitchLabel>
      </Switch>,
    );
    const track = screen.getByTestId('s--control');
    const icons = Array.from(track.querySelectorAll('svg'));
    expect(icons).toHaveLength(2);
    icons.forEach(icon => expect(icon).toHaveAttribute('aria-hidden', 'true'));
    expect(track).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(control());
    expect(track).toHaveAttribute('data-state', 'checked');
    icons.forEach((icon, index) => expect(track.querySelectorAll('svg')[index]).toBe(icon));
  });

  it('in a form: submits name=value only while on, form.reset() restores the default', async () => {
    render(
      <form data-testid='form'>
        <Switch name='wifi' required>
          <SwitchLabel>Wi-Fi</SwitchLabel>
        </Switch>
        <Switch name='bt' value='yes' defaultChecked>
          <SwitchLabel>Bluetooth</SwitchLabel>
        </Switch>
      </form>,
    );
    const form = ofType(screen.getByTestId('form'), HTMLFormElement);
    const data = () =>
      [...new FormData(form)].map(
        ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
      );
    expect(form.checkValidity()).toBe(false);
    expect(data()).toEqual(['bt=yes']);
    await userEvent.click(control('Wi-Fi'));
    await userEvent.click(control('Bluetooth'));
    expect(data()).toEqual(['wifi=on']);
    expect(form.checkValidity()).toBe(true);
    act(() => form.reset());
    await waitFor(() => expect(data()).toEqual(['bt=yes']));
    expect(control('Wi-Fi')).not.toBeChecked();
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: --control, --label, --description, --input', () => {
    render(
      <Switch data-testid='s'>
        <SwitchIndicator />
        <SwitchLabel>Wi-Fi</SwitchLabel>
        <SwitchDescription>Known networks</SwitchDescription>
      </Switch>,
    );
    expect(screen.getByTestId('s').tagName).toBe('LABEL');
    expect(screen.getByTestId('s--control')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('s--label')).toHaveTextContent('Wi-Fi');
    expect(screen.getByTestId('s--description')).toHaveTextContent('Known networks');
    expect(screen.getByTestId('s--input')).toBe(control());
  });

  it('renders no derived test id without a root one', () => {
    const { container } = render(lab('WithDescription'));
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the input; className and style on the label; span props on the indicator', () => {
    const ref = createRef<HTMLInputElement>();
    const trackRef = createRef<HTMLSpanElement>();
    render(
      <Switch ref={ref} id='wifi' className='extra' style={{ order: 1 }} data-testid='s'>
        <SwitchIndicator ref={trackRef} className='extra-track' />
        <SwitchLabel className='extra-label'>Wi-Fi</SwitchLabel>
        <SwitchDescription className='extra-description'>Known</SwitchDescription>
      </Switch>,
    );
    expect(ref.current).toBe(control());
    expect(control()).toHaveAttribute('id', 'wifi');
    expect(screen.getByTestId('s')).toHaveClass('extra');
    expect(screen.getByTestId('s')).toHaveStyle({ order: '1' });
    expect(trackRef.current).toBe(screen.getByTestId('s--control'));
    expect(trackRef.current).toHaveClass('extra-track');
    expect(screen.getByText('Wi-Fi')).toHaveClass('extra-label');
    expect(screen.getByText('Known')).toHaveClass('extra-description');
  });

  it('carries no Ark markup (data-scope, data-part)', () => {
    for (const story of Object.values(labStories)) {
      const { container, unmount } = render(story);
      expect(container.querySelectorAll('[data-scope="switch"]')).toHaveLength(0);
      unmount();
    }
  });
});

describe('in a lab Field (R66)', () => {
  it('clicking the FieldLabel toggles the Switch', async () => {
    render(
      <Lab.Field id='wifi'>
        <Lab.FieldLabel>Wi-Fi</Lab.FieldLabel>
        <Switch>
          <SwitchIndicator />
        </Switch>
      </Lab.Field>,
    );
    const input = await screen.findByRole('switch', { name: 'Wi-Fi' });
    expect(input).toHaveAttribute('id', 'wifi');
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(input).toBeChecked();
  });

  it('Switch in a Field is described by FieldDescription and takes its state, own props first', async () => {
    const { rerender } = render(
      <Lab.Field id='wifi' invalid required readOnly>
        <Lab.FieldLabel>Wi-Fi</Lab.FieldLabel>
        <Switch data-testid='sw' />
        <Lab.FieldDescription>Uses data</Lab.FieldDescription>
      </Lab.Field>,
    );
    const input = await screen.findByRole('switch', { name: 'Wi-Fi' });
    expect(input).toHaveAttribute('aria-describedby', 'field::wifi::helper-text');
    expect(input).toHaveAccessibleDescription('Uses data');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(screen.getByTestId('sw')).toHaveAttribute('data-readonly', '');
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(input).not.toBeChecked();
    rerender(
      <Lab.Field id='wifi' invalid required readOnly>
        <Lab.FieldLabel>Wi-Fi</Lab.FieldLabel>
        <Switch data-testid='sw' readOnly={false} required={false} />
      </Lab.Field>,
    );
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toBeRequired();
    await userEvent.click(screen.getByText('Wi-Fi'));
    expect(input).toBeChecked();
  });
});
