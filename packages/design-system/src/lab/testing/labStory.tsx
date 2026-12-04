import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, rs } from '@rstest/core';
import { act, render } from '@testing-library/react';

const labHalf = (node: ReactNode): ReactElement | undefined => {
  if (!isValidElement<{ 'data-testid'?: string; children?: ReactNode }>(node)) return undefined;
  if (node.props['data-testid'] === 'lab') return node;
  for (const child of Children.toArray(node.props.children)) {
    const found = labHalf(child);
    if (found) return found;
  }
  return undefined;
};

/** A story without its DS copy, if it shows one, which has the same test ids. `args`: the meta's, if it needs them. */
export const labStory = (story: unknown, args: object = {}): ReactElement => {
  // A hook to React Compiler too: a story has state.
  const useStory = story as (args: object) => ReactNode;
  const Lab = () => {
    const shown = useStory(args);
    return labHalf(shown) ?? shown;
  };
  return <Lab />;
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
