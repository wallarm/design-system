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

const meta = {
  title: 'Behaviors Lab/Primitives/Tree',
  component: TreeRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Tree primitive on the behaviors kernel: nested `role="treeitem"`s in a named `role="tree"`, each branch’s children in a `role="group"` inside it (kept mounted, `inert` while closed). Keyed like components/TreeView: each branch (or, when selectable, each row) is a tab stop; Enter/Space press it, Right opens and Left closes a branch, and a key a row doesn’t take goes on to the rows around it. A click on the toggle focuses it, and the keys there are its row’s. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof TreeRoot>;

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

/** Branches open and close from the toggle, a row click, Enter/Space and Right/Left; closed children stay mounted and inert. */
export const ExpandCollapse: StoryFn<typeof meta> = () => (
  <TreeRoot
    data-testid='tree-view'
    aria-label='Files'
    defaultExpanded={['src']}
    className={treeClass}
  >
    <TreeItem value='src' branch className={itemClass}>
      <TreeRow className={rowClass}>
        <TreeToggle className={toggleClass}>±</TreeToggle>
        src
      </TreeRow>
      <TreeGroup className={groupClass}>
        <TreeItem value='components' branch className={itemClass}>
          <TreeRow className={rowClass}>
            <TreeToggle className={toggleClass}>±</TreeToggle>
            components
          </TreeRow>
          <TreeGroup className={groupClass}>
            <TreeItem value='button' className={itemClass}>
              <TreeRow className={rowClass}>
                {spacer}
                Button.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='index' className={itemClass}>
          <TreeRow className={rowClass}>
            {spacer}
            index.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='utils' branch disabled className={itemClass}>
      <TreeRow className={rowClass}>
        <TreeToggle className={toggleClass}>±</TreeToggle>
        utils (disabled)
      </TreeRow>
      <TreeGroup className={groupClass}>
        <TreeItem value='cn' className={itemClass}>
          <TreeRow className={rowClass}>
            {spacer}
            cn.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='readme' className={itemClass}>
      <TreeRow className={rowClass}>
        {spacer}
        README.md
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

const FRUIT = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];

/** `selectable`: a press (click, Space, Enter) selects one row, or clears it; every row is a tab stop. */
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
        className={treeClass}
      >
        <TreeItem value='src' branch className={itemClass}>
          <TreeRow className={rowClass}>
            <TreeToggle className={toggleClass}>±</TreeToggle>
            src
          </TreeRow>
          <TreeGroup className={groupClass}>
            <TreeItem value='button' className={itemClass}>
              <TreeRow className={rowClass}>
                {spacer}
                Button.tsx
              </TreeRow>
            </TreeItem>
            <TreeItem value='input' className={itemClass}>
              <TreeRow className={rowClass}>
                {spacer}
                Input.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='readme' className={itemClass}>
          <TreeRow className={rowClass}>
            {spacer}
            README.md
          </TreeRow>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-value'>value: {String(value)}</output>
    </div>
  );
};

/** `multiple`: each press toggles its row. */
export const MultiSelect: StoryFn<typeof meta> = () => (
  <TreeRoot
    data-testid='tree-view'
    aria-label='Food'
    selectable
    multiple
    defaultValue={['apple']}
    defaultExpanded={['fruit']}
    className={treeClass}
  >
    <TreeItem value='fruit' branch className={itemClass}>
      <TreeRow className={rowClass}>
        <TreeToggle className={toggleClass}>±</TreeToggle>
        Fruit
      </TreeRow>
      <TreeGroup className={groupClass}>
        {FRUIT.map(name => (
          <TreeItem key={name} value={name.toLowerCase()} className={itemClass}>
            <TreeRow className={rowClass}>
              {spacer}
              {name}
            </TreeRow>
          </TreeItem>
        ))}
      </TreeGroup>
    </TreeItem>
    <TreeItem value='vegetables' className={itemClass}>
      <TreeRow className={rowClass}>
        {spacer}
        Vegetables
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

/** Tri-state checks: a branch checks everything under it and shows mixed while only some is checked; each checkbox is a tab stop, checked by a click or Space. */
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
        className={treeClass}
      >
        <TreeItem value='fruit' branch className={itemClass}>
          <TreeRow className={rowClass}>
            <TreeToggle className={toggleClass}>±</TreeToggle>
            <TreeCheckbox className={checkClass} />
            Fruit
          </TreeRow>
          <TreeGroup className={groupClass}>
            {FRUIT.map(name => (
              <TreeItem
                key={name}
                value={name.toLowerCase()}
                disabled={name === 'Cherry'}
                className={itemClass}
              >
                <TreeRow className={rowClass}>
                  {spacer}
                  <TreeCheckbox className={checkClass} />
                  {name}
                </TreeRow>
              </TreeItem>
            ))}
          </TreeGroup>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-checked'>checked: {checked.join(', ')}</output>
    </div>
  );
};
