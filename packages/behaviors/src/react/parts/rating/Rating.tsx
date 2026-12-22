// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { type ComponentProps, createContext, Fragment, type ReactNode, useContext } from 'react';
import {
  type RatingItemState,
  rating,
  ratingItemState,
  ratingItemValues,
} from '../../../primitives/rating/ratingPrimitive';
import { createParts } from '../../createParts';
import { useTestId } from '../../testId';

const parts = createParts(rating, { root: 'div', item: 'span', radio: 'button', input: 'input' });

const StarContext = createContext<{ index: number; step: number } | null>(null);

/**
 * A radio picking one score, `value` (`"3"`, `"2.5"`). `RatingItem` renders them over its icon,
 * placed absolutely, a part of its star wide. Render it yourself, with its label inside, for a
 * scale whose radio is the visible button, like a row of numbered buttons: it is placed like any
 * button then. Published as `RatingRadio`.
 * @experimental
 */
export const Radio = parts.Radio;

/**
 * The native radio that submits, resets and validates the score `value`; render one next to each
 * `RatingRadio` you render yourself when the rating has a `name`. Published as `RatingInput`.
 * @experimental
 */
export const Input = parts.Input;

/**
 * The star a part sits in: its `index`, from 1, and the rating's `step`. `undefined` outside a
 * `RatingRoot`'s children.
 * @experimental
 */
export function useRatingStar(): { index: number; step: number } | undefined {
  return useContext(StarContext) ?? undefined;
}

/**
 * `select(state, api)` of the enclosing Rating Root (its `value`, `highlighted`…).
 * @experimental
 */
export const useRatingState = parts.useRoot;

/**
 * The rating: a `radiogroup` (an `img` when `readOnly`) that renders its children once per star,
 * `max` of them; with no children, a bare `RatingItem` each. Children can be a function of the star
 * (its `index`, from 1, and the `step`), for a scale whose `RatingRadio` you render yourself.
 * Published as `RatingRoot`.
 * @experimental
 */
export function Root({
  max = 5,
  step = 1,
  children,
  ...props
}: Omit<ComponentProps<typeof parts.Root>, 'children'> & {
  children?: ReactNode | ((star: { index: number; step: number }) => ReactNode);
}) {
  const stars = Array.from({ length: max }, (_, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a star is its place in the row
    <StarContext.Provider key={at} value={{ index: at + 1, step }}>
      {typeof children === 'function' ? children({ index: at + 1, step }) : (children ?? <Item />)}
    </StarContext.Provider>
  ));
  return (
    <parts.Root {...props} max={max} step={step}>
      {stars}
    </parts.Root>
  );
}
Root.displayName = 'RatingRoot';

/**
 * One star. Put its icon inside (or a function of the star's state): `--rating-fill` says how full
 * it is, and the radios that pick its score sit over it, with a native radio each for forms.
 * Published as `RatingItem`.
 * @experimental
 */
export function Item({
  children,
  ...props
}: Omit<ComponentProps<typeof parts.Item>, 'children' | 'index'> & {
  children?: ReactNode | ((state: RatingItemState) => ReactNode);
}) {
  const star = useContext(StarContext);
  if (!star) throw new Error('RatingItem must be used inside <RatingRoot>.');
  const state = parts.useRoot(root => ratingItemState(root, star.index));
  const scores = ratingItemValues(star.index, star.step);
  // Repeated parts: each test id carries its star or score, or they'd all derive the same one.
  const base = useTestId();
  const keyed = (slot: string) => (base ? `${base}--${slot}` : undefined);
  const radios = scores.map((score, at) => (
    <Fragment key={score}>
      <parts.Radio
        value={String(score)}
        data-testid={keyed(`radio-${score}`)}
        // The radios split their star between them, under its icon.
        style={{
          position: 'absolute',
          insetBlock: 0,
          insetInlineStart: `${(at / scores.length) * 100}%`,
          width: `${100 / scores.length}%`,
          margin: 0,
          padding: 0,
          border: 0,
          background: 'none',
        }}
      />
      <parts.Input value={String(score)} data-testid={keyed(`input-${score}`)} />
    </Fragment>
  ));
  return (
    <parts.Item data-testid={keyed(`item-${star.index}`)} {...props} index={star.index}>
      {typeof children === 'function' ? children(state as RatingItemState) : children}
      {radios}
    </parts.Item>
  );
}
Item.displayName = 'RatingItem';
