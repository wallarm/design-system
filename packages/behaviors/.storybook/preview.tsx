import { type FC, useLayoutEffect } from 'react';

import type { Decorator, Preview } from 'storybook-react-rsbuild';

// Docs only: a neutral look for the parts, by `data-slot` and state. It is not a styling source.
import './theme/index.css';

const Theme: FC<{ theme: string }> = ({ theme }) => {
  useLayoutEffect(() => {
    // On the root, so portalled popups read the same tokens.
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return null;
};

// Outside the story source: the theme, and the box that lays a story's elements out
// (`data-story-root` in `theme/base.css`: a column, and each `div` in it a row).
const withLayout: Decorator = (Story, { globals }) => (
  <div data-story-root=''>
    <Theme theme={globals.theme ?? 'light'} />
    <Story />
  </div>
);

const preview: Preview = {
  parameters: {
    layout: 'centered',
    docs: {
      // Each story's own code, as written.
      source: { type: 'code' },
      // The Code tab under a story's canvas shows the same source.
      codePanel: true,
    },
    options: {
      storySort: {
        order: [
          'Behaviors',
          [
            'Get started',
            ['Introduction', 'Installation'],
            'Guides',
            'Core',
            'Utilities',
            'Behaviors',
            'Tools',
            'Primitives',
            '*',
            'Examples',
          ],
        ],
      },
    },
  },
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Light or dark docs theme',
      toolbar: {
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [withLayout],
};

export default preview;
