import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  TreeCheckbox,
  TreeGroup,
  TreeItem,
  TreeRoot,
  TreeRow,
  TreeToggle,
} from '@wallarm-org/behaviors/react';
import { Check, FileText, Folder, Minus, SquareMinus, SquarePlus } from '../../icons';
import { checkboxClasses, cn, focusRingClasses, treeRowRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Tree',
  component: TreeRoot,
} satisfies Meta<typeof TreeRoot>;

export default meta;

// The DS TreeView look. `treeRowRecipe` draws the row; the selected and disabled looks come from
// the `data-selected` and `data-disabled` the row writes. The text, indent, rail, toggle and focus
// classes are the DS TreeView's own (components/TreeView/TreeViewItem), which have no recipe yet.
// The indent is the row's start padding, 16px per level, so a selected row fills the whole width.
const tree = 'flex w-320 flex-col';
// The focused treeitem holds its subtree, so the ring goes on its own row.
const item =
  'outline-none [&:focus-visible>[data-slot=tree-view-row]]:ring-3 [&:focus-visible>[data-slot=tree-view-row]]:ring-focus-primary';
const rowLook = cn(
  'min-h-28 text-xs text-text-primary [&>svg]:icon-xs [&>svg]:shrink-0 [&>svg]:text-text-secondary',
  'data-selected:bg-states-primary-default-alt data-selected:[&:hover:not(:active)]:bg-states-primary-default-alt',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const indent = ['ps-8', 'ps-24', 'ps-40'];
/** A row that presses (a branch, or any row of a selectable tree) at `depth`. */
const row = (depth: number) => cn(treeRowRecipe({ interactive: true }), rowLook, indent[depth]);
/** A leaf of a tree that doesn't select: a click focuses it and does nothing else. */
const leaf = (depth: number) => cn(treeRowRecipe(), rowLook, indent[depth]);
const toggle =
  'flex shrink-0 cursor-pointer items-center justify-center text-text-secondary disabled:cursor-not-allowed';
const plus = 'group-data-[state=open]/row:hidden';
const minus = 'group-data-[state=closed]/row:hidden';
// The rail of each open level, under its rows, 14px in from that level's start.
const rail =
  'relative data-[state=closed]:hidden before:pointer-events-none before:absolute before:inset-y-0 before:z-1 before:w-px before:bg-border-primary-light';
const group = [cn(rail, 'before:start-14'), cn(rail, 'before:start-30')];
const check = cn(
  checkboxClasses,
  focusRingClasses,
  'group/check my-0 self-center data-[state=checked]:focus-visible:ring-focus-brand data-[state=indeterminate]:focus-visible:ring-focus-brand',
);
const checkIcon = 'group-not-data-[state=checked]/check:hidden';
const minusIcon = 'group-not-data-[state=indeterminate]/check:hidden';
const spacer = <span aria-hidden className='size-12 shrink-0' />;
const note = 'text-sm text-text-secondary';

/** Click src, or focus it and press Enter: it closes. Right Arrow opens it and Left Arrow closes it. Tab moves between the branches only; utils is disabled and skipped. */
export const ExpandCollapse: StoryFn<typeof meta> = () => (
  <TreeRoot data-testid='tree-view' aria-label='Files' defaultExpanded={['src']} className={tree}>
    <TreeItem value='src' branch className={item}>
      <TreeRow className={row(0)}>
        <TreeToggle aria-label='Toggle src' className={toggle}>
          <SquarePlus size='xs' className={plus} />
          <SquareMinus size='xs' className={minus} />
        </TreeToggle>
        <Folder />
        src
      </TreeRow>
      <TreeGroup className={group[0]}>
        <TreeItem value='components' branch className={item}>
          <TreeRow className={row(1)}>
            <TreeToggle aria-label='Toggle components' className={toggle}>
              <SquarePlus size='xs' className={plus} />
              <SquareMinus size='xs' className={minus} />
            </TreeToggle>
            <Folder />
            components
          </TreeRow>
          <TreeGroup className={group[1]}>
            <TreeItem value='button' className={item}>
              <TreeRow className={leaf(2)}>
                {spacer}
                <FileText />
                Button.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='index' className={item}>
          <TreeRow className={leaf(1)}>
            {spacer}
            <FileText />
            index.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='utils' branch disabled className={item}>
      <TreeRow className={row(0)}>
        <TreeToggle aria-label='Toggle utils' className={toggle}>
          <SquarePlus size='xs' className={plus} />
          <SquareMinus size='xs' className={minus} />
        </TreeToggle>
        <Folder />
        utils (disabled)
      </TreeRow>
      <TreeGroup className={group[0]}>
        <TreeItem value='cn' className={item}>
          <TreeRow className={leaf(1)}>
            {spacer}
            <FileText />
            cn.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='readme' className={item}>
      <TreeRow className={leaf(0)}>
        {spacer}
        <FileText />
        README.md
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

const FRUIT = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];

/** Click Input.tsx: it is selected and the line below reads `value: input`. Click it again to clear it. Every row is a tab stop, and Enter or Space selects the focused one. The toggle opens and closes src without selecting it. */
export const SingleSelect: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('button');

  return (
    <div className='flex flex-col gap-8'>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Files'
        selectable
        value={value}
        onValueChange={setValue}
        defaultExpanded={['src']}
        className={tree}
      >
        <TreeItem value='src' branch className={item}>
          <TreeRow className={row(0)}>
            <TreeToggle aria-label='Toggle src' className={toggle}>
              <SquarePlus size='xs' className={plus} />
              <SquareMinus size='xs' className={minus} />
            </TreeToggle>
            <Folder />
            src
          </TreeRow>
          <TreeGroup className={group[0]}>
            <TreeItem value='button' className={item}>
              <TreeRow className={row(1)}>
                {spacer}
                <FileText />
                Button.tsx
              </TreeRow>
            </TreeItem>
            <TreeItem value='input' className={item}>
              <TreeRow className={row(1)}>
                {spacer}
                <FileText />
                Input.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='readme' className={item}>
          <TreeRow className={row(0)}>
            {spacer}
            <FileText />
            README.md
          </TreeRow>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-value' className={note}>
        value: {String(value)}
      </output>
    </div>
  );
};

