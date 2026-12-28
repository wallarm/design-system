import { type FC, useEffect, useLayoutEffect, useState } from 'react';

import './react-aria-polyfill';
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import type { Decorator, Preview } from 'storybook-react-rsbuild';

import { DateFormatProvider, type DateOrder, ThemeProvider, Toaster } from '../src';
import { DocsPage } from './docs/DocsPage';
import { formatSource } from './docs/formatSource';
import { TOC_OPTIONS } from './docs/toc';

import './preview.css';

let toasterMountCount = 0;

const SingletonToaster: FC = () => {
  const [isFirst, setIsFirst] = useState(false);

  useEffect(() => {
    toasterMountCount++;
    if (toasterMountCount === 1) {
      // oxlint-disable-next-line react/set-state-in-effect -- Ownership is determined only after mount so multiple docs stories share one toaster.
      setIsFirst(true);
    }
    return () => {
      toasterMountCount--;
    };
  }, []);

  return isFirst ? <Toaster /> : null;
};

const isDev = process.env.NODE_ENV === 'development';
// The Behaviors Lab (src/lab), under `storybook:lab` only: its stories also run right to left.
const isLab = process.env.STORYBOOK_LAB === '1';

const Direction: FC<{ dir: string }> = ({ dir }) => {
  useLayoutEffect(() => {
    document.documentElement.dir = dir;
  }, [dir]);
  return null;
};

const withDirection: Decorator = (Story, { globals }) => (
  <>
    <Direction dir={globals.dir ?? 'ltr'} />
    <Story />
  </>
);

