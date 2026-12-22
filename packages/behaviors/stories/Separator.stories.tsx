import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { SeparatorRoot } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Separator',
  component: SeparatorRoot,
} satisfies Meta<typeof SeparatorRoot>;

export default meta;

/** A horizontal separator between two paragraphs, and vertical ones between links in a row. Both are announced as separators with their orientation. */
export const Basic: StoryFn<typeof meta> = () => (
  <>
    <p>Rules apply to every API in the tenant.</p>
    <SeparatorRoot data-testid='separator-horizontal' />
    <div>
      <a href='#blog'>Blog</a>
      <SeparatorRoot orientation='vertical' />
      <a href='#docs'>Docs</a>
      <SeparatorRoot orientation='vertical' />
      <a href='#source'>Source</a>
    </div>
  </>
);

/** `decorative` hides the line from screen readers with `role="none"`. The list reads as one group of three items. */
export const Decorative: StoryFn<typeof meta> = () => (
  <div data-testid='separator-decorative' role='list' aria-label='Recent events'>
    <span role='listitem'>Attack blocked</span>
    <SeparatorRoot decorative />
    <span role='listitem'>Rule updated</span>
    <SeparatorRoot decorative />
    <span role='listitem'>Node synced</span>
  </div>
);

/** `asChild` renders an `<hr>`: the native element, with the part's `data-slot` and orientation, between two groups of fields. */
export const AsHr: StoryFn<typeof meta> = () => (
  <form aria-label='Rule' data-testid='separator-hr'>
    <label>
      Name
      <input defaultValue='Block scanners' />
    </label>
    <SeparatorRoot asChild>
      <hr />
    </SeparatorRoot>
    <label>
      Path
      <input defaultValue='/api/*' />
    </label>
  </form>
);
