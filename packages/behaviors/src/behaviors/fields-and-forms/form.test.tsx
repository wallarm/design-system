// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A disabled fieldset reaches a component through the page itself, and a form reset puts its
// default back. Ours: a select stands in for the button and the list controls' `setFormDisabled`
// and `reset` are a real fieldset and a real reset.
import { afterEach, expect, it, rs } from '@rstest/core';

import { createAgent } from '../../agent/agent';
import type { Primitive } from '../../kernel/definePrimitive';
import { checkboxGroup } from '../../primitives/checkbox/checkboxPrimitive';
import { combobox } from '../../primitives/combobox/comboboxPrimitive';
import { numberInput } from '../../primitives/numberInput/numberInputPrimitive';
import { radioGroup } from '../../primitives/radioGroup/radioGroupPrimitive';
import { select } from '../../primitives/select/selectPrimitive';
import { slider } from '../../primitives/slider/sliderPrimitive';
import { toggleGroup } from '../../primitives/toggleGroup/toggleGroupPrimitive';
import { mount } from '../../testing/mount';
import { byTestId, defined, ofType, query } from '../../tests/dom';
import {
  afterReset,
  hideOnLeave,
  onValidityChange,
  setComponentValidity,
  watchFieldsets,
} from './form';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
});

const settle = () => new Promise(resolve => setTimeout(resolve));
const items = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C' },
];
const mountIn = <O, S, A, Slots>(
  primitive: Primitive<O, S, A, Slots>,
  options: O,
  markup: string,
) => {
  const mounted = mount(primitive, options, markup);
  cleanups.push(mounted.unmount);
  return mounted;
};

// fieldset-live.test.ts

it('a trigger rendered as a span opens nothing while its fieldset is disabled, and opens once enabled', async () => {
  const mounted = mountIn(
    select,
    { items: () => items },
    '<fieldset disabled><root><trigger as="span" aria-label="Plan"></trigger><hidden-select as="select"></hidden-select></root></fieldset>',
  );
  const trigger = ofType(mounted.part('trigger'), HTMLElement, 'trigger');
  expect(trigger.hasAttribute('data-disabled')).toBe(true);
  trigger.click();
  expect(mounted.state.open).toBe(false);
  mounted.container.querySelector('fieldset')?.removeAttribute('disabled');
  await settle();
  expect(trigger.hasAttribute('data-disabled')).toBe(false);
  trigger.click();
  expect(mounted.state.open).toBe(true);
});

it('a control moved out of a disabled fieldset is enabled without binding again', async () => {
  const fieldset = document.body.appendChild(document.createElement('fieldset'));
  fieldset.disabled = true;
  const wrapper = fieldset.appendChild(document.createElement('div'));
  const el = wrapper.appendChild(document.createElement('span'));
  const heard = rs.fn();
  cleanups.push(watchFieldsets(el, heard));
  expect(heard.mock.calls).toEqual([[true]]);
  document.body.append(wrapper);
  await settle();
  expect(heard.mock.calls).toEqual([[true], [false]]);
});

it("an agent can't change a toggle group inside a disabled fieldset", async () => {
  const mounted = mountIn(
    toggleGroup,
    {},
    '<fieldset disabled><root aria-label="Format"><item value="bold">Bold</item></root></fieldset>',
  );
  await settle();
  const agent = createAgent();
  const seen = agent.snapshot().filter(entry => !entry.offPage);
  expect(seen).toHaveLength(1);
  const [group] = seen;
  expect(group).toMatchObject({ disabled: true, actions: [] });
  const outcome = await agent.act({
    steps: [{ ref: group?.ref ?? '', action: 'setValue', args: [['bold']] }],
  });
  expect(outcome).toMatchObject({ ok: false });
  expect(mounted.state.value).toBeNull();
});

