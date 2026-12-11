import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createRatingController } from '@wallarm-org/behaviors';
import {
  RatingInput,
  RatingItem,
  RatingRadio,
  RatingRoot,
  useRatingStar,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Rating',
  component: RatingRoot,
} satisfies Meta<typeof RatingRoot>;

export default meta;

// A hollow star under a filled one that the theme cuts to `--rating-fill`, so a star never relies
// on colour alone.
function Star() {
  return (
    <>
      <span aria-hidden='true'>☆</span>
      <span aria-hidden='true'>★</span>
    </>
  );
}

/** Press the fourth star, or focus the stars and press Right Arrow: the score follows, and the stars up to it fill. Move the pointer over them to preview a score. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(3);
  return (
    <RatingRoot aria-label='Quality' data-testid='rating' value={value} onValueChange={setValue}>
      <RatingItem>
        <Star />
      </RatingItem>
    </RatingRoot>
  );
};

/** With `step={0.5}` each star holds two radios: press the left half of the third star for 2.5. */
export const HalfStars: StoryFn<typeof meta> = () => (
  <RatingRoot aria-label='Value for money' data-testid='rating-half' step={0.5} defaultValue={2.5}>
    <RatingItem>
      <Star />
    </RatingItem>
  </RatingRoot>
);

/** Press the checked third star, or Space on it: the score clears, as the rating is `deselectable`. Right Arrow on the last star wraps to the first, with `loop`. Ten stars, with `max={10}`. */
export const DeselectableAndLoop: StoryFn<typeof meta> = () => (
  <RatingRoot
    aria-label='Priority'
    data-testid='rating-deselectable'
    max={10}
    defaultValue={3}
    deselectable
    loop
  >
    <RatingItem>
      <Star />
    </RatingItem>
  </RatingRoot>
);

const average = (value: number, max: number) => `Average rating: ${value} out of ${max}`;

/** `readOnly` makes one image, named by `getValueLabel`, that shows any score: here an average of 4.2. Tab skips it. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <RatingRoot data-testid='rating-average' readOnly value={4.2} getValueLabel={average}>
    <RatingItem>
      <Star />
    </RatingItem>
  </RatingRoot>
);

const scoreLabel = (value: number) => String(value);

/** One score of the scale: its number in a box, with the radio over the box as its hit area. */
function Score() {
  const at = String(useRatingStar()?.index ?? 1);
  return (
    <span>
      <span aria-hidden='true'>{at}</span>
      <RatingRadio value={at} />
      <RatingInput value={at} />
    </span>
  );
}

/** A scale of numbered boxes: `RatingRadio` and `RatingInput` rendered by hand, one per score, with `useRatingStar()` for the place. Press 4, then Save: the form sends ease=4. Arrows don't wrap. */
export const NumberScale: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
  };
  return (
    <form data-testid='rating-scale-form' onSubmit={handleSubmit}>
      <RatingRoot
        aria-label='How easy was it?'
        name='ease'
        data-testid='rating-scale'
        getValueLabel={scoreLabel}
      >
        <Score />
      </RatingRoot>
      <div>
        <button type='submit'>Save</button>
      </div>
      <output>{sent || 'Not submitted'}</output>
    </form>
  );
};

const rate = createRatingController();

/** Pick a score and press Save: the form submits `quality=<score>`; Reset goes back to 3. Rate five sets it from outside through a controller. Clear the score of Delivery: Save is blocked, as it is `required`. */
export const Form: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
  };
  const rateFive = () => rate.setValue(5);
  return (
    <form data-testid='rating-form' onSubmit={handleSubmit}>
      <RatingRoot aria-label='Quality' name='quality' defaultValue={3} controller={rate}>
        <RatingItem>
          <Star />
        </RatingItem>
      </RatingRoot>
      <RatingRoot aria-label='Delivery' name='delivery' required deselectable defaultValue={4}>
        <RatingItem>
          <Star />
        </RatingItem>
      </RatingRoot>
      <div>
        <button type='submit'>Save</button>
        <button type='reset'>Reset</button>
        <button type='button' onClick={rateFive}>
          Rate five
        </button>
      </div>
      <output aria-label='Submitted'>{sent}</output>
    </form>
  );
};

/** `disabled`: the stars can't be focused or changed, and the score isn't submitted. */
export const Disabled: StoryFn<typeof meta> = () => (
  <RatingRoot aria-label='Quality' data-testid='rating-disabled' defaultValue={2} disabled>
    <RatingItem>
      <Star />
    </RatingItem>
  </RatingRoot>
);
