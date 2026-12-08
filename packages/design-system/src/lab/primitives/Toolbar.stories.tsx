import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ToggleGroupItem,
  ToggleGroupRoot,
  ToolbarItem,
  ToolbarRoot,
  ToolbarSeparator,
} from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, separatorRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Toolbar',
  component: ToolbarRoot,
} satisfies Meta<typeof ToolbarRoot>;

export default meta;

// Items look like a ghost, neutral DS Button; separators like the DS Separator. A toggle item adds
// ToggleButton's ghost, neutral pressed look, keyed on the `data-state="on"` it writes.
const item = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const toggle = cn(item, 'data-[state=on]:overlay data-[state=on]:bg-states-primary-active');
// The recipes style a native `disabled`; a disabled item keeps focus, so it is `aria-disabled`.
const disabledItem = cn(
  item,
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:before:hidden aria-disabled:bg-transparent!',
);
const row = 'flex items-center gap-4';
const column = 'flex flex-col items-start gap-4';
const across = separatorRecipe({ orientation: 'vertical' });
const along = separatorRecipe({ orientation: 'horizontal' });

/** Press Tab: focus lands on Cut, the toolbar's one tab stop. Press Right Arrow to move through Copy, Bold, Italic and Help; the separators are skipped. Space on Bold presses it; the arrows only move focus. */
export const MixedControls: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Editor' className={row}>
    <ToolbarItem type='button' className={item}>
      Cut
    </ToolbarItem>
    <ToolbarItem type='button' className={item}>
      Copy
    </ToolbarItem>
    <ToolbarSeparator className={across} />
    <ToggleGroupRoot
      data-testid='toolbar-style'
      aria-label='Text style'
      multiple
      rovingFocus={false}
      className={row}
    >
      <ToolbarItem value='bold' asChild>
        <ToggleGroupItem value='bold' className={toggle}>
          Bold
        </ToggleGroupItem>
      </ToolbarItem>
      <ToolbarItem value='italic' asChild>
        <ToggleGroupItem value='italic' className={toggle}>
          Italic
        </ToggleGroupItem>
      </ToolbarItem>
    </ToggleGroupRoot>
    <ToolbarSeparator className={across} />
    <ToolbarItem asChild>
      <a href='#help' className={item}>
        Help
      </a>
    </ToolbarItem>
  </ToolbarRoot>
);

/** Focus Select, then press Down Arrow: focus moves to Pen, then past the line to Eraser. Left and Right Arrow do nothing in a vertical toolbar. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Tools' orientation='vertical' className={column}>
    <ToolbarItem type='button' className={item}>
      Select
    </ToolbarItem>
    <ToolbarItem type='button' className={item}>
      Pen
    </ToolbarItem>
    <ToolbarSeparator className={along} />
    <ToolbarItem type='button' className={item}>
      Eraser
    </ToolbarItem>
  </ToolbarRoot>
);

/** Redo is disabled but stays focusable. Focus Undo and press Right Arrow: focus lands on Redo; Enter or a click does nothing. Right Arrow again skips the line to Save. With `loop={false}`, Right Arrow on Save stays there. */
export const Separators: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='History' loop={false} className={row}>
    <ToolbarItem type='button' className={item}>
      Undo
    </ToolbarItem>
    <ToolbarItem type='button' disabled className={disabledItem}>
      Redo
    </ToolbarItem>
    <ToolbarSeparator className={across} />
    <ToolbarItem type='button' className={item}>
      Save
    </ToolbarItem>
  </ToolbarRoot>
);
