// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The patterns built from single controls: disclosure, accordion, switch,
// checkbox, slider and spinbutton. Each checks every control in the root, then presses
// its keys and presses them again to put the state back.
import {
  accessibleName,
  byId,
  checkedOf,
  hasBoolean,
  ids,
  isDisabledElement,
  isGone,
  isReadOnly,
  isRtl,
  roleOf,
  withRole,
} from './aria';
import { orientationOf, type PatternContext, requireName } from './patternContext';

// Every element in the root, itself included, with one of `roles`.
const controls = (context: PatternContext, roles: string[]) =>
  [context.root, ...withRole(context.root, roles)].filter(
    el => roles.includes(roleOf(el)) && !isGone(el),
  );

// Presses `key` on `el` and checks its state changed, then presses it until
// the state is back, up to `cycle` presses for a state with more than two values.
// A read-only control keeps its state instead.
async function checkToggles(
  context: PatternContext,
  el: Element,
  key: string,
  state: () => string,
  {
    name,
    source,
    cycle = 2,
    back = true,
  }: { name: string; source: string; cycle?: number; back?: boolean },
) {
  await context.focus(el);
  const before = state();
  await context.press(key);
  if (isReadOnly(el)) {
    if (state() !== before) {
      context.problem(
        el,
        `${key} changed ${name} from "${before}", but aria-readonly="true" says it can't change (ARIA: aria-readonly).`,
      );
    }
    return;
  }
  if (state() === before) {
    context.problem(el, `${key} should change ${name} from "${before}" (APG ${source}).`);
    return;
  }
  if (!back) return;
  for (let press = 1; press < cycle && state() !== before; press++) {
    await context.press(key);
  }
  // The APG leaves it to the page whether Space gives a checkbox its mixed state back.
  if (state() !== before && before !== 'mixed') {
    context.problem(el, `${key} again should change ${name} back to "${before}" (APG ${source}).`);
  }
}

/** Disclosure: named buttons with aria-expanded, which Enter and Space toggle. */
async function disclosure(context: PatternContext) {
  const buttons = [context.root, ...context.root.querySelectorAll('[aria-expanded]')].filter(
    el => el.hasAttribute('aria-expanded') && !isGone(el),
  );
  if (!buttons.length) {
    context.problem(
      context.root,
      "has no button with aria-expanded, so it isn't a disclosure (APG disclosure).",
    );
    return;
  }
  for (const button of buttons) {
    if (roleOf(button) !== 'button') {
      context.problem(button, "shows and hides content, so it's a button (APG disclosure).");
    }
    requireName(context, button, 'disclosure');
    if (!hasBoolean(button, 'aria-expanded')) {
      context.problem(
        button,
        `has aria-expanded "${button.getAttribute('aria-expanded')}"; it's "true" or "false" (APG disclosure).`,
      );
    }
  }
  const button = buttons.find(el => !isDisabledElement(el));
  if (!button) {
    return;
  }
  const expanded = () => button.getAttribute('aria-expanded') ?? '';
  for (const key of ['Enter', 'Space']) {
    await checkToggles(context, button, key, expanded, {
      name: 'aria-expanded',
      source: 'disclosure',
    });
  }
}

