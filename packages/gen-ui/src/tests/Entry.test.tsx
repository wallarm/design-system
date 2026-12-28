import type { ComponentProps, FC } from 'react';

import { describe, expect, it, rstest } from '@rstest/core';
import { render } from '@testing-library/react';
import { checkComponent } from '@wallarm-org/behaviors/testing';
import { buttonBaseRecipe, buttonRecipe, cn } from '@wallarm-org/design-system/recipes';
import * as z from 'zod';

import { RatingParts } from '../../../behaviors/scripts/fixtures/consumer-primitive';
import { defineComponent, type GenUiComponent } from '../core/define';
import { checkEntry } from '../core/entry';
import { guarded } from '../render/guarded';

// The compound Rating of packages/behaviors/guides/build-a-component.md, as an agent would hand
// it in, and the entry's View: a wrapper built only from its exported parts.
const starClasses = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  "text-lg text-icon-secondary before:content-['☆']",
  "data-[state=on]:text-text-warning data-[state=on]:before:content-['★']",
);

const Rating = ({ className, ...props }: ComponentProps<typeof RatingParts.Root>) => (
  <RatingParts.Root {...props} className={cn('inline-flex items-center gap-2', className)} />
);
const RatingStar = ({ className, ...props }: ComponentProps<typeof RatingParts.Star>) => (
  <RatingParts.Star {...props} className={cn(starClasses, className)} />
);

const StarRating: FC<{ value: number; className?: string }> = ({ value, className }) => (
  <Rating aria-label='Rating' defaultValue={value} className={className}>
    {['1', '2', '3', '4', '5'].map(star => (
      <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
    ))}
  </Rating>
);

const ratingEntry = defineComponent({
  name: 'Rating',
  description: 'A score from 1 to 5, e.g. how sure the agent is of a verdict.',
  props: z.object({ value: z.number().int().min(0).max(5) }),
  View: ({ props }) => <StarRating value={props.value} />,
});

const conventions = async (entry: GenUiComponent, props: unknown) => {
  const View = guarded(entry);
  const report = await checkComponent(
    () => {
      const root = render(<View props={props} />).container.firstElementChild;
      if (!root) throw new Error(`${entry.name} rendered nothing`);
      return root;
    },
    { name: entry.name },
  );
  return report.problems.filter(p => p.check === 'conventions').map(p => p.message);
};

describe('an entry an agent built', () => {
  it('has no issues with a valid sample', () => {
    expect(checkEntry(ratingEntry, [{ value: 4 }])).toEqual([]);
  });

  it('names the prop and the sample its schema rejects', () => {
    expect(checkEntry(ratingEntry, [{ value: 4 }, { value: 'five' }])).toEqual([
      expect.objectContaining({ id: 'sample-2', component: 'Rating', prop: 'value' }),
    ]);
  });

  it.each(['id', 'component', 'children', 'child'])('may not name a prop %s', prop => {
    const entry = defineComponent({
      name: 'Bad',
      description: 'Takes a prop A2UI needs.',
      props: z.object({ [prop]: z.string() }),
      View: () => null,
    });
    expect(checkEntry(entry, []).map(issue => issue.prop)).toEqual([prop]);
  });

  it('needs a description', () => {
    const entry = defineComponent({ ...ratingEntry, description: ' ' });
    expect(checkEntry(entry, [])).toEqual([
      expect.objectContaining({ id: 'Rating', message: expect.stringContaining('description') }),
    ]);
  });

  it('holds the placeholder for props its schema rejects, and never throws', () => {
    const View = guarded(ratingEntry);
    const { container } = render(<View props={{ value: 'five' }} />);
    expect(container.querySelector('[data-gen-ui-placeholder="Rating"]')).not.toBeNull();
    expect(() => render(<View props={undefined} />)).not.toThrow();
  });

  it('blanks itself, not the page, when its View throws', () => {
    const error = rstest.spyOn(console, 'error').mockImplementation(() => undefined);
    const View = guarded(
      defineComponent({
        ...ratingEntry,
        View: () => {
          throw new Error('boom');
        },
      }),
    );
    const { container } = render(
      <p>
        The rest. <View props={{ value: 4 }} />
      </p>,
    );
    expect(container.textContent).toBe('The rest. ');
    error.mockRestore();
  });

  it('passes the conventions of check:component behind the guard', async () => {
    expect(await conventions(ratingEntry, { value: 4 })).toEqual([]);
  });

  it('an entry that renders bg-red-500 passes checkEntry and fails the gate on conventions', async () => {
    const red = defineComponent({
      ...ratingEntry,
      View: ({ props }) => <StarRating value={props.value} className='bg-red-500' />,
    });
    expect(checkEntry(red, [{ value: 4 }])).toEqual([]);
    expect(await conventions(red, { value: 4 })).toEqual([
      expect.stringContaining('class "bg-red-500"'),
    ]);
  });
});