// Ours: no native field inside to say it's disabled.
it("an agent can't change a slider inside a disabled fieldset", async () => {
  const mounted = mountIn(
    slider,
    { defaultValue: [20] },
    '<fieldset disabled><root><thumb index="0" aria-label="Volume"></thumb></root></fieldset>',
  );
  await settle();
  const agent = createAgent();
  const [entry] = agent.snapshot().filter(seen => !seen.offPage);
  expect(entry).toMatchObject({ disabled: true, actions: [] });
  const setValue = { steps: [{ ref: entry?.ref ?? '', action: 'setValue', args: [[60]] }] };
  expect(await agent.act(setValue)).toMatchObject({ ok: false });
  expect(mounted.state.value).toEqual([20]);
  mounted.container.querySelector('fieldset')?.removeAttribute('disabled');
  await settle();
  expect(await agent.act(setValue)).toMatchObject({ ok: true });
  expect(mounted.state.value).toEqual([60]);
});

// Ours: the fieldsets `closest` misses.
it('watches every fieldset around a control, and leaves one in the first legend enabled', async () => {
  document.body.innerHTML =
    '<fieldset><legend><i data-testid="legend"></i></legend><fieldset><b data-testid="inner"></b></fieldset></fieldset>';
  const outer = query(document, 'fieldset', HTMLFieldSetElement);
  const heard: string[] = [];
  for (const id of ['legend', 'inner']) {
    const el = byTestId(id, HTMLElement);
    cleanups.push(watchFieldsets(el, disabled => heard.push(`${id}:${disabled}`)));
  }
  outer.disabled = true;
  await settle();
  expect(heard).toEqual(['legend:false', 'inner:false', 'inner:true']);
  for (const cleanup of cleanups.splice(0)) cleanup();
  outer.disabled = false;
  await settle();
  expect(heard).toHaveLength(3);
});

const inFieldset = (markup: string) => `<fieldset disabled>${markup}</fieldset>`;

it.each([
  [
    'number input',
    () => mountIn(numberInput, {}, inFieldset('<root><input aria-label="Count"></input></root>')),
  ],
  [
    'slider',
    () =>
      mountIn(slider, {}, inFieldset('<root><thumb index="0" aria-label="Volume"></thumb></root>')),
  ],
  [
    'combobox',
    () =>
      mountIn(
        combobox,
        { items },
        inFieldset('<root><input as="input" aria-label="Plan"></input></root>'),
      ),
  ],
] as const)('a disabled fieldset disables a %s', async (_name, mountControl) => {
  const { container } = mountControl();
  const marked = () => container.querySelector('[data-disabled]') !== null;
  expect(marked()).toBe(true);
  container.querySelector('fieldset')?.removeAttribute('disabled');
  await settle();
  expect(marked()).toBe(false);
});

// The two helpers' own rules.

it('afterReset runs a task after the form reset its controls, unless the reset was canceled', async () => {
  document.body.innerHTML = '<form><input value="first"></form>';
  const form = query(document, 'form', HTMLFormElement);
  const input = query(form, 'input', HTMLInputElement);
  const heard: string[] = [];
  form.addEventListener('reset', event => afterReset(event, () => heard.push(input.value)));
  input.value = 'typed';
  form.reset();
  expect(heard).toEqual([]);
  await settle();
  expect(heard).toEqual(['first']);
  form.addEventListener('reset', event => event.preventDefault());
  form.reset();
  await settle();
  expect(heard).toEqual(['first']);
});

it('a canceled reset leaves a combobox as it is', async () => {
  const mounted = mountIn(
    combobox,
    { items, defaultValue: 'b' },
    '<form><root><input as="input" aria-label="Plan"></input></root></form>',
  );
  mounted.api.setValue('c');
  const form = query(mounted.container, 'form', HTMLFormElement);
  form.addEventListener('reset', event => event.preventDefault());
  form.reset();
  await settle();
  expect(mounted.state.value).toBe('c');
});

// reset-disabled.test.ts: a form reset reaches a disabled control too, as it does a native one.