/** Accordion: header buttons in headings, with aria-expanded and aria-controls, which Enter and Space toggle. */
async function accordion(context: PatternContext) {
  const buttons = withRole(context.root, ['button']).filter(el => el.hasAttribute('aria-expanded'));
  if (!buttons.length) {
    context.problem(
      context.root,
      "has no header button with aria-expanded, so it isn't an accordion (APG accordion).",
    );
    return;
  }
  for (const button of buttons) {
    requireName(context, button, 'accordion');
    const heading = button.closest('h1, h2, h3, h4, h5, h6, [role=heading]');
    if (!heading || !context.root.contains(heading)) {
      context.problem(
        button,
        'sits in no heading; each header button is wrapped in an element with role heading (APG accordion).',
      );
    } else if (heading.getAttribute('role') === 'heading' && !heading.hasAttribute('aria-level')) {
      context.problem(heading, 'is a heading without aria-level (APG accordion).');
    }
    if (!hasBoolean(button, 'aria-expanded')) {
      context.problem(
        button,
        `has aria-expanded "${button.getAttribute('aria-expanded')}"; it's "true" or "false" (APG accordion).`,
      );
    }
    if (button.getAttribute('aria-expanded') !== 'true') {
      continue;
    }
    const panel = ids(button, 'aria-controls').map(id => byId(button, id))[0];
    if (!panel) {
      context.problem(button, 'is expanded but names no panel with aria-controls (APG accordion).');
    } else if (roleOf(panel) === 'region' && !ids(panel, 'aria-labelledby').length) {
      context.problem(
        panel,
        "is a region without aria-labelledby; it's labelled by its header button (APG accordion).",
      );
    }
  }
  // A collapsed header, whose Enter can always expand it.
  const button =
    buttons.find(el => el.getAttribute('aria-expanded') === 'false' && !isDisabledElement(el)) ??
    buttons.find(el => !isDisabledElement(el));
  if (!button) {
    return;
  }
  for (const key of ['Enter', 'Space']) {
    await checkAccordionKey(context, buttons, button, key);
  }
}

// Presses `key` on a header button and checks it toggled. Then puts every
// header back as it was, which a single-panel accordion may have changed too.
async function checkAccordionKey(
  context: PatternContext,
  buttons: Element[],
  button: Element,
  key: string,
) {
  const before = buttons.map(el => el.getAttribute('aria-expanded'));
  await context.focus(button);
  await context.press(key);
  if (button.getAttribute('aria-expanded') === before[buttons.indexOf(button)]) {
    context.problem(button, `${key} should toggle its panel, aria-expanded (APG accordion).`);
  }
  for (const [index, el] of buttons.entries()) {
    if (el.getAttribute('aria-expanded') === before[index] || isDisabledElement(el)) {
      continue;
    }
    await context.focus(el);
    await context.press('Enter');
  }
}

/** Switch: a name and aria-checked "true" or "false", which Space toggles. */
async function switchPattern(context: PatternContext) {
  const switches = controls(context, ['switch']);
  if (!switches.length) {
    context.problem(
      context.root,
      "has no element with role switch, so it isn't a switch (APG switch).",
    );
    return;
  }
  for (const control of switches) {
    requireName(context, control, 'switch');
    if (!['true', 'false'].includes(checkedOf(control))) {
      context.problem(
        control,
        `has no aria-checked; a switch is on, "true", or off, "false" (APG switch).`,
      );
    }
  }
  for (const control of switches.filter(el => !isDisabledElement(el))) {
    await checkToggles(context, control, 'Space', () => checkedOf(control), {
      name: 'aria-checked',
      source: 'switch',
    });
  }
}

/** Checkbox: a name and aria-checked "true", "false" or "mixed", which Space toggles. */
async function checkbox(context: PatternContext) {
  const boxes = controls(context, ['checkbox']);
  if (!boxes.length) {
    context.problem(
      context.root,
      "has no element with role checkbox, so it isn't a checkbox (APG checkbox).",
    );
    return;
  }
  for (const box of boxes) {
    requireName(context, box, 'checkbox');
    if (!['true', 'false', 'mixed'].includes(checkedOf(box))) {
      context.problem(
        box,
        `has no aria-checked; a checkbox is "true", "false" or "mixed" (APG checkbox).`,
      );
    }
  }
  // A mixed checkbox may come back to mixed in three presses, as in the APG's example.
  for (const box of boxes.filter(el => !isDisabledElement(el))) {
    await checkToggles(context, box, 'Space', () => checkedOf(box), {
      name: 'aria-checked',
      source: 'checkbox',
      cycle: 3,
    });
  }
}

