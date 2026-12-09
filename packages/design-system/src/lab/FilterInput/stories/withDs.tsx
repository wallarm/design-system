import type { FC } from 'react';
import { composeStories, type Decorator } from 'storybook-react-rsbuild';

type StoriesModule = Parameters<typeof composeStories>[0];

const label = 'text-xs text-text-secondary mb-8';

/**
 * The lab convention, once per story file: the lab story above the DS story of the same name, in
 * the same state (the DS story keeps its own args). `data-testid` `lab` / `ds` are what lab:a11y
 * and the scenarios scope by.
 */
export const withDs = (stories: StoriesModule): Decorator => {
  const composed = Object.values(composeStories(stories)) as Array<FC & { storyName?: string }>;
  const byName = new Map(composed.map(story => [story.storyName, story]));
  const WithDs: Decorator = (Story, context) => {
    const Ds = byName.get(context.name);
    return (
      <div className='flex flex-col items-start gap-32'>
        <div data-testid='lab' className='w-full'>
          <p className={label}>Lab</p>
          <Story />
        </div>
        {Ds && (
          <div data-testid='ds' className='w-full'>
            <p className={label}>DS</p>
            <Ds />
          </div>
        )}
      </div>
    );
  };
  return WithDs;
};
