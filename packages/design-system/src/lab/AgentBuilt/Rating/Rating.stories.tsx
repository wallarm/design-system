import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Rating, RatingStar } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/Rating',
  component: Rating,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A star rating. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own: an APG radio group with one tab stop, where arrows, Home and End select and Tab comes back to the checked star. Hovering previews a value without changing it. `allowHalf` rates in halves (the start half of a star, or 0.5 steps on the keyboard); `readOnly` shows the value, stays focusable and refuses every change. The consumer composes one `RatingStar` per star.',
      },
    },
  },
} satisfies Meta<typeof Rating>;

export default meta;

const STARS = ['1', '2', '3', '4', '5'];
const VERDICTS: Record<number, string> = {
  0: 'Not rated',
  1: 'Mostly false positives',
  2: 'Noisy',
  3: 'Acceptable',
  4: 'Accurate',
  5: 'Spot on',
};

const RULES = [
  { id: 'r-1042', name: 'Block SQLi in /api/v2/login', score: 4.5 },
  { id: 'r-1077', name: 'Rate limit /graphql by client IP', score: 3.5 },
  { id: 'r-1103', name: 'Mask credit card numbers in responses', score: 5 },
  { id: 'r-1120', name: 'Detect path traversal on files.acme.io', score: 2 },
];

/** Use to collect feedback on how well a detection matched a real attack. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(0);
  const handleValueChange = (next: number) => setValue(next);
  return (
    <div className='flex max-w-[480px] flex-col gap-8 rounded-12 border border-border-primary p-16'>
      <p className='text-sm font-medium text-text-primary'>
        Incident INC-2291: SQL injection on api.acme.io
      </p>
      <p className='text-sm text-text-secondary'>
        Rule r-1042 blocked 312 requests from 45.83.64.0/24. How accurate was this detection?
      </p>
      <Rating
        aria-label='Detection accuracy'
        value={value}
        onValueChange={handleValueChange}
        data-testid='rating'
      >
        {STARS.map(star => (
          <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
        ))}
      </Rating>
      <p className='text-sm text-text-secondary' data-testid='rating--verdict'>
        {VERDICTS[value]}
      </p>
    </div>
  );
};

/** `allowHalf`: the start half of a star, or an arrow, rates half a star. */
export const AllowHalf: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(3.5);
  const handleValueChange = (next: number) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <Rating
        aria-label='Rule r-1077 usefulness'
        allowHalf
        value={value}
        onValueChange={handleValueChange}
        data-testid='rating'
      >
        {STARS.map(star => (
          <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
        ))}
      </Rating>
      <p className='text-sm text-text-secondary' data-testid='rating--value'>
        Rate limit /graphql by client IP: {value} of 5
      </p>
    </div>
  );
};

/** `readOnly`: shows a team's average score; stays focusable, refuses changes. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <ul className='flex max-w-[560px] flex-col gap-4' data-testid='rating'>
    {RULES.map(rule => (
      <li key={rule.id} className='flex items-center justify-between gap-16'>
        <span className='text-sm text-text-primary'>
          <span className='text-text-secondary'>{rule.id}</span> {rule.name}
        </span>
        <Rating
          aria-label={`${rule.name} score`}
          allowHalf
          readOnly
          defaultValue={rule.score}
          data-testid={`rating-${rule.id}`}
        >
          {STARS.map(star => (
            <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
          ))}
        </Rating>
      </li>
    ))}
  </ul>
);

/** `disabled`: no star takes focus or a press, e.g. while the incident is archived. */
export const Disabled: StoryFn<typeof meta> = () => (
  <Rating aria-label='Archived incident rating' disabled defaultValue={2} data-testid='rating'>
    {STARS.map(star => (
      <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
    ))}
  </Rating>
);

/** Right to left: arrows and the half of a star follow the reading direction. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <Rating aria-label='Host risk' allowHalf defaultValue={2.5} data-testid='rating'>
      {STARS.map(star => (
        <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
      ))}
    </Rating>
  </div>
);
