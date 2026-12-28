// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An agent's step gets only a value of the shape a person could give, and nothing into a field a
// person can't type in. Ours: React parts stand in for `bind`, a `useNativeField` input stands in
// for the Input, Textarea and password input, and a component's state is read back through
// `snapshot` or its callbacks. Left out: the segmented control (we have none), a token input and a
// list option that parses its own text (our schema holds kinds only, R249), and the required half
// of the read-only case (a native field has no `required` state).
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { cleanup, render } from '@testing-library/react';

import { watchers } from '../kernel/watchers';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as RadioGroup from '../react/parts/radioGroup/RadioGroup';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import * as Tree from '../react/parts/tree/Tree';
import { useNativeField } from '../react/useNativeField';
import { ofType } from '../tests/dom';
import { type Agent, createAgent } from './index';
import { offPage } from './registry';

const savedChange = watchers.change;
afterEach(() => {
  watchers.change = savedChange;
  cleanup();
  offPage.clear();
});

const stateOf = (agent: Agent, label: string) =>
  agent.snapshot().find(component => component.label === label && !component.offPage);

function Note({
  tag,
  readOnly,
  ariaReadOnly,
  maxLength,
}: {
  tag: 'input' | 'textarea';
  readOnly?: boolean;
  ariaReadOnly?: boolean;
  maxLength?: number;
}) {
  const ref = useNativeField();
  const props = {
    'aria-label': 'Note',
    'aria-readonly': ariaReadOnly || undefined,
    'data-testid': 'note',
    defaultValue: 'Kept',
    maxLength,
    readOnly,
  };
  return tag === 'input' ? <input ref={ref} {...props} /> : <textarea ref={ref} {...props} />;
}

function Photo() {
  return <input type='file' aria-label='Photo' data-testid='photo' ref={useNativeField()} />;
}

function Volume({
  defaultValue,
  onValueChange,
}: {
  defaultValue: number[];
  onValueChange?: () => void;
}) {
  return (
    <Slider.Root min={0} max={100} defaultValue={defaultValue} onValueChange={onValueChange}>
      <Slider.Control>
        {defaultValue.map((thumb, index) => (
          <Slider.Thumb key={`${thumb}`} index={index} aria-label='Volume' />
        ))}
      </Slider.Control>
    </Slider.Root>
  );
}

