import { Children, type FC, isValidElement, type ReactElement, type ReactNode } from 'react';

import { afterEach, beforeEach, rs } from '@rstest/core';
import { act, render } from '@testing-library/react';

import { isNode } from '../lib/isNode';

export { isNode };

const labHalf = (node: ReactNode): ReactElement | undefined => {
  if (!isValidElement<{ 'data-testid'?: string; children?: ReactNode }>(node)) return undefined;
  if (node.props['data-testid'] === 'lab') return node;
  for (const child of Children.toArray(node.props.children)) {
    const found = labHalf(child);
    if (found) return found;
  }
  return undefined;
};

/**
 * `stories[name]` (a story function of a `*.stories` module) as a component taking its args,
 * else a thrown error: `const Story = storyComponent(DsStories, 'Basic')`.
 */
export function storyComponent(stories: object, name: string): FC<object> {
  const story: unknown = Reflect.get(stories, name);
  if (typeof story !== 'function') throw new Error(`No story ${name}`);
  // A hook to React Compiler too: a story has state, so its call is never memoized by its args.
  const useStory = (args: object): unknown => story(args);
  const Story = (args: object) => {
    const shown = useStory(args);
    if (!isNode(shown)) throw new Error(`Story ${name} rendered something React can't`);
    return <>{shown}</>;
  };
  Story.displayName = name;
  return Story;
}

/**
 * A story without its DS copy, if it shows one, which has the same test ids, inside the story's
 * own decorators (a router its body's hooks read). `args`: the meta's, if it needs them.
 */
export const labStory = (story: unknown, args: object = {}): ReactElement => {
  if (typeof story !== 'function') throw new Error('Not a story');
  // A hook to React Compiler too: a story has state.
  const useStory = (given: object): ReactNode => {
    const shown: unknown = story(given);
    if (!isNode(shown)) throw new Error("The story rendered something React can't");
    return shown;
  };
  const Lab = () => {
    const shown = useStory(args);
    return labHalf(shown) ?? shown;
  };
  // Storybook's order: the first decorator sits closest to the story.
  const decorators: unknown = Reflect.get(story, 'decorators');
  return (Array.isArray(decorators) ? decorators : []).reduce<ReactElement>(
    (inner, decorate) => {
      const shown: unknown = typeof decorate === 'function' ? decorate(() => inner) : inner;
      if (!isNode(shown)) throw new Error("A decorator rendered something React can't");
      return <>{shown}</>;
    },
    <Lab />,
  );
};

export const renderStory = (story: unknown, args?: object): void => {
  render(labStory(story, args));
};

/** Timers that only `runFor` moves; take `userEvent.setup({ delay: null })`. */
export const withFakeTimers = () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    // Testing Library steps over faked timers only when it finds Jest.
    rs.stubGlobal('jest', { advanceTimersByTime: rs.advanceTimersByTime });
  });
  afterEach(() => {
    rs.useRealTimers();
    rs.unstubAllGlobals();
  });
};

export const runFor = (ms: number): Promise<void> =>
  act(async () => {
    rs.advanceTimersByTime(ms);
  });
