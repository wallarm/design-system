import { useEffect, useRef, useState } from 'react';

import {
  createAgent,
  createHistory,
  describeEntry,
  type History,
  type HistoryEntry,
  type ObservedChange,
  observe,
} from '@wallarm-org/behaviors/agent';
import {
  CheckboxControl,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
  SliderControl,
  SliderHiddenInput,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SwitchControl,
  SwitchInput,
  SwitchLabel,
  SwitchRoot,
  SwitchThumb,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check } from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  checkboxClasses,
  cn,
  sliderRangeClasses,
  sliderThumbClasses,
  sliderTrackClasses,
} from '../../../../recipes';

// A change log from `observe` and undo from `createHistory`, on a checkbox and a switch.

const meta = {
  title: 'Behaviors/Examples/Tools/Observe',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// The DS Checkbox look, as on the Checkbox page.
const checkboxRoot = 'flex items-center gap-x-8 font-sans not-data-disabled:cursor-pointer';
const checkboxControl = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
// The DS Switch look, as on the Switch page: there is no switch recipe yet.
const switchRoot = 'flex items-center gap-x-8 font-sans not-data-disabled:cursor-pointer';
const switchControl = cn(
  'overlay relative my-2 flex h-20 w-34 items-center self-start overflow-hidden rounded-8 transition-all',
  'bg-component-switcher-bg data-[state=checked]:bg-bg-fill-brand',
  'data-hover:not-data-active:data-[state=unchecked]:overlay-states-primary-hover',
  'data-active:data-[state=unchecked]:overlay-states-primary-pressed',
  'data-hover:not-data-active:data-[state=checked]:overlay-states-on-fill-hover',
  'data-active:data-[state=checked]:overlay-states-on-fill-pressed',
  'data-focus-visible:ring-3 data-focus-visible:ring-focus-primary',
  'data-focus-visible:data-[state=checked]:ring-focus-brand',
);
const switchThumb = cn(
  'relative z-[9] h-12 w-16 translate-x-4 rounded-4 bg-icon-primary-alt shadow-sm transition-all',
  'data-[state=checked]:translate-x-14 rtl:-translate-x-4 rtl:data-[state=checked]:-translate-x-14',
);
// The DS Slider look, as on the Slider page.
const sliderRoot = 'relative flex w-300 touch-none select-none items-center gap-8';
const sliderControl = cn(
  'relative flex w-full grow cursor-pointer items-center py-8',
  'data-dragging:cursor-grabbing',
);
const sliderRange = cn(
  sliderRangeClasses,
  'absolute right-[calc(100%-var(--slider-range-end))] left-(--slider-range-start)',
);
const sliderBox = 'absolute inset-y-0 inset-x-6 flex items-center';
const sliderThumb = cn(
  sliderThumbClasses,
  'absolute left-(--slider-thumb-position) [transform:translateX(-50%)] data-focus:z-1',
);
const label = 'text-sm font-normal text-text-primary';
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const column = 'flex w-600 max-w-full flex-col items-start gap-12';
const row = 'flex flex-wrap items-center gap-12';
const heading = 'text-xs font-medium uppercase text-text-secondary';
const entryClass =
  'text-sm text-text-primary data-undone:text-text-secondary data-undone:line-through';
// The DS CodeSnippet tokens, as the Agents guide's output uses them.
const output =
  'code-snippet-bg w-full overflow-auto rounded-6 p-12 font-mono text-xs leading-sm text-syntax-no-syntax max-h-240 empty:hidden';

const line = (change: ObservedChange) =>
  `${change.label}: ${change.key} ${String(change.previous)} → ${String(change.value)} (${change.reason}, ${change.source})`;

// Labels are unique on the docs page: a step names its control by label.
const protect = [
  { ref: 'Block bots', action: 'setChecked', args: [true] },
  { ref: 'Rate limit', action: 'setChecked', args: [true] },
];

/**
 * Click Block bots: the log adds `Block bots: checked false → true (press, mouse)` and History
 * reads `You set Block bots to true`. Press Ask the agent: Rate limit turns on, its line says
 * `agent`, and History reads `Agent set Rate limit to true`. Press Undo: Rate limit turns off, the
 * log says `programmatic` and the entry is struck through. Press Redo to put it back.
 */
export const Basic: StoryFn<typeof meta> = () => {
  // Created before the controls render, so the bridge hears them as they are made.
  const [agent] = useState(() => createAgent());
  const rootRef = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState<string[]>([]);
  const [history, setHistory] = useState<History | null>(null);
  const [entries, setEntries] = useState<readonly HistoryEntry[]>([]);
  const [position, setPosition] = useState(0);

  // `within` keeps the log and the history to this example's controls.
  useEffect(() => {
    const within = () => rootRef.current;
    const stopLog = observe(change => setLog(lines => [...lines, line(change)]), { within });
    const next = createHistory(agent, { within });
    const stopHistory = next.subscribe(() => {
      setEntries(next.entries());
      setPosition(next.position());
    });
    setHistory(next);
    return () => {
      stopLog();
      stopHistory();
      next.destroy();
    };
  }, [agent]);

  const handleAsk = () => agent.act({ steps: protect });
  // From a person's button: the restores report `programmatic`, not `agent`.
  const handleUndo = () => history?.seek(position - 1, { by: 'person' });
  const handleRedo = () => history?.seek(position + 1, { by: 'person' });

  return (
    <div ref={rootRef} data-testid='tools-observe' className={column}>
      <CheckboxRoot className={checkboxRoot}>
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Block bots</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <SwitchRoot className={switchRoot}>
        <SwitchControl className={switchControl}>
          <SwitchThumb className={switchThumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Rate limit</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <div className={row}>
        <button type='button' className={button} onClick={handleAsk}>
          Ask the agent
        </button>
        <button type='button' className={button} disabled={position === 0} onClick={handleUndo}>
          Undo
        </button>
        <button
          type='button'
          className={button}
          disabled={position === entries.length}
          onClick={handleRedo}
        >
          Redo
        </button>
      </div>
      <p className={heading}>Change log</p>
      <pre data-testid='tools-observe-log' className={output}>
        {log.join('\n')}
      </pre>
      <p className={heading}>History</p>
      <ol data-testid='tools-observe-history' className='flex flex-col gap-4'>
        {entries.map((entry, index) => (
          <li
            key={entry.id}
            className={entryClass}
            data-undone={index >= position ? '' : undefined}
          >
            {describeEntry(entry)}
          </li>
        ))}
      </ol>
    </div>
  );
};

/**
 * Drag the Volume thumb and let go. Settled gets one line when you let go, from the value before
 * the drag. Live gets a line for every step of the drag. Press an arrow key on the thumb: each key
 * commits, so both logs get a line.
 */
export const Live: StoryFn<typeof meta> = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState<string[]>([]);
  const [live, setLive] = useState<string[]>([]);

  useEffect(() => {
    const within = () => rootRef.current;
    const stopSettled = observe(change => setSettled(lines => [...lines, line(change)]), {
      within,
    });
    const stopLive = observe(change => setLive(lines => [...lines, line(change)]), {
      within,
      live: true,
    });
    return () => {
      stopSettled();
      stopLive();
    };
  }, []);

  return (
    <div ref={rootRef} data-testid='tools-observe-live' className={column}>
      <SliderRoot defaultValue={[20]} className={sliderRoot}>
        <SliderControl className={sliderControl}>
          <SliderTrack className={sliderTrackClasses}>
            <SliderRange className={sliderRange} />
          </SliderTrack>
          <div className={sliderBox}>
            <SliderThumb index={0} aria-label='Volume' className={sliderThumb}>
              <SliderHiddenInput index={0} name='volume' />
            </SliderThumb>
          </div>
        </SliderControl>
      </SliderRoot>
      <p className={heading}>Settled</p>
      <pre data-testid='tools-observe-settled' className={output}>
        {settled.join('\n')}
      </pre>
      <p className={heading}>Live</p>
      <pre data-testid='tools-observe-steps' className={output}>
        {live.join('\n')}
      </pre>
    </div>
  );
};