it('a disabled select returns to its default on a form reset', async () => {
  const markup =
    '<root><trigger aria-label="Plan"></trigger><hidden-select as="select"></hidden-select></root>';
  for (const disable of ['fieldset', 'option']) {
    const mounted = mountIn(
      select,
      { items: () => items, defaultValue: [['b']] },
      `<form><fieldset>${markup}</fieldset></form>`,
    );
    mounted.api.setValue([['c']]);
    expect(mounted.state.value).toEqual([['c']]);
    if (disable === 'option') mounted.rerender({ disabled: true });
    else mounted.container.querySelector('fieldset')?.setAttribute('disabled', '');
    await settle();
    mounted.container.querySelector('form')?.reset();
    await settle();
    expect(mounted.state.value).toEqual([['b']]);
  }
});

it('a disabled combobox returns to its default on a form reset', async () => {
  for (const disable of ['fieldset', 'option']) {
    const mounted = mountIn(
      combobox,
      { items, defaultValue: 'b' },
      '<form><fieldset><root><input as="input" aria-label="Plan"></input></root></fieldset></form>',
    );
    mounted.api.setValue('c');
    expect(mounted.state.value).toBe('c');
    if (disable === 'option') mounted.rerender({ disabled: true });
    else mounted.container.querySelector('fieldset')?.setAttribute('disabled', '');
    await settle();
    expect(mounted.api.setValue('a')).toBe(false);
    mounted.container.querySelector('form')?.reset();
    await settle();
    expect(mounted.state.value).toBe('b');
  }
});

// controlled-reset.test.ts

const radios =
  '<root aria-label="Size"><item value="a"><item-input aria-label="A"></item-input></item><item value="b"><item-input aria-label="B"></item-input></item></root>';
type Controlled = { withDefault: boolean; onValueChange: () => void };
// Each control with a controlled value: the default it could return to, and how it mounts in a
// form holding its value, with that default or without.
const controls: Record<
  string,
  { fallback: unknown; mount: (controlled: Controlled) => { container: HTMLElement } }
> = {
  select: {
    fallback: [['b']],
    mount: ({ withDefault, onValueChange }) =>
      mountIn(
        select,
        {
          items: () => items,
          value: [['a']],
          ...(withDefault ? { defaultValue: [['b']] } : {}),
          onValueChange,
        },
        '<form><root><trigger aria-label="Plan"></trigger><hidden-select as="select"></hidden-select></root></form>',
      ),
  },
  combobox: {
    fallback: 'b',
    mount: ({ withDefault, onValueChange }) =>
      mountIn(
        combobox,
        { items, value: 'a', ...(withDefault ? { defaultValue: 'b' } : {}), onValueChange },
        '<form><root><input as="input" aria-label="Plan"></input></root></form>',
      ),
  },
  radioGroup: {
    fallback: 'b',
    mount: ({ withDefault, onValueChange }) =>
      mountIn(
        radioGroup,
        { value: 'a', ...(withDefault ? { defaultValue: 'b' } : {}), onValueChange },
        `<form>${radios}</form>`,
      ),
  },
  slider: {
    fallback: [60],
    mount: ({ withDefault, onValueChange }) =>
      mountIn(
        slider,
        { value: [30], ...(withDefault ? { defaultValue: [60] } : {}), onValueChange },
        '<form><root><thumb index="0" aria-label="Volume"></thumb></root></form>',
      ),
  },
  checkboxGroup: {
    fallback: ['b'],
    mount: ({ withDefault, onValueChange }) =>
      mountIn(
        checkboxGroup,
        { value: ['a'], ...(withDefault ? { defaultValue: ['b'] } : {}), onValueChange },
        '<form><root aria-label="Toppings"></root></form>',
      ),
  },
};
const resetControlled = async (name: string, withDefault: boolean) => {
  const { fallback, mount: mountControl } = defined(controls[name], name);
  const onValueChange = rs.fn();
  const mounted = mountControl({ withDefault, onValueChange });
  mounted.container.querySelector('form')?.reset();
  await settle();
  return { onValueChange, fallback };
};

it.each(Object.keys(controls))(
  'a controlled %s with no default keeps its value on a form reset',
  async name => {
    const { onValueChange } = await resetControlled(name, false);
    expect(onValueChange).not.toHaveBeenCalled();
  },
);

const returnsToDefault = async (name: string) => {
  const { onValueChange, fallback } = await resetControlled(name, true);
  expect(onValueChange.mock.calls[0]?.[0]).toEqual(fallback);
};