const preview: Preview = {
  // Both halves must measure tags with the same font on their first layout.
  // DS caches those widths even after the fallback font swaps out.
  ...(isLab && {
    beforeEach: async () => {
      await document.fonts.load('14px "Geist-Variable"');
    },
  }),
  parameters: {
    layout: 'centered',
    docs: {
      page: DocsPage,
      // The lab shows each story's own code: a dynamic snippet of a story with args would print
      // `DS.Switch` of a DS half as `Switch`.
      source: { transform: formatSource, ...(isLab && { type: 'code' as const }) },
      // Sections and examples both belong in the table of contents.
      toc: TOC_OPTIONS,
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      initialActive: 'canvas',
      layout: {
        isFullscreen: true,
        showNav: isDev,
        showPanel: isDev,
        // Always on: the theme, date-order and locale switchers live here, and a reader of the
        // deployed Storybook should never have to discover how to reveal them.
        showToolbar: true,
      },
      storySort: {
        // Everyday components first, in rough order of use; reference material
        // (type, loading, primitives, patterns, templates) sits at the bottom.
        order: [
          'Documentation',
          'Actions',
          'Inputs',
          'Inputs Date',
          'Data Display',
          'Charts',
          // Chart is pinned last: it's the foundational card frame the other charts compose,
          // not a chart itself. `*` keeps any future chart above it automatically.
          [
            'Overview',
            'BarList',
            'PieChart',
            'LineChart',
            'HorizontalBarStack',
            'Metric',
            '*',
            'Chart',
          ],
          'Status Indication',
          'Messaging',
          'Loading',
          'Overlay',
          'Navigation',
          'Layout',
          'Pages',
          // A new section lands here until it is given a place.
          '*',
          // The chat family, then the agent characters, opened by their two showcase pages.
          'AI',
          'AI Characters',
          ['Meet the new agents', 'Squish the agents', 'AgentAvatar', 'AgentGlyph', '*'],
          'Typography',
          'Primitives',
          // Real screens from src/guidelines/patterns/<slug>.stories.tsx,
          // then whole example pages from src/guidelines/templates/<slug>.stories.tsx.
          'Patterns',
          'Templates',
          // The Behaviors Lab (`storybook:lab` only), after every DS section. Its sections follow
          // UI SDK's docs: get started, guides, core, utilities, behaviors, tools, then what is
          // built on the primitives (their pages are the behaviors Storybook, composed as a ref).
          'Behaviors',
          [
            'Get started',
            ['Introduction', 'Installation'],
            'Guides',
            [
              'Parts and composition',
              'Lists and menus',
              'Popups and layers',
              'Forms',
              'Rendering and server',
              'React adapter',
              '*',
              'Examples',
            ],
            'Core',
            [
              'Build a component',
              'Define a primitive',
              'Render a primitive',
              'Style a component',
              'Compose behaviors',
              'Handle changes',
              'Customize a behavior',
              'Controllers',
              'Forms',
              'Reference',
            ],
            'Utilities',
            [
              'Text',
              'Numbers',
              'Gestures',
              'Date',
              'Collections',
              'Files',
              'Image',
              'Platform',
              'Preferences',
            ],
            'Behaviors',
            [
              'Focus and keys',
              'Selection',
              'Drag and drop',
              [
                'bindDrag',
                'createReorder',
                'createTreeReorder',
                'createTransfer',
                'bindDragPreview',
                'createAutoScroll',
                'createDragPreview',
              ],
              'Moving and resizing',
              'Lists',
              'Trees',
              'Motion',
              'Popups and layers',
              'Canvas',
            ],
            'Tools',
            ['Agent bridge', 'Observe', 'Testing'],
            'Components',
            'Recipes',
            'Agent-built',
            'Canvas',
            '*',
            'Examples',
          ],
        ],
      },
    },
  },
  initialGlobals: {
    dateOrder: 'day-first',
    hourCycle: 'locale',
    ...(isLab && { dir: 'ltr' }),
  },
  globalTypes: {
    dateOrder: {
      name: 'Date order',
      description: 'Segment order for every temporal input and calendar',
      toolbar: {
        icon: 'calendar',
        items: [
          { value: 'day-first', title: 'Day first (24 Apr, 2026)' },
          { value: 'month-first', title: 'Month first (Apr 24, 2026)' },
        ],
        dynamicTitle: true,
      },
    },
    hourCycle: {
      name: 'Hour cycle',
      description: 'Time format for every temporal input and time dropdown',
      toolbar: {
        icon: 'time',
        items: [
          { value: 'locale', title: 'Locale default' },
          { value: '12', title: '12-hour (AM/PM)' },
          { value: '24', title: '24-hour' },
        ],
        dynamicTitle: true,
      },
    },
    ...(isLab && {
      dir: {
        name: 'Direction',
        description: 'Text direction of the page',
        toolbar: {
          icon: 'transfer',
          items: [
            { value: 'ltr', title: 'Left to right' },
            { value: 'rtl', title: 'Right to left' },
          ],
          dynamicTitle: true,
        },
      },
    }),
  },
  tags: ['autodocs'],
};

export const decorators: Decorator[] = [
  withThemeByDataAttribute({
    themes: {
      light: 'light',
      dark: 'dark',
    },
    defaultTheme: 'light',
    attributeName: 'data-theme',
  }),
  (Story, context) => {
    const dateOrder = (context.globals.dateOrder as DateOrder | undefined) ?? 'day-first';
    const hourCycleGlobal = context.globals.hourCycle as '12' | '24' | 'locale' | undefined;
    const hourCycle = hourCycleGlobal === '12' ? 12 : hourCycleGlobal === '24' ? 24 : undefined;
    // Lab pages built on behaviors bring their own toast region; the DS Toaster's Alt+T would
    // fight theirs. The lab's DS-vs-lab comparisons (Behaviors/Components) still need it.
    const dsToaster =
      !context.title.startsWith('Behaviors/') || context.title.startsWith('Behaviors/Components/');
    return (
      <ThemeProvider>
        <DateFormatProvider order={dateOrder} hourCycle={hourCycle}>
          <Story />
        </DateFormatProvider>
        {dsToaster && <SingletonToaster />}
      </ThemeProvider>
    );
  },
  ...(isLab ? [withDirection] : []),
];

export default preview;