function View({ values }: { values: [string, string][] }) {
  return (
    <RadioGroup.Root aria-label='View' defaultValue='list'>
      {values.map(([value, text]) => (
        <RadioGroup.Item key={value} value={value}>
          <RadioGroup.ItemControl value={value} data-testid={`radio-${value || 'any'}`} />
          <RadioGroup.ItemText value={value}>{text}</RadioGroup.ItemText>
          <RadioGroup.ItemInput value={value} />
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

// The text a Note holds, in its input or its textarea.
const noteText = (field: HTMLElement) => {
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) return field.value;
  throw new Error(`Expected the note to be a text field, got ${field.tagName}`);
};

const setValue = (agent: Agent, ref: string, value: unknown) =>
  agent.act({ steps: [{ ref, action: 'setValue', args: [value] }] });

describe('read-only fields', () => {
  it.each([
    ['input', 'readOnly'],
    ['textarea', 'readOnly'],
    ['input', 'aria-readonly'],
    ['textarea', 'aria-readonly'],
  ] as const)('a read-only %s (%s) takes no actions', async (tag, how) => {
    const agent = createAgent();
    const view = render(
      <Note tag={tag} readOnly={how === 'readOnly'} ariaReadOnly={how === 'aria-readonly'} />,
    );
    expect(stateOf(agent, 'Note')).toMatchObject({ disabled: true, actions: [] });
    const outcome = await setValue(agent, 'Note', 'Changed');
    expect(outcome.error?.message).toContain('takes no setValue now');
    expect(noteText(view.getByTestId('note'))).toBe('Kept');
  });

  it("an agent still types in an Input that isn't read-only", async () => {
    const agent = createAgent();
    const view = render(<Note tag='input' />);
    const outcome = await setValue(agent, 'Note', 'Changed');
    expect(outcome.ok).toBe(true);
    expect(noteText(view.getByTestId('note'))).toBe('Changed');
  });
});

describe('text fields', () => {
  // Upstream's number-as-text case is `agentPlaces.test.tsx` / `a number is text to a field that holds text`.
  it.each([[null], [{ a: 1 }], [['a', 'b']], [true]])('a text field refuses %j', async value => {
    const agent = createAgent();
    const view = render(<Note tag='input' />);
    const outcome = await setValue(agent, 'Note', value);
    expect(outcome.error?.message).toMatch(/^setValue on Note \(c\d+\) takes text, not .+\.$/);
    expect(noteText(view.getByTestId('note'))).toBe('Kept');
  });

  it.each(['input', 'textarea'] as const)(
    'a %s takes only text that fits its maxlength',
    async tag => {
      const agent = createAgent();
      const view = render(<Note tag={tag} maxLength={5} />);
      const outcome = await setValue(agent, 'Note', 'Too long');
      expect(outcome.error?.message).toMatch(
        /^setValue on Note \(c\d+\) takes at most 5 characters, not 8\.$/,
      );
      expect(noteText(view.getByTestId('note'))).toBe('Kept');
      expect((await setValue(agent, 'Note', 'Short')).ok).toBe(true);
      expect(noteText(view.getByTestId('note'))).toBe('Short');
    },
  );
  // Upstream's `a file input takes no text` (core agent.test.ts, 1b357fa7). Ours: the bridge turns
  // the step down before the primitive with its own message.
  it('a file input takes no text, so a set fails and its value stays as it was', async () => {
    const agent = createAgent();
    const change = rs.fn();
    watchers.change = change;
    const view = render(<Photo />);
    const outcome = await setValue(agent, 'Photo', 'photo.png');
    expect(outcome).toMatchObject({
      ok: false,
      error: {
        step: 0,
        message: expect.stringContaining("takes files, and a step's text isn't one"),
      },
    });
    const photo = stateOf(agent, 'Photo');
    expect(outcome.values[`${photo?.ref} Photo`]).toBe('');
    expect(photo?.value).toBe('');
    expect(ofType(view.getByTestId('photo'), HTMLInputElement).value).toBe('');
    expect(change).not.toHaveBeenCalled();
  });
});

describe('numbers', () => {
  it('a number field refuses text with grouped digits, which would read as the first group', async () => {
    const agent = createAgent();
    render(
      <NumberInput.Root defaultValue={10}>
        <NumberInput.Input aria-label='Price' />
      </NumberInput.Root>,
    );
    for (const text of ['1,499.5', '1 499', '1.499,5']) {
      const outcome = await setValue(agent, 'Price', text);
      expect(outcome.error?.message).toMatch(/takes a number/);
    }
    expect(stateOf(agent, 'Price')?.value).toBe(10);
    await setValue(agent, 'Price', '1499');
    expect(stateOf(agent, 'Price')?.value).toBe(1499);
  });

  it.each([[{}], [true], [[]], [Number.NaN]])(
    'a single slider refuses %j and changes nothing',
    async value => {
      const agent = createAgent();
      const onValueChange = rs.fn();
      render(<Volume defaultValue={[50]} onValueChange={onValueChange} />);
      const outcome = await setValue(agent, 'Volume', value);
      expect(outcome.ok).toBe(false);
      expect(outcome.error?.message).toMatch(/^setValue on Volume \(c\d+\) takes a number\.$/);
      expect(onValueChange).not.toHaveBeenCalled();
      // Ours: a slider's value is its thumbs' values.
      expect(stateOf(agent, 'Volume')?.value).toEqual([50]);
    },
  );

  it.each([[{}], [true], [[]]])('a number field refuses %j and changes nothing', async value => {
    const agent = createAgent();
    render(
      <NumberInput.Root defaultValue={10}>
        <NumberInput.Input aria-label='Price' />
      </NumberInput.Root>,
    );
    const outcome = await setValue(agent, 'Price', value);
    expect(outcome.error?.message).toMatch(/^setValue on Price \(c\d+\) takes a number\.$/);
    expect(stateOf(agent, 'Price')?.value).toBe(10);
  });

  it.each([
    ['text', ['a', 'b']],
    ['one number', [3]],
    ['one number alone', 3],
    ['three numbers', [1, 3, 5]],
  ])('a range slider refuses %s and keeps its thumbs', async (_, value) => {
    const agent = createAgent();
    render(<Volume defaultValue={[2, 6]} />);
    const result = await setValue(agent, 'Volume', value);
    expect(result.error?.message).toMatch(
      /^setValue on Volume \(c\d+\) takes a list of 2 numbers, one for each thumb\.$/,
    );
    expect(stateOf(agent, 'Volume')?.value).toEqual([2, 6]);
  });
});

describe('one value or a list', () => {
  const list: [string, string][] = [
    ['list', 'List'],
    ['grid', 'Grid'],
  ];
  // Ours: a radio's control says whether it's checked in `data-state`.
  const checked = (view: ReturnType<typeof render>, values: string[]) =>
    values.map(value =>
      String(view.getByTestId(`radio-${value || 'any'}`).getAttribute('data-state') === 'checked'),
    );

  it.each([[['grid']], ['']] as const)(
    "an agent's setValue refuses %j on a radio group",
    async value => {
      const agent = createAgent();
      const view = render(<View values={list} />);
      const outcome = await setValue(agent, 'View', value);
      expect(outcome.ok).toBe(false);
      expect(checked(view, ['list', 'grid'])).toEqual(['true', 'false']);
    },
  );

  it('a list for a radio group says it takes one item', async () => {
    const agent = createAgent();
    render(<View values={list} />);
    const outcome = await setValue(agent, 'View', ['grid']);
    expect(outcome.error?.message).toMatch(
      /^setValue on View \(c\d+\) takes one item, not a list\.$/,
    );
  });

  it("an agent's setValue on a radio group still takes a value or a label", async () => {
    for (const value of ['grid', 'Grid']) {
      const agent = createAgent();
      const view = render(<View values={list} />);
      expect((await setValue(agent, 'View', value)).ok).toBe(true);
      expect(checked(view, ['list', 'grid'])).toEqual(['false', 'true']);
      cleanup();
      offPage.clear();
    }
  });

  it('an agent\'s setValue on a radio group takes "" when an item has it', async () => {
    const agent = createAgent();
    const view = render(
      <View
        values={[
          ['list', 'List'],
          ['', 'Any'],
        ]}
      />,
    );
    expect((await setValue(agent, 'View', '')).ok).toBe(true);
    expect(checked(view, ['list', ''])).toEqual(['false', 'true']);
  });

  it("setValue takes one value or label for a list, like a multiple select's", async () => {
    const agent = createAgent();
    const items = () => [
      { value: 'theo', label: 'Theo Laurent' },
      { value: 'ana', label: 'Ana Ruiz' },
    ];
    render(
      <Select.Root items={items} multiple>
        <Select.Trigger aria-label='Watchers' />
        <Select.Positioner>
          <Select.Content />
        </Select.Positioner>
      </Select.Root>,
    );
    for (const [text, value] of [
      ['ana', ['Ana Ruiz']],
      ['Theo Laurent', ['Theo Laurent']],
    ] as const) {
      const outcome = await setValue(agent, 'Watchers', text);
      expect(outcome.ok, outcome.error?.message).toBe(true);
      // Ours: the agent reads a select's value as its items' labels.
      expect(stateOf(agent, 'Watchers')?.value).toEqual(value);
    }
  });

  function Files({ onCheckedChange }: { onCheckedChange: (checked: string[]) => void }) {
    return (
      <Tree.Root
        aria-label='Files'
        items={[
          { value: 'readme', label: 'Readme' },
          { value: 'license', label: 'License' },
        ]}
        onCheckedChange={onCheckedChange}
      />
    );
  }

  it.each([[true], [3], [{ value: 'readme' }]])(
    'a set of a list refuses %j and changes nothing',
    async value => {
      const agent = createAgent();
      const seen = rs.fn();
      render(<Files onCheckedChange={seen} />);
      const outcome = await agent.act({
        steps: [{ ref: 'Files', action: 'setChecked', args: [value] }],
      });
      expect(outcome.error?.message).toMatch(/setChecked on Files \(c\d+\) takes a list, not /);
      expect(seen).not.toHaveBeenCalled();
    },
  );

  it('a set of a list takes one value as a list of one', async () => {
    const agent = createAgent();
    const seen = rs.fn();
    render(<Files onCheckedChange={seen} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Files', action: 'setChecked', args: ['readme'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(seen).toHaveBeenCalledWith(['readme'], expect.anything());
  });
});
