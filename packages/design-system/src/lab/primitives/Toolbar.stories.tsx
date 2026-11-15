import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ToggleGroupItem,
  ToggleGroupRoot,
  ToolbarItem,
  ToolbarRoot,
  ToolbarSeparator,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Toolbar',
  component: ToolbarRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Toolbar primitive on the behaviors kernel (APG toolbar): mixed controls in a `role="toolbar"` with one tab stop, arrows along `orientation`, Home/End, wrapping unless `loop={false}`; Tab back returns to the control focused last. A toggle group with `rovingFocus={false}` and each toggle item wrapped in a `ToolbarItem asChild` joins the toolbar roving with no tab stop of its own. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof ToolbarRoot>;

export default meta;

const itemClass =
  'px-12 py-6 border border-border-primary text-text-secondary aria-pressed:bg-states-primary-active aria-pressed:text-text-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const separatorClass =
  'bg-border-primary data-[orientation=vertical]:w-[1px] data-[orientation=vertical]:self-stretch data-[orientation=horizontal]:h-[1px] data-[orientation=horizontal]:w-full';

/** Buttons, a nested toggle group, a separator and a link: one tab stop, arrows across all. */
export const MixedControls: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Editor' className='flex items-center gap-4'>
    <ToolbarItem type='button' className={itemClass}>
      Cut
    </ToolbarItem>
    <ToolbarItem type='button' className={itemClass}>
      Copy
    </ToolbarItem>
    <ToolbarSeparator className={separatorClass} />
    <ToggleGroupRoot
      data-testid='toolbar-style'
      aria-label='Text style'
      multiple
      rovingFocus={false}
      className='flex gap-4'
    >
      <ToolbarItem value='bold' asChild>
        <ToggleGroupItem value='bold' className={itemClass}>
          Bold
        </ToggleGroupItem>
      </ToolbarItem>
      <ToolbarItem value='italic' asChild>
        <ToggleGroupItem value='italic' className={itemClass}>
          Italic
        </ToggleGroupItem>
      </ToolbarItem>
    </ToggleGroupRoot>
    <ToolbarSeparator className={separatorClass} />
    <ToolbarItem asChild>
      <a href='#help' className={itemClass}>
        Help
      </a>
    </ToolbarItem>
  </ToolbarRoot>
);

/** `orientation='vertical'`: Up/Down move, the separator runs across. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ToolbarRoot
    data-testid='toolbar'
    aria-label='Tools'
    orientation='vertical'
    className='flex flex-col items-start gap-4'
  >
    <ToolbarItem type='button' className={itemClass}>
      Select
    </ToolbarItem>
    <ToolbarItem type='button' className={itemClass}>
      Pen
    </ToolbarItem>
    <ToolbarSeparator className={separatorClass} />
    <ToolbarItem type='button' className={itemClass}>
      Eraser
    </ToolbarItem>
  </ToolbarRoot>
);

/** Separators between groups of controls; arrows skip them and the disabled item. */
export const Separators: StoryFn<typeof meta> = () => (
  <ToolbarRoot
    data-testid='toolbar'
    aria-label='History'
    loop={false}
    className='flex items-center gap-4'
  >
    <ToolbarItem type='button' className={itemClass}>
      Undo
    </ToolbarItem>
    <ToolbarItem type='button' disabled className={itemClass}>
      Redo (disabled)
    </ToolbarItem>
    <ToolbarSeparator className={separatorClass} />
    <ToolbarItem type='button' className={itemClass}>
      Save (no wrap past here)
    </ToolbarItem>
  </ToolbarRoot>
);
