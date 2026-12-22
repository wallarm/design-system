import type { ReactNode } from 'react';
import { render } from '@testing-library/react';

/** Renders a story function, with the meta's `args` if it needs them. */
export const renderStory = (story: unknown, args: object = {}): void => {
  // A hook to React Compiler too: a story has state.
  const useStory = story as (args: object) => ReactNode;
  const Story = () => useStory(args);
  render(<Story />);
};