/** Slider: a name and aria-valuenow, arrows that raise and lower it, and Home and End to its bounds. */
async function slider(context: PatternContext) {
  const sliders = controls(context, ['slider']);
  if (!sliders.length) {
    context.problem(
      context.root,
      "has no element with role slider, so it isn't a slider (APG slider).",
    );
    return;
  }
  for (const thumb of sliders) {
    if (!accessibleName(thumb)) {
      context.problem(
        thumb,
        'has no accessible name; each slider thumb has its own aria-label or aria-labelledby (APG slider).',
      );
    }
    if (!(thumb instanceof HTMLInputElement) && !thumb.hasAttribute('aria-valuenow')) {
      context.problem(thumb, 'has no aria-valuenow, the value a screen reader reads (APG slider).');
    }
    orientationOf(context, thumb);
  }
  for (const thumb of sliders.filter(el => !isDisabledElement(el))) {
    await checkSliderKeys(context, thumb);
  }
}

async function checkSliderKeys(context: PatternContext, thumb: Element) {
  const input = thumb instanceof HTMLInputElement ? thumb : undefined;
  const value = () => Number(thumb.getAttribute('aria-valuenow') ?? input?.value);
  const min = () => Number(thumb.getAttribute('aria-valuemin') ?? (input?.min || 0));
  const max = () => Number(thumb.getAttribute('aria-valuemax') ?? (input?.max || 100));
  const vertical = orientationOf(context, thumb) === 'vertical';
  const [increase, decrease] = vertical
    ? ['ArrowUp', 'ArrowDown']
    : isRtl(thumb)
      ? ['ArrowLeft', 'ArrowRight']
      : ['ArrowRight', 'ArrowLeft'];
  const expectChange = async (key: string, up: boolean) => {
    const before = value();
    await context.press(key);
    const after = value();
    if (up ? after > before : after < before) {
      return;
    }
    context.problem(
      thumb,
      `${key} should ${up ? 'raise' : 'lower'} the value from ${before}, but it's ${after} (APG slider).`,
    );
  };
  await context.focus(thumb);
  const start = value();
  if (isReadOnly(thumb)) {
    const key = start >= max() ? decrease : increase;
    await context.press(key);
    if (value() !== start) {
      context.problem(
        thumb,
        `${key} changed the value from ${start} to ${value()}, but aria-readonly="true" says it can't change (ARIA: aria-readonly).`,
      );
    }
    return;
  }
  // Up raises in either orientation. At the maximum, each pair lowers first.
  const pairs = vertical
    ? [[increase, decrease]]
    : [
        ['ArrowUp', 'ArrowDown'],
        [increase, decrease],
      ];
  for (const [up = '', down = ''] of pairs) {
    const atMax = value() >= max();
    await expectChange(atMax ? down : up, !atMax);
    await expectChange(atMax ? up : down, atMax);
  }
  await context.press('End');
  if (value() !== max()) {
    context.problem(
      thumb,
      `End should set the value to its maximum, ${max()}, but it's ${value()} (APG slider).`,
    );
  }
  await context.press('Home');
  if (value() !== min()) {
    context.problem(
      thumb,
      `Home should set the value to its minimum, ${min()}, but it's ${value()} (APG slider).`,
    );
  }
  // Back to where it started, from the nearer end, a page at a time, then a step at a time.
  if (max() - start < start - min()) {
    await context.press('End');
  }
  await pressToward(context, value, start, value() < start ? 'PageUp' : 'PageDown');
  await pressToward(context, value, start, value() < start ? increase : decrease);
}

/**
 * Window splitter: a focusable separator with a name, aria-valuenow, and aria-controls naming the
 * primary pane. Its arrows move it, Left and Right when it's vertical, Up and Down when it's
 * horizontal (the default). Home, End and Enter are optional: Home and End that move it go to its
 * bounds, and an Enter that collapses it restores it when pressed again.
 */
