// Every primitive's `agent` key (§17 of the lab's API conventions): one is declared on each, and
// each adapter calls an api method the primitive has. Ours, not a port.

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as behaviors from '../index';
import { isRecord, prop } from '../kernel/narrow';
import type { AgentSurface } from '../kernel/types';
import * as Field from '../react/parts/field/Field';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const primitivesDir = join(__dirname, '../primitives');
const primitiveFiles = readdirSync(primitivesDir, { encoding: 'utf8', recursive: true })
  .filter(file => file.endsWith('Primitive.ts'))
  .map(file => join(primitivesDir, file));

// Each `definePrimitive(` call up to the next one: the block a key belongs to.
const blocks = primitiveFiles.flatMap(file =>
  readFileSync(file, 'utf8')
    .split('definePrimitive(')
    .slice(1)
    .map(block => ({ file, block })),
);

// What the test reads of a primitive: its `agent` key and `create`.
interface AnyPrimitive {
  config: { agent?: AgentSurface<unknown, unknown> };
  create(options: object, id: string): { api: unknown };
}
const isPrimitive = (value: unknown): value is AnyPrimitive => {
  const config = prop(value, 'config');
  const agent = prop(config, 'agent');
  return (
    isRecord(config) &&
    (agent === undefined || isRecord(agent)) &&
    typeof prop(value, 'create') === 'function'
  );
};
const exported = Object.entries<unknown>(behaviors).filter(
  (entry): entry is [string, AnyPrimitive] => isPrimitive(entry[1]),
);

// What each primitive needs to be created, and a valid argument list for each adapter.
const SAMPLES: Record<string, { options?: object; args: Record<string, unknown[]> }> = {
  accordion: { args: { setValue: [['a']], open: ['a'], close: ['a'] } },
  autocomplete: { args: { setValue: ['a'], setOpen: [true], clear: [] } },
  avatar: { args: {} },
  button: { args: {} },
  calendar: { args: { setValue: ['2026-12-03'], setMonth: ['2026-12'] } },
  canvas: { args: { setViewport: [{ x: 0, y: 0, zoom: 1 }], select: [['a']] } },
  chart: {
    options: {
      model: behaviors.seriesModel([{ x: 1, a: 2 }], {
        x: d => d.x,
        series: [{ key: 'a', label: 'A', value: d => d.a }],
      }),
    },
    args: { readPoints: [{}], showPoint: ['A', '1'], showSeries: ['A', false] },
  },
  checkbox: { args: { setChecked: [true] } },
  checkboxGroup: { args: { setValue: [['a']], setAll: [true] } },
  collapsible: { args: { setOpen: [true] } },
  combobox: {
    options: { items: ['a'] },
    args: { setValue: ['a'], setOpen: [true], setQuery: ['a'], clear: [] },
  },
  command: { args: { run: ['a'], setValue: ['a'], setQuery: ['a'] } },
  dateInput: { args: { setValue: ['2026-12-03'] } },
  dateRangeInput: { args: { setValue: [['2026-12-01', '2026-12-03']] } },
  dialog: { args: { setOpen: [true] } },
  drawer: { args: { setOpen: [true], setSnapPoint: [1], setSize: [400] } },
  field: { args: {} },
  fieldSet: { args: {} },
  fileInput: { args: { setValue: [[]], addFiles: [[]], clear: [], remove: ['a.txt'] } },
  hoverCard: { args: { setOpen: [true] } },
  imageCropper: { args: { setZoom: [2], setCrop: [{ x: 0, y: 0, width: 10, height: 10 }] } },
  input: { args: { setValue: ['a'], clear: [] } },
  inputGroup: { args: {} },
  listbox: { options: { items: [{ value: 'a' }] }, args: { setValue: ['a'] } },
  menu: { args: { setOpen: [true], setChecked: ['a', true] } },
  nativeField: { args: { setValue: ['a'] } },
  numberInput: { args: { setValue: [3] } },
  otpInput: { args: { setValue: ['1234'] } },
  pagination: {
    args: { setPage: [2], setPageSize: [20], next: [], previous: [], first: [], last: [] },
  },
  meter: { options: { value: 40 }, args: {} },
  passwordInput: {
    args: { setValue: ['a'], clear: [], setVisible: [true], toggleVisible: [] },
  },
  popover: { args: { setOpen: [true] } },
  progress: { args: {} },
  radioGroup: { args: { setValue: ['a'] } },
  rating: { args: { setValue: [4] } },
  resizable: { args: { setLayout: [[50, 50]], collapse: ['a'], expand: ['a'] } },
  scrollArea: { args: {} },
  select: {
    options: { items: () => [{ value: 'a', label: 'A' }] },
    args: { setValue: ['a'], setOpen: [true] },
  },
  separator: { args: {} },
  slider: { args: { setValue: [5] } },
  stepper: { args: { setStep: [1], next: [], previous: [] } },
  switchPrimitive: { args: { setChecked: [true] } },
  tabs: { args: { setValue: ['a'] } },
  textarea: { args: { setValue: ['a'], clear: [] } },
  timeInput: { args: { setValue: ['10:30'] } },
  tokenInput: { args: { setValue: [['a']], insert: ['b'], removeToken: ['t1'], clear: [] } },
  timeline: { args: {} },
  timeList: { args: {} },
  toastRegion: { options: { store: behaviors.createToastStore() }, args: { pause: [] } },
  toggle: { args: { setPressed: [true] } },
  toggleGroup: { args: { setValue: ['a'], toggle: ['a'] } },
  toolbar: { args: {} },
  tooltip: { args: { setOpen: [true] } },
  tour: {
    options: { steps: [{ id: 'a', title: 'A' }] },
    args: { setOpen: [true], next: [], previous: [], goto: ['a'] },
  },
  tree: { args: { setValue: ['a'], setChecked: [['a']], setExpanded: [['a']] } },
  triggerMenu: {
    options: { triggers: [{ char: '/' }] },
    args: { setOpen: [false], insert: ['x'], choose: ['x'] },
  },
};

