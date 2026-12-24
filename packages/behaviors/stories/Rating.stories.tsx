import { type SubmitEvent, useState } from 'react';

import { createRatingController } from '@wallarm-org/behaviors';
import { RatingInput, RatingItem, RatingRadio, RatingRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

const meta = {
  title: 'Behaviors/Primitives/Rating',
  component: RatingRoot,
} satisfies Meta<typeof RatingRoot>;

export default meta;

/** Press the fourth star, or focus the stars and press Right Arrow: the score follows, and the stars up to it fill. Move the pointer over them to preview a score. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(3);
  return (
    <RatingRoot aria-label='Quality' data-testid='rating' value={value} onValueChange={setValue}>
      <RatingItem>★</RatingItem>
    </RatingRoot>
  );
};

/** With `step={0.5}` each star holds two radios: press the left half of the third star for 2.5. */
export const HalfStars: StoryFn<typeof meta> = () => (
  <RatingRoot aria-label='Value for money' data-testid='rating-half' step={0.5} defaultValue={2.5}>
    <RatingItem>★</RatingItem>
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
    <RatingItem>★</RatingItem>
  </RatingRoot>
);

const average = (value: number, max: number) => `Average rating: ${value} out of ${max}`;

/** `readOnly` makes one image, named by `getValueLabel`, that shows any score: here an average of 4.2. Tab skips it. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <RatingRoot data-testid='rating-average' readOnly value={4.2} getValueLabel={average}>
    <RatingItem>★</RatingItem>
  </RatingRoot>
);

const scoreLabel = (value: number) => String(value);

/** A scale of numbered boxes: `RatingRadio` and `RatingInput` rendered by hand, one per score, from the root's children as a function of the star. Press 4, then Save: the form sends ease=4. Arrows don't wrap. */
export const NumberScale: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(
      new URLSearchParams(
        [...new FormData(event.currentTarget)].map(([name, value]) => [
          name,
          typeof value === 'string' ? value : value.name,
        ]),
      ).toString(),
    );
  };
  return (
    <form data-testid='rating-scale-form' onSubmit={handleSubmit}>
      <RatingRoot
        aria-label='How easy was it?'
        name='ease'
        data-testid='rating-scale'
        getValueLabel={scoreLabel}
      >
        {star => (
          <>
            <RatingRadio value={String(star.index)}>{star.index}</RatingRadio>
            <RatingInput value={String(star.index)} />
          </>
        )}
      </RatingRoot>
      <button type='submit'>Save</button>
      <output>{sent || 'Not submitted'}</output>
    </form>
  );
};

const rate = createRatingController();

/** Pick a score and press Save: the form submits `quality=<score>`; Reset goes back to 3. Rate five sets it from outside through a controller. Clear the score of Delivery: Save is blocked, as it is `required`. */
export const Form: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(
      new URLSearchParams(
        [...new FormData(event.currentTarget)].map(([name, value]) => [
          name,
          typeof value === 'string' ? value : value.name,
        ]),
      ).toString(),
    );
  };
  const rateFive = () => rate.setValue(5);
  return (
    <form data-testid='rating-form' onSubmit={handleSubmit}>
      <RatingRoot aria-label='Quality' name='quality' defaultValue={3} controller={rate}>
        <RatingItem>★</RatingItem>
      </RatingRoot>
      <RatingRoot aria-label='Delivery' name='delivery' required deselectable defaultValue={4}>
        <RatingItem>★</RatingItem>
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
    <RatingItem>★</RatingItem>
  </RatingRoot>
);
