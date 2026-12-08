// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { type ComponentProps, createContext, Fragment, type ReactNode, useContext } from 'react';
import {
  type RatingItemState,
  rating,
  ratingItemState,
  ratingItemValues,
} from '../../../primitives/rating/ratingPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(rating, { root: 'div', item: 'span', radio: 'button', input: 'input' });

const StarContext = createContext<{ index: number; step: number } | null>(null);

/**
 * A radio picking one score, `value` (`"3"`, `"2.5"`), as `RatingItem` renders them over its icon:
 * absolutely placed, a part of its star wide, with no box of its own (override it with `style`).
 * Render it yourself for a scale whose radio is the visible button, like a row of numbered
 * buttons. Published as `RatingRadio`.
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
 * `max` of them; with no children, a bare `RatingItem` each. Published as `RatingRoot`.
 * @experimental
 */
export function Root({ max = 5, step = 1, children, ...props }: ComponentProps<typeof parts.Root>) {
  const stars = Array.from({ length: max }, (_, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a star is its place in the row
    <StarContext.Provider key={at} value={{ index: at + 1, step }}>
      {children ?? <Item />}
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
  const radios = ratingItemValues(star.index, star.step).map(score => (
    <Fragment key={score}>
      <parts.Radio value={String(score)} />
      <parts.Input value={String(score)} />
    </Fragment>
  ));
  return (
    <parts.Item {...props} index={star.index}>
      {typeof children === 'function' ? children(state as RatingItemState) : children}
      {radios}
    </parts.Item>
  );
}
Item.displayName = 'RatingItem';