// R288: the DS twins go back to the first render's value, as Zag. A controlled combobox keeps its
// value: the kernel takes `value` or `defaultValue`, not both (WDS-B003).
it.skip.each(['select', 'combobox', 'radioGroup', 'slider', 'checkboxGroup'])(
  'a controlled %s with a default returns to it on a form reset',
  returnsToDefault,
);

// component-validity.test.ts

const input = () => document.createElement('input');

it("a component's message blocks the input until it clears it", () => {
  const el = input();
  setComponentValidity(el, 'Enter a valid date.');
  expect(el.validity.customError).toBe(true);
  expect(el.validationMessage).toBe('Enter a valid date.');
  setComponentValidity(el, '');
  expect(el.validity.valid).toBe(true);
});

it('clearing puts back the message the app had set', () => {
  const el = input();
  el.setCustomValidity('Taken by the server.');
  setComponentValidity(el, 'Enter a valid date.');
  expect(el.validationMessage).toBe('Enter a valid date.');
  setComponentValidity(el, '');
  expect(el.validationMessage).toBe('Taken by the server.');
});

it('a message the app sets while the component holds one stays when the component clears', () => {
  const el = input();
  setComponentValidity(el, 'Enter a valid date.');
  el.setCustomValidity('Taken by the server.');
  setComponentValidity(el, '');
  expect(el.validationMessage).toBe('Taken by the server.');
});

it('fields hear each change, and nothing when the message stays the same', () => {
  const el = input();
  const heard: HTMLElement[] = [];
  cleanups.push(onValidityChange(control => heard.push(control)));
  setComponentValidity(el, 'Enter a valid date.');
  setComponentValidity(el, 'Enter a valid date.');
  setComponentValidity(el, '');
  setComponentValidity(el, '');
  expect(heard).toEqual([el, el]);
});

it('clearing while the input is disabled leaves it valid once enabled', () => {
  const el = input();
  setComponentValidity(el, 'Enter a valid date.');
  el.disabled = true;
  setComponentValidity(el, '');
  el.disabled = false;
  expect(el.validity.valid).toBe(true);
});

it('a message the app had set comes back when the component clears while disabled', () => {
  const el = input();
  el.setCustomValidity('Taken by the server.');
  setComponentValidity(el, 'Enter a valid date.');
  el.disabled = true;
  setComponentValidity(el, '');
  el.disabled = false;
  expect(el.validationMessage).toBe('Taken by the server.');
});

// Ours: the password input's leave handling, on a plain input.

function shownPassword() {
  const form = document.createElement('form');
  const el = input();
  form.append(el);
  document.body.append(form);
  const hide = rs.fn();
  const stop = hideOnLeave(el, hide);
  cleanups.push(stop);
  return { form, el, hide, stop };
}

it('a shown password hides when its form submits', () => {
  const { form, el, hide } = shownPassword();
  // The page's own handler already finds a password field.
  let seen = '';
  form.addEventListener('submit', event => {
    event.preventDefault();
    seen = el.type;
  });
  form.requestSubmit();
  expect(seen).toBe('password');
  expect(hide).toHaveBeenCalledTimes(1);
});

it('a shown password hides after its form resets and when the page goes away', async () => {
  const { form, el, hide, stop } = shownPassword();
  form.reset();
  await settle();
  expect(el.type).toBe('password');
  expect(hide).toHaveBeenCalledTimes(1);
  el.type = 'text';
  window.dispatchEvent(new Event('pagehide'));
  expect(el.type).toBe('password');
  expect(hide).toHaveBeenCalledTimes(2);
  stop();
  window.dispatchEvent(new Event('pagehide'));
  expect(hide).toHaveBeenCalledTimes(2);
});

it("another form's submit leaves a shown password alone", () => {
  const { el, hide } = shownPassword();
  const other = document.createElement('form');
  other.addEventListener('submit', event => event.preventDefault());
  document.body.append(other);
  other.requestSubmit();
  expect(el.type).toBe('text');
  expect(hide).not.toHaveBeenCalled();
});
