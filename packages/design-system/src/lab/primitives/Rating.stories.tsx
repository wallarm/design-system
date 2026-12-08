import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createRatingController } from '@wallarm-org/behaviors';
import { RatingItem, RatingRadio, RatingRoot, useRatingStar } from '@wallarm-org/behaviors/react';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  toggleButtonRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Rating',
  component: RatingRoot,
} satisfies Meta<typeof RatingRoot>;

export default meta;

const row = 'inline-flex items-center gap-2';
// A hollow star under a filled one cut to `--rating-fill`, so a star never relies on color alone.
const star = cn(
  'relative inline-block text-lg leading-[1] text-icon-secondary',
  'rounded-4 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-focus-primary',
  'data-highlighted:text-text-warning',
);
const fill =
  'pointer-events-none absolute inset-y-0 start-0 overflow-hidden whitespace-nowrap text-text-warning w-[calc(var(--rating-fill)*100%)]';
const action = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

function Star() {
  return (
    <>
      <span aria-hidden>☆</span>
      <span aria-hidden className={fill}>
        ★
      </span>
    </>
  );
}

/** Press the fourth star, or focus the stars and press Right Arrow: the score follows, and the stars up to it fill. Move the pointer over them to preview a score. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(3);
  return (
    <RatingRoot
      aria-label='Quality'
      data-testid='rating'
      value={value}
      onValueChange={setValue}
      className={row}
    >
      <RatingItem className={star}>
        <Star />
      </RatingItem>
    </RatingRoot>
  );
};

/** With `step={0.5}` each star holds two radios: press the left half of the third star for 2.5. */
export const HalfStars: StoryFn<typeof meta> = () => (
  <RatingRoot
    aria-label='Value for money'
    data-testid='rating-half'
    step={0.5}
    defaultValue={2.5}
    className={row}
  >
    <RatingItem className={star}>
      <Star />
    </RatingItem>
  </RatingRoot>
);

const average = (value: number, max: number) => `Average rating: ${value} out of ${max}`;

/** `readOnly` makes one image, named by `getValueLabel`, that shows any score: here an average of 4.2. Tab skips it. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <RatingRoot
    data-testid='rating-average'
    readOnly
    value={4.2}
    getValueLabel={average}
    className={row}
  >
    <RatingItem className={star}>
      <Star />
    </RatingItem>
  </RatingRoot>
);

const scoreLabel = (value: number) => String(value);
const NO_HIT_AREA = {
  position: undefined,
  insetBlock: undefined,
  insetInlineStart: undefined,
  width: undefined,
  margin: undefined,
  padding: undefined,
  border: undefined,
  background: undefined,
};

function Score({ value }: { value: number | null }) {
  const at = useRatingStar()?.index ?? 1;
  return (
    <RatingRadio
      value={String(at)}
      // The radio's own box is a hit area over a star's icon; here the radio is the button.
      style={NO_HIT_AREA}
      className={cn(
        buttonBaseRecipe({ size: 'small', fullWidth: true }),
        toggleButtonRecipe({ variant: 'outline', color: 'neutral', active: value === at }),
      )}
    >
      {at}
    </RatingRadio>
  );
}

/** A scale whose radio is the button itself, as the lab FeedbackPulse's: `RatingRadio` rendered by hand, with the ToggleButton look. Arrows don't wrap. */
export const NumberScale: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(null);
  return (
    <RatingRoot
      aria-label='How easy was it?'
      data-testid='rating-scale'
      value={value}
      onValueChange={setValue}
      getValueLabel={scoreLabel}
      className='flex w-320 gap-8'
    >
      <Score value={value} />
    </RatingRoot>
  );
};

const rate = createRatingController();

/** Pick a score and press Save: the form submits `quality=<score>`; Reset goes back to 3. Rate five sets it from outside through a controller. */
export const Form: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
  };
  const rateFive = () => rate.setValue(5);
  return (
    <form data-testid='rating-form' onSubmit={handleSubmit} className='flex flex-col gap-12'>
      <RatingRoot
        aria-label='Quality'
        name='quality'
        defaultValue={3}
        controller={rate}
        className={row}
      >
        <RatingItem className={star}>
          <Star />
        </RatingItem>
      </RatingRoot>
      <div className='flex gap-8'>
        <button type='submit' className={action}>
          Save
        </button>
        <button type='reset' className={action}>
          Reset
        </button>
        <button type='button' className={action} onClick={rateFive}>
          Rate five
        </button>
      </div>
      <output aria-label='Submitted' className={cn(note, focusRingClasses)}>
        {sent}
      </output>
    </form>
  );
};

/** `disabled`: the stars can't be focused or changed, and the score isn't submitted. */
export const Disabled: StoryFn<typeof meta> = () => (
  <RatingRoot
    aria-label='Quality'
    data-testid='rating-disabled'
    defaultValue={2}
    disabled
    className={cn(row, 'opacity-50')}
  >
    <RatingItem className={star}>
      <Star />
    </RatingItem>
  </RatingRoot>
);