async function windowSplitter(context: PatternContext) {
  const splitters = controls(context, ['separator']);
  if (!splitters.length) {
    context.problem(
      context.root,
      "has no element with role separator, so it isn't a window splitter (APG window splitter).",
    );
    return;
  }
  for (const splitter of splitters) {
    requireName(context, splitter, 'window splitter');
    if (!splitter.hasAttribute('tabindex')) {
      context.problem(
        splitter,
        'takes no focus; a splitter is a tab stop, tabindex="0" (APG window splitter).',
      );
    }
    if (!splitter.hasAttribute('aria-valuenow')) {
      context.problem(
        splitter,
        "has no aria-valuenow, the primary pane's size a screen reader reads (APG window splitter).",
      );
    }
    if (!ids(splitter, 'aria-controls').length) {
      context.problem(splitter, 'names no primary pane with aria-controls (APG window splitter).');
    }
  }
  for (const splitter of splitters) {
    if (
      splitter.hasAttribute('tabindex') &&
      splitter.hasAttribute('aria-valuenow') &&
      !isDisabledElement(splitter)
    ) {
      await checkSplitterKeys(context, splitter);
    }
  }
}

async function checkSplitterKeys(context: PatternContext, splitter: Element) {
  const value = () => Number(splitter.getAttribute('aria-valuenow'));
  const bound = (name: string) =>
    splitter.hasAttribute(name) ? Number(splitter.getAttribute(name)) : undefined;
  const [one, other] =
    orientationOf(context, splitter) === 'vertical'
      ? ['ArrowLeft', 'ArrowRight']
      : ['ArrowUp', 'ArrowDown'];
  await context.focus(splitter);
  const start = value();
  // At a bound one arrow can't move it, so the other goes first.
  await context.press(one);
  let [first, second] = [one, other];
  if (value() === start) {
    await context.press(other);
    [first, second] = [other, one];
  }
  const moved = value() - start;
  if (!moved) {
    context.problem(
      splitter,
      `${one} and ${other} should move the splitter, aria-valuenow, but it stays ${start} (APG window splitter).`,
    );
    return;
  }
  const middle = value();
  await context.press(second);
  if (Math.sign(value() - middle) !== -Math.sign(moved)) {
    context.problem(
      splitter,
      `${second} should move the splitter back from ${middle}, but it's ${value()} (APG window splitter).`,
    );
  }
  for (const [key, name, side] of [
    ['End', 'aria-valuemax', 'maximum'],
    ['Home', 'aria-valuemin', 'minimum'],
  ] as const) {
    const before = value();
    const target = bound(name);
    await context.press(key);
    if (value() !== before && target !== undefined && value() !== target) {
      context.problem(
        splitter,
        `${key} should move the splitter to its ${side}, ${target}, but it's ${value()} (APG window splitter).`,
      );
    }
  }
  const raise = moved > 0 ? first : second;
  const lower = moved > 0 ? second : first;
  await pressToward(context, value, start, value() < start ? raise : lower);
  const before = value();
  await context.press('Enter');
  if (value() !== before) {
    await context.press('Enter');
    if (value() !== before) {
      context.problem(
        splitter,
        `Enter again should restore the splitter to ${before}, but it's ${value()} (APG window splitter).`,
      );
    }
  }
}

/**
 * Spinbutton: a name, aria-valuenow while it shows a value and within its bounds unless invalid,
 * ArrowUp and ArrowDown that raise and lower it, Home and End to the bounds it has, and steppers
 * that aren't Tab stops (every button in the root is taken for a stepper). A native `input type=number` is checked for its name only: the browser
 * steps it, and keys sent by a script don't.
 */
