import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { SeparatorRoot } from '@wallarm-org/behaviors/react';
import { cn, separatorRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Separator',
  component: SeparatorRoot,
} satisfies Meta<typeof SeparatorRoot>;

export default meta;

// The DS Separator's look: a 1px border-colored line, with the gap around it from `spacing`.
const horizontal = separatorRecipe({ orientation: 'horizontal', spacing: 16 });
const vertical = separatorRecipe({ orientation: 'vertical', spacing: 16 });
const text = 'text-sm text-text-primary';
const menu = 'flex w-200 flex-col rounded-8 border border-border-primary py-4';
const menuItem = cn(text, 'px-12 py-6');

/** A horizontal separator between two paragraphs, and vertical ones between links in a row. Both are announced as separators with their orientation. */
export const Basic: StoryFn<typeof meta> = () => (
  <div data-testid='separator-basic' className='flex w-320 flex-col'>
    <p className={text}>Rules apply to every API in the tenant.</p>
    <SeparatorRoot data-testid='separator-horizontal' className={horizontal} />
    <div className='flex h-20 items-center'>
      <span className={text}>Blog</span>
      <SeparatorRoot orientation='vertical' className={vertical} />
      <span className={text}>Docs</span>
      <SeparatorRoot orientation='vertical' className={vertical} />
      <span className={text}>Source</span>
    </div>
  </div>
);

/** `decorative` hides the line from screen readers with `role="none"`, as the DS Separator does by default. The list reads as one group of three items. */
export const Decorative: StoryFn<typeof meta> = () => (
  <div data-testid='separator-decorative' role='list' aria-label='Recent events' className={menu}>
    <span role='listitem' className={menuItem}>
      Attack blocked
    </span>
    <SeparatorRoot
      decorative
      className={separatorRecipe({ orientation: 'horizontal', spacing: 4 })}
    />
    <span role='listitem' className={menuItem}>
      Rule updated
    </span>
    <SeparatorRoot
      decorative
      className={separatorRecipe({ orientation: 'horizontal', spacing: 4 })}
    />
    <span role='listitem' className={menuItem}>
      Node synced
    </span>
  </div>
);
