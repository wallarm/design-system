import { useState } from 'react';

import { type ChangeDetails, createChange, definePrimitive } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// A quantity picker: two buttons step `value` through createChange. Arrow Up and Arrow Down on
// either button step it too, with their own reason, so the page can cancel that one.

type QuantityReason = 'increment-press' | 'decrement-press' | 'step-key' | 'imperative';

interface QuantityOptions {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: ChangeDetails<QuantityReason>) => void;
}

interface QuantityState {
  value: number;
}

const MAX = 5;

const quantity = definePrimitive({
  name: 'quantity',
  state: (options: QuantityOptions): QuantityState => ({
    value: options.value ?? options.defaultValue ?? 0,
  }),
  options: { value: 'number' },
  api: ctx => {
    const change = createChange(ctx);
    const set = (value: number, reason: QuantityReason, event?: Event) =>
      change('value', Math.min(MAX, Math.max(0, value)), { reason, event });
    const step = (by: number, reason: QuantityReason, event?: Event) =>
      set(ctx.store.get().value + by, reason, event);
    return { set, step };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value, 'imperative') } },
  slots: {
    root: { role: 'group' },
    decrement: {
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.step(-1, 'decrement-press', event),
      on: { keydown: (event, ctx) => stepKey(event, ctx.api.step) },
    },
    increment: {
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.step(1, 'increment-press', event),
      on: { keydown: (event, ctx) => stepKey(event, ctx.api.step) },
    },
  },
});

function stepKey(
  event: KeyboardEvent,
  step: (by: number, reason: QuantityReason, event: Event) => boolean,
) {
  const by = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
  if (!by) return;
  event.preventDefault();
  step(by, 'step-key', event);
}

const QuantityParts = createParts(quantity, {
  root: 'div',
  decrement: 'button',
  increment: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Core/Handle changes',
  component: QuantityParts.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof QuantityParts.Root>;

export default meta;

const stepButton = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const button = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const column = 'flex w-480 flex-col items-start gap-12';
const row = 'flex items-center gap-8';
const count = 'min-w-32 text-center font-sans-display text-sm text-text-primary tabular-nums';
const log = 'flex w-full flex-col gap-4 font-mono text-xs text-text-secondary';

/** Press Ask the agent for 3: the count reads 3 and the log reads `3 · imperative · agent`. Click +: the log reads `4 · increment-press · mouse`. Focus + and press Arrow Up: the log reads `5 · step-key · keyboard · canceled` and the count stays 4. Press Allow arrow keys, then Arrow Up steps it to 5. At 5, + logs nothing: 5 is already the value. */
export const Basic: StoryFn<typeof meta> = () => {
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState(0);
  const [blockKeys, setBlockKeys] = useState(true);
  const [entries, setEntries] = useState<{ id: string; text: string }[]>([]);

  const handleValueChange = (next: number, details: ChangeDetails<QuantityReason>) => {
    if (blockKeys && details.reason === 'step-key') details.cancel();
    else setValue(next);
    const canceled = details.canceled ? ' · canceled' : '';
    const text = `${next} · ${details.reason} · ${details.source}${canceled}`;
    setEntries(previous => [{ id: crypto.randomUUID(), text }, ...previous].slice(0, 5));
  };
  const handleToggleKeys = () => setBlockKeys(blocked => !blocked);
  const handleAsk = async () => {
    const outcome = await agent.act({
      steps: [{ ref: 'Seats', action: 'setValue', args: [3] }],
    });
    const text = `refused: ${outcome.error?.message}`;
    if (!outcome.ok) setEntries(previous => [{ id: crypto.randomUUID(), text }, ...previous]);
  };

  return (
    <div data-testid='handle-changes-basic' className={column}>
      <QuantityParts.Root
        aria-label='Seats'
        value={value}
        onValueChange={handleValueChange}
        className={row}
      >
        <QuantityParts.Decrement aria-label='Remove a seat' className={stepButton}>
          −
        </QuantityParts.Decrement>
        <output className={count} data-testid='handle-changes-value'>
          {value}
        </output>
        <QuantityParts.Increment aria-label='Add a seat' className={stepButton}>
          +
        </QuantityParts.Increment>
      </QuantityParts.Root>
      <div className={row}>
        <button type='button' className={button} onClick={handleToggleKeys}>
          {blockKeys ? 'Allow arrow keys' : 'Block arrow keys'}
        </button>
        <button type='button' className={button} onClick={handleAsk}>
          Ask the agent for 3
        </button>
      </div>
      <ol className={log} aria-label='Changes' data-testid='handle-changes-log'>
        {entries.length === 0 ? <li>No changes yet</li> : null}
        {entries.map(entry => (
          <li key={entry.id}>{entry.text}</li>
        ))}
      </ol>
    </div>
  );
};