async function spinbutton(context: PatternContext) {
  const fields = controls(context, ['spinbutton']);
  if (!fields.length) {
    context.problem(
      context.root,
      "has no element with role spinbutton, so it isn't a spinbutton (APG spinbutton).",
    );
    return;
  }
  for (const button of withRole(context.root, ['button'])) {
    if (
      (button instanceof HTMLElement || button instanceof SVGElement) &&
      button.tabIndex >= 0 &&
      !isDisabledElement(button)
    ) {
      context.problem(
        button,
        'is a stepper in the Tab order; the spinbutton is the one Tab stop, so its buttons take tabindex="-1" (APG spinbutton).',
      );
    }
  }
  const scripted = fields.filter(el => !(el instanceof HTMLInputElement && el.type === 'number'));
  for (const field of fields) {
    requireName(context, field, 'spinbutton');
  }
  for (const field of scripted) {
    const text = (field instanceof HTMLInputElement ? field.value : field.textContent)?.trim();
    const number = (name: string) => Number(field.getAttribute(name) ?? Number.NaN);
    const [now = Number.NaN, min = Number.NaN, max = Number.NaN] = [
      'aria-valuenow',
      'aria-valuemin',
      'aria-valuemax',
    ].map(number);
    if (text && !field.hasAttribute('aria-valuenow')) {
      context.problem(
        field,
        `has the value "${text}" but no aria-valuenow, the value a screen reader reads (APG spinbutton).`,
      );
    }
    if (min > max) {
      context.problem(
        field,
        `has aria-valuemin ${min} above aria-valuemax ${max} (APG spinbutton).`,
      );
    }
    if ((now < min || now > max) && field.getAttribute('aria-invalid') !== 'true') {
      context.problem(
        field,
        `has aria-valuenow ${now}, which is outside aria-valuemin ${min} and aria-valuemax ${max}; out of range is aria-invalid="true" (APG spinbutton).`,
      );
    }
  }
  const readOnly = (el: Element) =>
    el.getAttribute('aria-readonly') === 'true' || (el instanceof HTMLInputElement && el.readOnly);
  for (const field of scripted.filter(el => !isDisabledElement(el) && !readOnly(el))) {
    await checkSpinKeys(context, field);
  }
}

async function checkSpinKeys(context: PatternContext, field: Element) {
  const value = () => Number(field.getAttribute('aria-valuenow') ?? Number.NaN);
  const bound = (name: string) =>
    field.hasAttribute(name) ? Number(field.getAttribute(name)) : undefined;
  const expectChange = async (key: string, up: boolean) => {
    const before = value();
    await context.press(key);
    const after = value();
    // From empty, a step gives the field a value.
    if (Number.isNaN(before) ? Number.isFinite(after) : up ? after > before : after < before) {
      return;
    }
    context.problem(
      field,
      `${key} should ${up ? 'raise' : 'lower'} the value from ${before}, but it's ${after} (APG spinbutton).`,
    );
  };
  await context.focus(field);
  const input = field instanceof HTMLInputElement ? field : undefined;
  const startText = input?.value;
  const start = value();
  const atMax = value() >= (bound('aria-valuemax') ?? Number.POSITIVE_INFINITY);
  await expectChange(atMax ? 'ArrowDown' : 'ArrowUp', !atMax);
  await expectChange(atMax ? 'ArrowUp' : 'ArrowDown', atMax);
  for (const [key, name, side] of [
    ['End', 'aria-valuemax', 'maximum'],
    ['Home', 'aria-valuemin', 'minimum'],
  ] as const) {
    const target = bound(name);
    if (target === undefined) continue;
    await context.press(key);
    if (value() !== target) {
      context.problem(
        field,
        `${key} should set the value to its ${side}, ${target}, but it's ${value()} (APG spinbutton).`,
      );
    }
  }
  // Back to where it started: an input by typing its text again, then Enter; else a step at a time.
  if (input && startText) {
    input.select();
    for (const char of startText) {
      await context.press(char === ' ' ? 'Space' : char);
    }
    await context.press('Enter');
  } else if (Number.isFinite(start)) {
    await pressToward(context, value, start, value() < start ? 'ArrowUp' : 'ArrowDown', 1000);
  }
}

// Presses `key` while it moves the value toward `target`, as many times as
// the first press's move fits in the distance.
async function pressToward(
  context: PatternContext,
  value: () => number,
  target: number,
  key: string,
  limit = Number.POSITIVE_INFINITY,
) {
  const below = value() < target;
  const distance = Math.abs(target - value());
  let presses = 1;
  for (let press = 0; press < presses && value() !== target; press++) {
    const before = value();
    await context.press(key);
    const moved = below ? value() - before : before - value();
    if (moved <= 0) {
      return;
    }
    // Fractional steps can divide to just under a whole number, like 0.3 / 0.1.
    if (!press) {
      presses = Math.min(limit, Math.floor(distance / moved + 1e-9));
    }
  }
}

export {
  accordion,
  checkbox,
  checkToggles,
  disclosure,
  slider,
  spinbutton,
  switchPattern,
  windowSplitter,
};
