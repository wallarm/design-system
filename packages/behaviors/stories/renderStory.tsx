import { isValidElement, type ReactNode } from 'react';

import { render } from '@testing-library/react';

/** Whether `value` is something React renders: an element, text, a number, nothing, or a list of those. */
const isNode = (value: unknown): value is ReactNode =>
  value === null ||
  value === undefined ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  isValidElement(value) ||
  (Array.isArray(value) && value.every(isNode));

/** Renders a story function, with the meta's `args` if it needs them. */
export const renderStory = (story: unknown, args: object = {}): void => {
  if (typeof story !== 'function') throw new Error('A story is a function.');
  // A hook to React Compiler too: a story has state.
  const useStory = (given: object): ReactNode => {
    const shown: unknown = story(given);
    if (!isNode(shown)) throw new Error("The story rendered something React can't.");
    return shown;
  };
  const Story = () => useStory(args);
  render(<Story />);
};
