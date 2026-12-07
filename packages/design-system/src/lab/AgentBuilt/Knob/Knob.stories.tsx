import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Knob, KnobIndicator, KnobTick, KnobValue } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/Knob',
  component: Knob,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A rotary dial: an APG slider on the root. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own, since the behaviors slider is a linear rail. Drag up or down to change the value (200px crosses the range), or set `dragMode="circular"` to follow the pointer around the dial; arrows step, Page Up and Page Down move by `largeStep`, Home and End go to the ends. The consumer composes `KnobTick`s (on up to the value), a `KnobIndicator` and a `KnobValue`; `getValueText` names the value for screen readers and the label.',
      },
    },
  },
} satisfies Meta<typeof Knob>;

export default meta;

const QUARTERS = ['0', '25', '50', '75', '100'];
const percent = (value: number) => `${value}%`;
const perMinute = (value: number) => `${value}/min`;

/** Use to tune a rule threshold in place, next to what it changes. */
export const Basic: StoryFn<typeof meta> = () => {
  const [score, setScore] = useState(60);
  const handleValueChange = (next: number) => setScore(next);
  const blocked = Math.round(4820 * (1 - score / 100) ** 2);
  return (
    <div className='flex max-w-[480px] items-center gap-16 rounded-12 border border-border-primary p-16'>
      <Knob
        aria-label='Anomaly score threshold'
        value={score}
        onValueChange={handleValueChange}
        step={5}
        getValueText={percent}
        data-testid='knob'
      >
        {QUARTERS.map(tick => (
          <KnobTick key={tick} value={tick} />
        ))}
        <KnobIndicator />
        <KnobValue />
      </Knob>
      <div className='flex flex-col gap-4'>
        <p className='text-sm font-medium text-text-primary'>Rule r-1042: block anomalous logins</p>
        <p className='text-sm text-text-secondary' data-testid='knob--impact'>
          At {score}%, {blocked} of 4,820 requests to api.acme.io/v2/login in the last 24h would be
          blocked.
        </p>
      </div>
    </div>
  );
};

/** `dragMode="circular"`: the dial follows the pointer around its center, like a real knob. */
export const Circular: StoryFn<typeof meta> = () => (
  <div className='flex items-center gap-12'>
    <Knob
      aria-label='Sampling rate for hosts.acme.io'
      dragMode='circular'
      defaultValue={25}
      getValueText={percent}
      data-testid='knob'
    >
      {QUARTERS.map(tick => (
        <KnobTick key={tick} value={tick} />
      ))}
      <KnobIndicator />
      <KnobValue />
    </Knob>
    <span className='text-sm text-text-secondary'>Traffic sampled for attack analysis</span>
  </div>
);

const LIMITS = [
  { id: 'lim-graphql', label: '/graphql', value: 300 },
  { id: 'lim-login', label: '/api/v2/login', value: 60 },
  { id: 'lim-upload', label: '/files/upload', value: 120 },
];
const LIMIT_TICKS = ['0', '150', '300', '450', '600'];

/** A row of knobs with `min`, `max`, `step` and `largeStep`: Page Up and Page Down move by 50. */
export const RateLimits: StoryFn<typeof meta> = () => (
  <div className='flex gap-24' data-testid='knob'>
    {LIMITS.map(limit => (
      <div key={limit.id} className='flex flex-col items-center gap-8'>
        <Knob
          aria-label={`Rate limit for ${limit.label}`}
          max={600}
          step={10}
          largeStep={50}
          defaultValue={limit.value}
          getValueText={perMinute}
          data-testid={limit.id}
        >
          {LIMIT_TICKS.map(tick => (
            <KnobTick key={tick} value={tick} />
          ))}
          <KnobIndicator />
          <KnobValue />
        </Knob>
        <code className='text-xs text-text-secondary'>{limit.label}</code>
      </div>
    ))}
  </div>
);

/** `disabled`: leaves the tab order and ignores drags, e.g. while the rule is in monitoring mode. */
export const Disabled: StoryFn<typeof meta> = () => (
  <Knob
    aria-label='Brute force threshold (monitoring mode)'
    disabled
    defaultValue={40}
    getValueText={percent}
    data-testid='knob'
  >
    {QUARTERS.map(tick => (
      <KnobTick key={tick} value={tick} />
    ))}
    <KnobIndicator />
    <KnobValue />
  </Knob>
);

/** Right to left: Left Arrow raises the value; up and down stay the same. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <Knob aria-label='Host risk' defaultValue={70} getValueText={percent} data-testid='knob'>
      {QUARTERS.map(tick => (
        <KnobTick key={tick} value={tick} />
      ))}
      <KnobIndicator />
      <KnobValue />
    </Knob>
  </div>
);