describe("a primitive's agent surface", () => {
  it('every primitive declares an agent surface', () => {
    // Ours: 34 the plan names, the switch, which declares the checkbox's, autocomplete, combobox, token input and trigger menu, the drawer, the separator, the toggle, the button, the input, the textarea, the input group, the password input, the collapsible, the progress, the meter, the timeline, the time list, the resizable, the rating and the chart.
    expect(blocks).toHaveLength(55);
    const missing = blocks.filter(({ block }) => !/^\s+agent:/m.test(block));
    expect(missing.map(({ file }) => file)).toEqual([]);
  });

  it('a fieldset reports the field component', async () => {
    const agent = createAgent();
    render(
      <Field.SetRoot data-testid='notifications'>
        <Field.SetLegend>Notifications</Field.SetLegend>
      </Field.SetRoot>,
    );
    await act(async () => undefined);
    expect(agent.snapshot()).toContainEqual(
      expect.objectContaining({ component: 'field', testId: 'notifications' }),
    );
  });

  it('each adapter calls an api method that exists', () => {
    expect(exported.map(([name]) => name).sort()).toEqual(Object.keys(SAMPLES).sort());
    for (const [name, primitive] of exported) {
      const sample = SAMPLES[name] ?? { args: {} };
      const actions = primitive.config.agent?.actions ?? {};
      expect([name, Object.keys(actions).sort()]).toEqual([name, Object.keys(sample.args).sort()]);
      for (const [action, adapter] of Object.entries(actions)) {
        const instance = primitive.create(sample.options ?? {}, `${name}-${action}`);
        try {
          // The sample's arguments, as an agent's step passes them: untyped, past the adapter's types.
          Reflect.apply(adapter, undefined, [instance.api, ...(sample.args[action] ?? [])]);
        } catch (error) {
          expect([name, action, String(error)]).not.toEqual([
            name,
            action,
            expect.stringMatching(/is not a function/),
          ]);
        }
      }
    }
  });
});
