import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  TreeViewCheckbox,
  TreeViewGroup,
  TreeViewItem,
  TreeViewRoot,
  TreeViewRow,
  TreeViewToggle,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/TreeView',
  component: TreeViewRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled TreeView primitive on the behaviors kernel: nested `role="treeitem"`s in a named `role="tree"`, each branch’s children in a `role="group"` inside it (kept mounted, `inert` while closed). One tab stop: Up/Down move over the rows that show, Home/End jump, Right opens a branch or moves to its first child, Left closes it or moves to the parent, `*` opens every sibling branch, typing a letter jumps to the next row starting with it. The toggle is a pointer affordance (`aria-hidden`). Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof TreeViewRoot>;

export default meta;

const treeClass = 'flex w-240 flex-col border border-border-primary p-4';
const itemClass =
  'outline-none [&:focus-visible>[data-slot=tree-view-row]]:ring-3 [&:focus-visible>[data-slot=tree-view-row]]:ring-focus-primary aria-disabled:opacity-50';
const rowClass =
  'flex items-center gap-4 px-4 py-2 cursor-pointer text-text-primary data-selected:bg-states-primary-active';
const toggleClass = 'w-16 text-text-secondary disabled:cursor-not-allowed';
const groupClass = 'pl-16 data-[state=closed]:hidden';
const checkClass =
  'size-12 border border-border-primary data-[state=checked]:bg-bg-fill-brand data-[state=indeterminate]:bg-bg-fill-brand/50';
const spacer = <span className='w-16' />;

/** Branches open and close from the toggle, a row click, Enter, Right/Left and `*`; closed children stay mounted and inert. */
export const ExpandCollapse: StoryFn<typeof meta> = () => (
  <TreeViewRoot
    data-testid='tree-view'
    aria-label='Files'
    defaultExpanded={['src']}
    className={treeClass}
  >
    <TreeViewItem value='src' branch className={itemClass}>
      <TreeViewRow className={rowClass}>
        <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
        src
      </TreeViewRow>
      <TreeViewGroup className={groupClass}>
        <TreeViewItem value='components' branch className={itemClass}>
          <TreeViewRow className={rowClass}>
            <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
            components
          </TreeViewRow>
          <TreeViewGroup className={groupClass}>
            <TreeViewItem value='button' className={itemClass}>
              <TreeViewRow className={rowClass}>
                {spacer}
                Button.tsx
              </TreeViewRow>
            </TreeViewItem>
          </TreeViewGroup>
        </TreeViewItem>
        <TreeViewItem value='index' className={itemClass}>
          <TreeViewRow className={rowClass}>
            {spacer}
            index.ts
          </TreeViewRow>
        </TreeViewItem>
      </TreeViewGroup>
    </TreeViewItem>
    <TreeViewItem value='utils' branch disabled className={itemClass}>
      <TreeViewRow className={rowClass}>
        <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
        utils (disabled)
      </TreeViewRow>
      <TreeViewGroup className={groupClass}>
        <TreeViewItem value='cn' className={itemClass}>
          <TreeViewRow className={rowClass}>
            {spacer}
            cn.ts
          </TreeViewRow>
        </TreeViewItem>
      </TreeViewGroup>
    </TreeViewItem>
    <TreeViewItem value='readme' className={itemClass}>
      <TreeViewRow className={rowClass}>
        {spacer}
        README.md
      </TreeViewRow>
    </TreeViewItem>
  </TreeViewRoot>
);

const FRUIT = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];

/** Type a letter (or a few quickly) to move to the next shown row starting with it; rows under a closed branch don't match. */
export const Typeahead: StoryFn<typeof meta> = () => (
  <TreeViewRoot data-testid='tree-view' aria-label='Food' className={treeClass}>
    <TreeViewItem value='fruit' branch className={itemClass}>
      <TreeViewRow className={rowClass}>
        <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
        Fruit
      </TreeViewRow>
      <TreeViewGroup className={groupClass}>
        {FRUIT.map(name => (
          <TreeViewItem key={name} value={name.toLowerCase()} className={itemClass}>
            <TreeViewRow className={rowClass}>
              {spacer}
              {name}
            </TreeViewRow>
          </TreeViewItem>
        ))}
      </TreeViewGroup>
    </TreeViewItem>
    <TreeViewItem value='vegetables' className={itemClass}>
      <TreeViewRow className={rowClass}>
        {spacer}
        Vegetables
      </TreeViewRow>
    </TreeViewItem>
  </TreeViewRoot>
);

