import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ToggleGroupItem,
  ToggleGroupRoot,
  ToggleRoot,
  ToolbarGroup,
  ToolbarInput,
  ToolbarItem,
  ToolbarLink,
  ToolbarRoot,
  ToolbarSeparator,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Toolbar',
  component: ToolbarRoot,
} satisfies Meta<typeof ToolbarRoot>;

export default meta;

/** Press Tab: focus lands on Cut, the toolbar's one tab stop. Press Right Arrow to move through Copy, Bold, Italic and Help; the separators are skipped. Space on Bold presses it; the arrows only move focus. */
export const MixedControls: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Editor'>
    <ToolbarItem type='button'>Cut</ToolbarItem>
    <ToolbarItem type='button'>Copy</ToolbarItem>
    <ToolbarSeparator />
    <ToggleGroupRoot data-testid='toolbar-style' aria-label='Text style' multiple>
      <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
      <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    </ToggleGroupRoot>
    <ToolbarSeparator />
    <ToolbarItem asChild>
      <a href='#help'>Help</a>
    </ToolbarItem>
  </ToolbarRoot>
);

/** Focus Select, then press Down Arrow: focus moves to Pen, then past the line to Eraser. Left and Right Arrow do nothing in a vertical toolbar. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Tools' orientation='vertical'>
    <ToolbarItem type='button'>Select</ToolbarItem>
    <ToolbarItem type='button'>Pen</ToolbarItem>
    <ToolbarSeparator />
    <ToolbarItem type='button'>Eraser</ToolbarItem>
  </ToolbarRoot>
);

/** Redo is disabled but stays focusable. Focus Undo and press Right Arrow: focus lands on Redo; Enter or a click does nothing. Right Arrow again skips the line to Save. With `loop={false}`, Right Arrow on Save stays there. */
export const Separators: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='History' loop={false}>
    <ToolbarItem type='button'>Undo</ToolbarItem>
    <ToolbarItem type='button' disabled>
      Redo
    </ToolbarItem>
    <ToolbarSeparator />
    <ToolbarItem type='button'>Save</ToolbarItem>
  </ToolbarRoot>
);

/** Redo is disabled natively (`focusableWhenDisabled={false}`): focus Undo and press Right Arrow, and focus skips to Save. */
export const SkipDisabled: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='History' focusableWhenDisabled={false}>
    <ToolbarItem type='button'>Undo</ToolbarItem>
    <ToolbarItem type='button' disabled>
      Redo
    </ToolbarItem>
    <ToolbarSeparator />
    <ToolbarItem type='button'>Save</ToolbarItem>
  </ToolbarRoot>
);

/** `disabled` on the root disables every item, the toggle that joined it too. Press Tab: the toolbar keeps its one tab stop, and the arrows still move, so you can find out what it holds; nothing presses. */
export const Disabled: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Formatting' disabled>
    <ToolbarItem type='button'>Cut</ToolbarItem>
    <ToolbarItem type='button'>Copy</ToolbarItem>
    <ToolbarSeparator />
    <ToggleRoot aria-label='Bold'>Bold</ToggleRoot>
  </ToolbarRoot>
);

/** Focus Find and press Right Arrow: focus moves into the field with the caret at its end, so Right Arrow again moves on to Wrap. Left Arrow walks the text and leaves the field only from its start; Home and End stay in it. Wrap, a `ToggleRoot`, joins the tab stop on its own. The Replace group is disabled: its items keep focus and do nothing. */
export const Fields: StoryFn<typeof meta> = () => (
  <ToolbarRoot data-testid='toolbar' aria-label='Find'>
    <ToolbarItem type='button'>Find</ToolbarItem>
    <ToolbarInput aria-label='Search' defaultValue='needle' />
    <ToggleRoot aria-label='Wrap'>Wrap</ToggleRoot>
    <ToolbarSeparator />
    <ToolbarGroup aria-label='Replace' disabled>
      <ToolbarItem type='button'>Replace</ToolbarItem>
      <ToolbarLink href='#help'>Help</ToolbarLink>
    </ToolbarGroup>
  </ToolbarRoot>
);