/** Apple starts selected. Click Banana and Cherry: each joins the selection. Click a selected row again to drop it. */
export const MultiSelect: StoryFn<typeof meta> = () => (
  <TreeRoot
    data-testid='tree-view'
    aria-label='Food'
    selectable
    multiple
    defaultValue={['apple']}
    defaultExpanded={['fruit']}
    className={tree}
  >
    <TreeItem value='fruit' branch className={item}>
      <TreeRow className={row(0)}>
        <TreeToggle aria-label='Toggle Fruit' className={toggle}>
          <SquarePlus size='xs' className={plus} />
          <SquareMinus size='xs' className={minus} />
        </TreeToggle>
        Fruit
      </TreeRow>
      <TreeGroup className={group[0]}>
        {FRUIT.map(name => (
          <TreeItem key={name} value={name.toLowerCase()} className={item}>
            <TreeRow className={row(1)}>
              {spacer}
              {name}
            </TreeRow>
          </TreeItem>
        ))}
      </TreeGroup>
    </TreeItem>
    <TreeItem value='vegetables' className={item}>
      <TreeRow className={row(0)}>
        {spacer}
        Vegetables
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

/** Check Banana: Fruit shows a dash, because only some of it is checked. Check Fruit: every enabled fruit checks, but Cherry is disabled and stays unchecked, so the dash stays. Check Fruit again to clear them. Tab moves from the Fruit row through the checkboxes, and Space checks the focused one. */
export const TriStateChecks: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<string[]>(['apple']);

  return (
    <div className='flex flex-col gap-8'>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Food'
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={['fruit']}
        className={tree}
      >
        <TreeItem value='fruit' branch className={item}>
          <TreeRow className={row(0)}>
            <TreeToggle aria-label='Toggle Fruit' className={toggle}>
              <SquarePlus size='xs' className={plus} />
              <SquareMinus size='xs' className={minus} />
            </TreeToggle>
            <TreeCheckbox aria-label='Check Fruit' className={check}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </TreeCheckbox>
            Fruit
          </TreeRow>
          <TreeGroup className={group[0]}>
            {FRUIT.map(name => (
              <TreeItem
                key={name}
                value={name.toLowerCase()}
                disabled={name === 'Cherry'}
                className={item}
              >
                <TreeRow className={leaf(1)}>
                  {spacer}
                  <TreeCheckbox aria-label={`Check ${name}`} className={check}>
                    <Check className={checkIcon} />
                    <Minus className={minusIcon} />
                  </TreeCheckbox>
                  {name}
                </TreeRow>
              </TreeItem>
            ))}
          </TreeGroup>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-checked' className={note}>
        checked: {checked.join(', ')}
      </output>
    </div>
  );
};