/** `selectable`: a press (click, Space, Enter) selects one row, or clears it; the selected row takes Tab. */
export const SingleSelect: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('button');

  return (
    <div className='flex flex-col gap-8'>
      <TreeViewRoot
        data-testid='tree-view'
        aria-label='Files'
        selectable
        value={value}
        onValueChange={setValue}
        defaultExpanded={['src']}
        className={treeClass}
      >
        <TreeViewItem value='src' branch className={itemClass}>
          <TreeViewRow className={rowClass}>
            <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
            src
          </TreeViewRow>
          <TreeViewGroup className={groupClass}>
            <TreeViewItem value='button' className={itemClass}>
              <TreeViewRow className={rowClass}>
                {spacer}
                Button.tsx
              </TreeViewRow>
            </TreeViewItem>
            <TreeViewItem value='input' className={itemClass}>
              <TreeViewRow className={rowClass}>
                {spacer}
                Input.tsx
              </TreeViewRow>
            </TreeViewItem>
          </TreeViewGroup>
        </TreeViewItem>
        <TreeViewItem value='readme' className={itemClass}>
          <TreeViewRow className={rowClass}>
            {spacer}
            README.md
          </TreeViewRow>
        </TreeViewItem>
      </TreeViewRoot>
      <output data-testid='tree-view-value'>value: {String(value)}</output>
    </div>
  );
};

/** `multiple`: each press toggles its row; Shift+click selects the range of shown rows from the last one chosen. */
export const MultiSelect: StoryFn<typeof meta> = () => (
  <TreeViewRoot
    data-testid='tree-view'
    aria-label='Food'
    selectable
    multiple
    defaultValue={['apple']}
    defaultExpanded={['fruit']}
    className={treeClass}
  >
    <TreeViewItem value='fruit' branch className={itemClass}>
      <TreeViewRow className={rowClass}>
        <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
        Fruit
      </TreeViewRow>
      <TreeViewGroup className={groupClass}>
        {FRUIT.map(name => (
          <TreeViewItem key={name} value={name.toLowerCase()} className={itemClass}>
            <TreeViewRow className={rowClass}>
              {spacer}
              {name}
            </TreeViewRow>
          </TreeViewItem>
        ))}
      </TreeViewGroup>
    </TreeViewItem>
    <TreeViewItem value='vegetables' className={itemClass}>
      <TreeViewRow className={rowClass}>
        {spacer}
        Vegetables
      </TreeViewRow>
    </TreeViewItem>
  </TreeViewRoot>
);

/** Tri-state checks: a branch checks everything under it and shows mixed while only some is checked; Space checks the focused row. */
export const TriStateChecks: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<string[]>(['apple']);

  return (
    <div className='flex flex-col gap-8'>
      <TreeViewRoot
        data-testid='tree-view'
        aria-label='Food'
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={['fruit']}
        className={treeClass}
      >
        <TreeViewItem value='fruit' branch className={itemClass}>
          <TreeViewRow className={rowClass}>
            <TreeViewToggle className={toggleClass}>±</TreeViewToggle>
            <TreeViewCheckbox className={checkClass} />
            Fruit
          </TreeViewRow>
          <TreeViewGroup className={groupClass}>
            {FRUIT.map(name => (
              <TreeViewItem
                key={name}
                value={name.toLowerCase()}
                disabled={name === 'Cherry'}
                className={itemClass}
              >
                <TreeViewRow className={rowClass}>
                  {spacer}
                  <TreeViewCheckbox className={checkClass} />
                  {name}
                </TreeViewRow>
              </TreeViewItem>
            ))}
          </TreeViewGroup>
        </TreeViewItem>
      </TreeViewRoot>
      <output data-testid='tree-view-checked'>checked: {checked.join(', ')}</output>
    </div>
  );
};
